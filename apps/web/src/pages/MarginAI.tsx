import { useEffect, useRef, useState } from 'react';
import MarginNav from '../components/MarginNav';
import { aiSessionSeed } from '../data/aiSessions';
import '../styles/home.css';

type ChatMessage = {
  id: number;
  role: 'user' | 'ai';
  text: string;
};

function makeReply(input: string): string {
  const value = input.toLowerCase();
  if (value.includes('attention')) return 'Attention seems to keep changing scale in your archive — sometimes it is a way of seeing, sometimes a form of care, and sometimes the thing that lets an older idea become useful again.';
  if (value.includes('memory') || value.includes('remember')) return 'Your notes keep treating memory less like storage and more like revisiting. The important part is not whether you remember everything, but whether you can return to the same idea with a different mind.';
  if (value.includes('book') || value.includes('read')) return 'That sounds like a reading question. Once the model is connected, I can answer from your archive and place the relevant sources directly inside the reply.';
  if (value.includes('write') || value.includes('writing')) return 'Writing appears in your archive as a way of finding out what you think. The page is not only recording the idea — it is helping the idea become visible.';
  return 'I can work with that. Right now I am using the archive’s visual and interaction shell; once the real model is connected, this space can answer freely and cite the relevant margins inside the conversation.';
}

export default function MarginAI() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [activeChat, setActiveChat] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    document.title = 'Margin AI. — MARGIN / AI';
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isThinking]);

  const newChat = () => {
    setMessages([]);
    setInput('');
    setActiveChat(0);
  };

  const send = () => {
    const text = input.trim();
    if (!text || isThinking) return;
    setMessages([{ id: Date.now(), role: 'user', text }]);
    setInput('');
    setIsThinking(true);
    timer.current = window.setTimeout(() => {
      setMessages([
        { id: Date.now(), role: 'user', text },
        { id: Date.now() + 1, role: 'ai', text: makeReply(text) },
      ]);
      setIsThinking(false);
    }, 700);
  };

  return (
    <div className="spec-page margin-ai-page margin-ai-ref-page">
      <MarginNav />
      <span className="margin-ai-rail margin-ai-rail-left" />
      <span className="margin-ai-rail margin-ai-rail-right" />

      <main className="margin-ai-main margin-ai-ref-main">
        <aside className="margin-ai-sidebar">
          <h1>Margin AI.</h1>
          <span />
          <button type="button" className="margin-ai-new-chat" onClick={newChat}>+ NEW CHAT</button>
          <div className="margin-ai-history" aria-label="Chat history">
            {aiSessionSeed.map(([title, date], index) => (
              <button key={title} type="button" className={index === activeChat ? 'is-active' : ''} onClick={() => setActiveChat(index)}>
                <span>{title}</span>
                <time>{date}</time>
              </button>
            ))}
          </div>
        </aside>

        <section className="margin-ai-chat margin-ai-ref-chat" aria-label="MARGIN AI conversation">
          <div className="margin-ai-chat-scroll margin-ai-ref-scroll" ref={scrollRef}>
            {messages.map((message) => (
              <article key={message.id} className={`margin-ai-message is-${message.role}`}>
                <span>{message.role === 'user' ? 'YOU' : 'MARGIN AI'}</span>
                <p>{message.text}</p>
              </article>
            ))}
            {isThinking && (
              <article className="margin-ai-message is-ai is-pending">
                <span>MARGIN AI</span>
                <p>Thinking…</p>
              </article>
            )}
          </div>

          <footer className="margin-ai-chat-input margin-ai-ref-input">
            <div className="margin-ai-input-icons" aria-hidden="true"><span>⌘</span><span>⌁</span></div>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
              placeholder="Ask MARGIN AI about your reading, notes, or ideas…"
            />
            <button type="button" onClick={send} disabled={isThinking || !input.trim()} aria-label="Send message">→</button>
          </footer>
        </section>
      </main>
    </div>
  );
}
