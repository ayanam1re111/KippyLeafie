// 排版式虚拟书封：无真实封面时生成一张"杂志刊头"风格的 SVG 数据 URI。
// 走 data: 字符串而非组件，这样任何 <img src={cover}> 都能直接复用，零侵入。
import { pickInk, withAlpha, type Palette, type PaperSpec } from './color';

const W = 360;
const H = 500;
const PAD = 40;
const TITLE_FONT = "'Songti SC','SimSun',Georgia,'Noto Serif SC',serif";
const LABEL_FONT = "'Helvetica Neue',Arial,'Microsoft YaHei','PingFang SC',sans-serif";
const MONO_FONT = "'Courier New',ui-monospace,monospace";

const CJK = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;

function isCJK(ch: string): boolean {
  return CJK.test(ch);
}

function hashString(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function visualWidth(text: string): number {
  let width = 0;
  for (const ch of Array.from(text)) width += isCJK(ch) ? 1 : 0.56;
  return width;
}

function wrapTitle(title: string, maxEm: number): string[] {
  const lines: string[] = [];
  let current = '';
  let width = 0;
  for (const ch of Array.from(title)) {
    const cw = isCJK(ch) ? 1 : 0.56;
    if (width + cw > maxEm && current.trim()) {
      lines.push(current.trimEnd());
      current = '';
      width = 0;
    }
    current += ch;
    width += cw;
  }
  if (current.trim()) lines.push(current.trimEnd());
  return lines.length ? lines : [title];
}

function truncate(text: string, max: number): string {
  const chars = Array.from(text);
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : text;
}

export type VirtualCoverColors = {
  /** Cover background; falls back to the theme paper. */
  bg?: string | null;
  /** Title ink; when only bg is chosen, picks the most readable theme colour. */
  ink?: string | null;
};

export function virtualCover(
  title: string,
  palette: Palette,
  author = '',
  index = 0,
  paper?: PaperSpec,
  colors?: VirtualCoverColors,
): string {
  const cleanTitle = (title || 'Untitled').trim();
  const cleanAuthor = (author || '').trim();
  const spec = paper ?? palette.papers[hashString(cleanTitle) % palette.papers.length];
  const bg = colors?.bg ?? spec.paper;
  const ink = colors?.ink ?? (colors?.bg ? pickInk(bg, palette.raw) : spec.ink);
  const custom = Boolean(colors?.bg || colors?.ink);
  const cover = {
    bg,
    ink,
    soft: custom ? withAlpha(ink, 0.6) : spec.soft,
    accent: palette.line,
    rule: withAlpha(ink, 0.3),
  };

  const usable = W - PAD * 2;
  const em = visualWidth(cleanTitle);
  let size = em <= 5 ? 64 : em <= 9 ? 52 : em <= 14 ? 42 : 34;
  let maxEm = usable / size;
  let lines = wrapTitle(cleanTitle, maxEm);
  while (lines.length > 4 && size > 22) {
    size -= 4;
    maxEm = usable / size;
    lines = wrapTitle(cleanTitle, maxEm);
  }

  const lineHeight = Math.round(size * 1.14);
  const titleTop = 172;
  const titleTspans = lines
    .map((line, i) => `<tspan x="${PAD}" y="${titleTop + i * lineHeight}">${escapeXml(line)}</tspan>`)
    .join('');

  const indexLabel = String(index + 1).padStart(3, '0');
  const authorLine = truncate(cleanAuthor.toUpperCase(), 22);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">`
    + `<rect width="${W}" height="${H}" fill="${cover.bg}"/>`
    + `<rect x="14" y="14" width="${W - 28}" height="${H - 28}" fill="none" stroke="${cover.rule}" stroke-width="1"/>`
    + `<rect x="${PAD}" y="58" width="26" height="3" fill="${cover.accent}"/>`
    + `<text x="${PAD}" y="90" font-family="${MONO_FONT}" font-size="12" letter-spacing="4" fill="${cover.soft}">MARGIN</text>`
    + `<text x="${W - PAD}" y="90" text-anchor="end" font-family="${MONO_FONT}" font-size="12" letter-spacing="2" fill="${cover.soft}">ARCHIVE</text>`
    + `<text font-family="${TITLE_FONT}" font-size="${size}" fill="${cover.ink}" font-weight="700">${titleTspans}</text>`
    + `<line x1="${PAD}" y1="${H - 132}" x2="${W - PAD}" y2="${H - 132}" stroke="${cover.rule}" stroke-width="1"/>`
    + `<text x="${PAD}" y="${H - 100}" font-family="${LABEL_FONT}" font-size="15" letter-spacing="1.5" fill="${cover.ink}">${escapeXml(authorLine)}</text>`
    + `<text x="${PAD}" y="${H - 44}" font-family="${MONO_FONT}" font-size="13" letter-spacing="2" fill="${cover.soft}">${indexLabel}</text>`
    + `<text x="${W - PAD}" y="${H - 44}" text-anchor="end" font-family="${MONO_FONT}" font-size="13" letter-spacing="3" fill="${cover.accent}">VIRTUAL</text>`
    + `</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
