import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import MarginNav from '../components/MarginNav';
import {
  agentApi,
  ApiRequestError,
  type ApiCitation,
  type ApiConversation,
  type ApiMessage,
  type StreamHandler,
} from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n, type Locale } from '../lib/i18n';
import '../styles/home.css';

type ChatEntry = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations: ApiCitation[] | null;
  status: 'streaming' | 'complete' | 'error';
};

type Notice = 'not_configured' | 'generic' | null;

function toEntry(message: ApiMessage): ChatEntry {
  return {
    id: message.id,
    role: message.role === 'user' ? 'user' : 'assistant',
    content: message.content,
    citations: message.citations,
    status: message.status === 'error' ? 'error' : 'complete',
  };
}

function formatConversationDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return date.toLocaleDateString(locale === 'zh-CN' ? 'zh-CN' : 'en-GB', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function MarginAI() {
  const navigate = useNavigate();
  const { status } = useAuth();
  const { t, locale } = useI18n();

  const [conversations, setConversations] = useState<ApiConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [listLoading, setListLoading] = useState(status === 'loading');
  const [detailLoading, setDetailLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isAuthenticated = status === 'authenticated';

  useEffect(() => {
    document.title = `${t('ai.title')} — MARGIN / AI`;
  }, [t]);

  useEffect(() => {
    if (!isAuthenticated) {
      setConversations([]);
      setEntries([]);
      setActiveId(null);
      setListLoading(status === 'loading');
      return;
    }
    let active = true;
    setListLoading(true);
    agentApi
      .list()
      .then((items) => {
        if (!active) return;
        setConversations(items);
        setListLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setConversations([]);
        setListLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, status]);

  useEffect(() => {
    if (!activeId) {
      setEntries([]);
      return;
    }
    let active = true;
    setDetailLoading(true);
    setNotice(null);
    agentApi
      .get(activeId)
      .then((conversation) => {
        if (!active) return;
        setEntries(conversation.messages.map(toEntry));
        setDetailLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setEntries([]);
        setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [entries, pending, notice]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const newChat = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setPending(false);
    setActiveId(null);
    setEntries([]);
    setInput('');
    setNotice(null);
  }, []);

  const selectConversation = useCallback(
    (id: string) => {
      if (pending) return;
      setActiveId(id);
    },
    [pending],
  );

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || pending) return;
    if (!isAuthenticated) {
      setNotice('generic');
      return;
    }

    setInput('');
    setNotice(null);
    setPending(true);

    const assistantId = `local-ai-${Date.now()}`;
    const userEntry: ChatEntry = {
      id: `local-user-${Date.now()}`,
      role: 'user',
      content: text,
      citations: null,
      status: 'complete',
    };
    const assistantEntry: ChatEntry = {
      id: assistantId,
      role: 'assistant',
      content: '',
      citations: null,
      status: 'streaming',
    };
    setEntries((current) => [...current, userEntry, assistantEntry]);

    let conversationId = activeId;
    if (!conversationId) {
      try {
        const conversation = await agentApi.create();
        conversationId = conversation.id;
        setActiveId(conversation.id);
        setConversations((current) => [conversation, ...current]);
      } catch (err) {
        setPending(false);
        setNotice('generic');
        setEntries((current) =>
          current.map((entry) =>
            entry.id === assistantId
              ? { ...entry, content: err instanceof Error ? err.message : t('ai.error_generic'), status: 'error' }
              : entry,
          ),
        );
        return;
      }
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const onEvent: StreamHandler = (event, data) => {
      if (event === 'citations') {
        const items = Array.isArray(data.items) ? (data.items as ApiCitation[]) : [];
        setEntries((current) =>
          current.map((entry) => (entry.id === assistantId ? { ...entry, citations: items } : entry)),
        );
        return;
      }
      if (event === 'message') {
        const delta = typeof data.delta === 'string' ? data.delta : '';
        if (!delta) return;
        setEntries((current) =>
          current.map((entry) =>
            entry.id === assistantId ? { ...entry, content: entry.content + delta } : entry,
          ),
        );
        return;
      }
      if (event === 'error') {
        const message = typeof data.message === 'string' ? data.message : t('ai.error_generic');
        setNotice('generic');
        setEntries((current) =>
          current.map((entry) =>
            entry.id === assistantId ? { ...entry, content: message, status: 'error' } : entry,
          ),
        );
        return;
      }
      if (event === 'done') {
        const messageId = typeof data.message_id === 'string' ? data.message_id : assistantId;
        setEntries((current) =>
          current.map((entry) =>
            entry.id === assistantId ? { ...entry, id: messageId, status: 'complete' } : entry,
          ),
        );
      }
    };

    try {
      await agentApi.send(conversationId, text, onEvent, controller.signal);
      agentApi.list().then(setConversations).catch(() => {});
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof ApiRequestError && err.code === 'AI_NOT_CONFIGURED') {
        setNotice('not_configured');
        setEntries((current) => current.filter((entry) => entry.id !== assistantId));
      } else {
        setNotice('generic');
        setEntries((current) =>
          current.map((entry) =>
            entry.id === assistantId
              ? {
                  ...entry,
                  content: err instanceof Error && err.message ? err.message : t('ai.error_generic'),
                  status: 'error',
                }
              : entry,
          ),
        );
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setPending(false);
    }
  }, [input, pending, isAuthenticated, activeId, t]);

  const showEmpty = useMemo(
    () => isAuthenticated && !detailLoading && entries.length === 0 && !notice,
    [isAuthenticated, detailLoading, entries.length, notice],
  );

  return (
    <div className="spec-page margin-ai-page margin-ai-ref-page">
      <MarginNav />
      <span className="margin-ai-rail margin-ai-rail-left" />
      <span className="margin-ai-rail margin-ai-rail-right" />

      <main className="margin-ai-main margin-ai-ref-main">
        <aside className="margin-ai-sidebar">
          <h1>{t('ai.title')}</h1>
          <span />
          <button type="button" className="margin-ai-new-chat" onClick={newChat}>
            {t('ai.new_chat')}
          </button>
          <div className="margin-ai-history" aria-label={t('ai.history_aria')}>
            {listLoading && <p className="margin-ai-history-note">{t('ai.loading')}</p>}
            {conversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                className={conversation.id === activeId ? 'is-active' : ''}
                onClick={() => selectConversation(conversation.id)}
              >
                <span>{conversation.title ?? t('ai.untitled')}</span>
                <time>{formatConversationDate(conversation.last_activity_at, locale)}</time>
              </button>
            ))}
          </div>
        </aside>

        <section className="margin-ai-chat margin-ai-ref-chat" aria-label={t('ai.conversation_aria')}>
          <div className="margin-ai-chat-scroll margin-ai-ref-scroll" ref={scrollRef}>
            {!isAuthenticated && status !== 'loading' && (
              <div className="margin-ai-empty">
                <strong>{t('ai.signin_title')}</strong>
                <p>{t('ai.signin_body')}</p>
                <Link className="margin-ai-empty-link" to="/auth">{t('common.sign_in_create')}</Link>
              </div>
            )}

            {notice === 'not_configured' && (
              <div className="margin-ai-notice is-error" role="status">
                <strong>{t('ai.not_configured')}</strong>
                <p>{t('ai.not_configured_msg')}</p>
              </div>
            )}
            {notice === 'generic' && (
              <div className="margin-ai-notice" role="status">
                <strong>{t('ai.error_generic')}</strong>
              </div>
            )}

            {showEmpty && (
              <div className="margin-ai-empty">
                <strong>{t('ai.empty_title')}</strong>
                <p>{t('ai.empty_body')}</p>
              </div>
            )}

            {entries.map((entry) => (
              <article key={entry.id} className={`margin-ai-message is-${entry.role}`}>
                <span>{entry.role === 'user' ? t('ai.you') : 'MARGIN AI'}</span>
                <p>
                  {entry.content}
                  {entry.status === 'streaming' && <span className="ai-stream-caret">▌</span>}
                </p>
                {entry.citations && entry.citations.length > 0 && (
                  <div className="margin-ai-citations">
                    <em>{t('ai.citations')}</em>
                    {entry.citations.map((citation) => (
                      <button
                        key={citation.fragment_id}
                        type="button"
                        className="ai-citation"
                        title={t('ai.open_source')}
                        onClick={() => navigate(`/circulation?focus=${citation.fragment_id}`)}
                      >
                        <strong>
                          {citation.book_title ?? citation.title ?? t('common.independent_thought')}
                        </strong>
                        <small>
                          {citation.page
                            ? t('ai.fragment_page', { page: citation.page })
                            : citation.chapter ?? ''}
                        </small>
                        <span>{citation.snippet}</span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>

          <footer className="margin-ai-chat-input margin-ai-ref-input">
            <div className="margin-ai-input-icons" aria-hidden="true"><span>⌘</span><span>⌁</span></div>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              placeholder={t('ai.placeholder')}
              readOnly={!isAuthenticated}
              disabled={!isAuthenticated}
            />
            <button
              type="button"
              onClick={() => void send()}
              disabled={!isAuthenticated || pending || !input.trim()}
              aria-label={t('ai.send')}
            >
              →
            </button>
          </footer>
        </section>
      </main>
    </div>
  );
}
