// MARGIN · 热敏小票（Receipt）视觉吊牌
import * as THREE from 'three';
import type { Palette } from '../lib/color';
import type { FragmentRecord } from '../data/fragments';

export const TAG_W = 2.1;   // 小票宽
export const TAG_H = 3.05;  // 小票缩短

const TW = 768;
const TH = 1116;

const MONO = '"Courier New", Courier, monospace';

function rng(seed: number) {
  let v = seed | 0;
  return () => {
    v |= 0; v = (v + 0x6d2b79f5) | 0;
    let n = Math.imul(v ^ (v >>> 15), 1 | v);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

// 中日韩字符与全角标点：逐字可断行；拉丁文按词断行。
const CJK = /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/;

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  // 先把文本切成可断行的单元：CJK 每字一个，拉丁文按空格分词。
  const tokens: string[] = [];
  let word = '';
  for (const ch of text) {
    if (CJK.test(ch) || ch === ' ') {
      if (word) { tokens.push(word); word = ''; }
      tokens.push(ch);
    } else {
      word += ch;
    }
  }
  if (word) tokens.push(word);

  const lines: string[] = [];
  let line = '';
  for (const rawToken of tokens) {
    if (rawToken === ' ' && !line) continue;
    // Overlong single tokens (URLs, long names) are broken by character instead of overflowing.
    if (rawToken !== ' ' && ctx.measureText(rawToken).width > maxWidth) {
      for (const ch of rawToken) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      continue;
    }
    const test = line + rawToken;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = rawToken === ' ' ? '' : rawToken;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}…`;
}

function dashed(ctx: CanvasRenderingContext2D, x1: number, x2: number, y: number) {
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

/** 锯齿顶边：透明底 + 小票轮廓 */
function receiptPath(ctx: CanvasRenderingContext2D, w: number, h: number, tooth = 22) {
  ctx.beginPath();
  ctx.moveTo(0, tooth);
  const n = Math.round(w / tooth);
  for (let i = 0; i < n; i++) {
    ctx.lineTo((i + 0.5) * (w / n), 2);
    ctx.lineTo((i + 1) * (w / n), tooth);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
}

/** 正面：热敏小票 */
export function paintTagFront(canvas: HTMLCanvasElement, fragment: FragmentRecord, slotIndex: number, palette: Palette): void {
  canvas.width = TW;
  canvas.height = TH;
  const ctx = canvas.getContext('2d')!;
  const w = TW, h = TH;
  const spec = palette.papers[slotIndex % palette.papers.length];
  const { paper, ink, dark, soft } = spec;
  const accent = palette.line;
  const m = Math.round(w * 0.09);
  const u = w / 640;
  const tooth = 22;
  const rand = rng(slotIndex * 7919 + 13);

  // 纸底（锯齿顶）
  receiptPath(ctx, w, h, tooth);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.save();
  receiptPath(ctx, w, h, tooth);
  ctx.clip();

  // 热敏纸噪点
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.03)' : 'rgba(42,45,51,0.028)';
  for (let k = 0; k < 900; k++) {
    ctx.fillRect(rand() * w, tooth + rand() * (h - tooth), 1.6, 1.6);
  }

  const cx = w / 2;

  // 排版参数：加大顶部留白与行距，并按可用空间自适应，避免文字挤在票面上半部。
  const titleLH = 56 * u;
  const quoteLHMax = 46 * u;
  const headSec = 38 * u;
  const authorSec = 36 * u;
  const orderSec = (28 + 30 + 10 + 32) * u;
  const bottomBlock = 354 * u;
  const topPad = 84 * u;
  const safeBottom = h - 26 * u - 16 * u;
  const available = safeBottom - tooth;

  // 先按绘制字体折行，再根据剩余空间排版。
  ctx.textAlign = 'center';
  ctx.font = `700 ${54 * u}px ${MONO}`;
  const bookLines = wrapText(ctx, fragment.book.toUpperCase(), w - m * 2).slice(0, 3);
  ctx.font = `700 ${38 * u}px ${MONO}`;
  let quoteLines = wrapText(ctx, `"${fragment.body}"`, w - m * 2).slice(0, 6);

  const fixedTop = topPad + headSec + bookLines.length * titleLH + authorSec + orderSec;
  const spaceForQuote = available - fixedTop - 2 * u - bottomBlock;
  let quoteLH = quoteLHMax;
  if (quoteLines.length * quoteLH > spaceForQuote) {
    // 先收紧行距；仍放不下时，仅裁掉末尾并加省略号。
    quoteLH = Math.max(40 * u, spaceForQuote / Math.max(1, quoteLines.length));
    const fit = Math.max(1, Math.floor(spaceForQuote / quoteLH));
    if (quoteLines.length > fit) {
      quoteLines = quoteLines.slice(0, fit);
      quoteLines[quoteLines.length - 1] = `${quoteLines[quoteLines.length - 1]}…`;
    }
  }
  const needed = fixedTop + quoteLines.length * quoteLH + 2 * u + bottomBlock;
  const extra = Math.min(40 * u, Math.max(0, (available - needed) * 0.5));

  let y = tooth + topPad + extra;

  // 小票抬头（居中，小字）
  ctx.textAlign = 'center';
  ctx.fillStyle = soft;
  ctx.font = `400 ${16 * u}px ${MONO}`;
  ctx.fillText(`*** READING RECEIPT — N°${String(slotIndex + 1).padStart(2, '0')} ***`, cx, y);
  y += headSec;

  // 书名 = 居中主标题（大）
  ctx.fillStyle = ink;
  ctx.font = `700 ${54 * u}px ${MONO}`;
  for (const line of bookLines) {
    ctx.fillText(line, cx, y);
    y += titleLH;
  }
  ctx.font = `italic 400 ${17 * u}px ${MONO}`;
  ctx.fillStyle = soft;
  ctx.fillText(fitText(ctx, fragment.author, w - m * 2), cx, y);
  y += authorSec;
  dashed(ctx, m, w - m, y); y += 28 * u;

  // 订单信息（左右两栏，紧凑）
  const colW = (w - m * 2) * 0.46;
  ctx.textAlign = 'left';
  ctx.font = `700 ${20 * u}px ${MONO}`;
  ctx.fillStyle = ink;
  ctx.fillText(`ORDER N°${String(slotIndex + 1).padStart(2, '0')}`, m, y);
  ctx.textAlign = 'right';
  ctx.fillText(fitText(ctx, fragment.type.toUpperCase(), colW), w - m, y);
  ctx.textAlign = 'left';
  y += 30 * u;
  ctx.fillText(fitText(ctx, `DATE ${fragment.date}`, colW), m, y);
  ctx.textAlign = 'right';
  ctx.fillText(fitText(ctx, fragment.locator.toUpperCase(), colW), w - m, y);
  ctx.textAlign = 'left';
  y += 10 * u;
  dashed(ctx, m, w - m, y); y += 32 * u;

  // 书摘（大字号，铺满中部）
  ctx.font = `700 ${38 * u}px ${MONO}`;
  ctx.fillStyle = ink;
  for (const line of quoteLines) {
    ctx.fillText(line, m, y);
    y += quoteLH;
  }
  y += 2 * u;

  // 合计区（点线引导）
  ctx.font = `700 ${23 * u}px ${MONO}`;
  const rows: [string, string][] = [
    ['SUBTOTAL', '1 MEMORY'],
    ['TAX', '0.00'],
    ['STATUS', 'FILED'],
  ];
  for (const [k, v] of rows) {
    ctx.fillStyle = soft;
    ctx.fillText(k, m, y);
    // 点线
    const kw = ctx.measureText(k).width;
    const vw = ctx.measureText(v).width;
    ctx.save();
    ctx.fillStyle = dark ? 'rgba(237,234,226,0.3)' : 'rgba(42,45,51,0.25)';
    let dx = m + kw + 10;
    while (dx < w - m - vw - 10) { ctx.fillRect(dx, y - 4, 3, 3); dx += 12; }
    ctx.restore();
    ctx.fillStyle = ink;
    ctx.textAlign = 'right';
    ctx.fillText(v, w - m, y);
    ctx.textAlign = 'left';
    y += 36 * u;
  }
  y += 8 * u;
  dashed(ctx, m, w - m, y); y += 30 * u;

  // 合计
  ctx.font = `700 ${31 * u}px ${MONO}`;
  ctx.fillStyle = ink;
  ctx.fillText('TOTAL', m, y);
  ctx.textAlign = 'right';
  ctx.font = `700 ${22 * u}px ${MONO}`;
  ctx.fillText('$ STILL READING', w - m, y);
  ctx.textAlign = 'left';
  y += 30 * u;
  dashed(ctx, m, w - m, y); y += 30 * u;

  // 条码
  const bw = 220 * u;
  let bx = cx - bw / 2;
  ctx.fillStyle = ink;
  while (bx < cx + bw / 2) {
    const barW = (1 + Math.floor(rand() * 3)) * 2.2 * u;
    if (rand() > 0.42) ctx.fillRect(bx, y, barW, 52 * u);
    bx += barW + 2.2 * u;
  }
  ctx.textAlign = 'center';
  ctx.font = `400 ${14 * u}px ${MONO}`;
  ctx.fillText(fitText(ctx, `FRG-${fragment.id.toUpperCase()}`, w - m * 2), cx, y + 76 * u);
  y += 116 * u;

  ctx.font = `700 ${23 * u}px ${MONO}`;
  ctx.fillStyle = accent;
  ctx.fillText('THANK YOU.', cx, y);
  y += 32 * u;
  ctx.font = `400 ${15 * u}px ${MONO}`;
  ctx.fillStyle = soft;
  ctx.fillText('READ IT AGAIN SOON.', cx, y);

  // 底部撕口虚线
  ctx.textAlign = 'left';
  dashed(ctx, m, w - m, h - 26 * u);

  ctx.restore();
}

/** 背面：小票背面（与正面保持相同宽高比，避免贴图被拉伸） */
export function paintTagBack(canvas: HTMLCanvasElement, fragment: FragmentRecord, slotIndex: number, palette: Palette): void {
  const w = 512;
  const h = Math.round((w * TAG_H) / TAG_W);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const spec = palette.papers[slotIndex % palette.papers.length];
  const paper = spec.paper;
  const dark = spec.dark;
  const rand = rng(slotIndex * 331 + 7);

  receiptPath(ctx, w, h, 18);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.save();
  receiptPath(ctx, w, h, 18);
  ctx.clip();

  ctx.fillStyle = dark ? 'rgba(255,255,255,0.03)' : 'rgba(42,45,51,0.03)';
  for (let k = 0; k < 500; k++) {
    ctx.fillRect(rand() * w, 18 + rand() * (h - 18), 1.5, 1.5);
  }

  const ink = dark ? 'rgba(237,234,226,0.75)' : 'rgba(42,45,51,0.75)';
  const soft = dark ? 'rgba(237,234,226,0.5)' : 'rgba(42,45,51,0.5)';
  ctx.textAlign = 'center';
  ctx.font = `700 24px ${MONO}`;
  ctx.fillStyle = ink;
  ctx.fillText('MARGIN', w / 2, h / 2 - 60);
  ctx.font = `400 14px ${MONO}`;
  ctx.fillStyle = soft;
  ctx.fillText('THIS SIDE INTENTIONALLY', w / 2, h / 2 - 10);
  ctx.fillText('LEFT QUIET', w / 2, h / 2 + 14);
  ctx.strokeStyle = soft;
  ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(w * 0.2, h / 2 + 44); ctx.lineTo(w * 0.8, h / 2 + 44); ctx.stroke();
  ctx.font = `400 13px ${MONO}`;
  ctx.fillText(
    fitText(ctx, `N°${String(slotIndex + 1).padStart(2, '0')} · ${fragment.date}`, w * 0.66),
    w / 2,
    h / 2 + 78,
  );
  ctx.textAlign = 'left';
  ctx.restore();
}

export function makeTagTextures(fragment: FragmentRecord, slotIndex: number, palette: Palette) {
  const frontCanvas = document.createElement('canvas');
  paintTagFront(frontCanvas, fragment, slotIndex, palette);
  const front = new THREE.CanvasTexture(frontCanvas);
  front.colorSpace = THREE.SRGBColorSpace;
  front.anisotropy = 8;

  const backCanvas = document.createElement('canvas');
  paintTagBack(backCanvas, fragment, slotIndex, palette);
  const back = new THREE.CanvasTexture(backCanvas);
  back.colorSpace = THREE.SRGBColorSpace;
  back.anisotropy = 8;

  return { front, back };
}

export type TagMaterials = THREE.MeshStandardMaterial[];

export function makeTagMaterials(fragment: FragmentRecord, slotIndex: number, palette: Palette): TagMaterials {
  const { front, back } = makeTagTextures(fragment, slotIndex, palette);
  const paperColor = new THREE.Color(palette.papers[slotIndex % palette.papers.length].paper);
  const edge = new THREE.MeshStandardMaterial({
    color: paperColor.multiplyScalar(0.9),
    roughness: 0.58,
    metalness: 0.08,
    envMapIntensity: 0.9,
  });
  // 锯齿顶边需要透明裁剪；仅增强纸面反射质感，不改变贴图内容与颜色。
  const faceF = new THREE.MeshStandardMaterial({
    map: front,
    color: '#ffffff',
    toneMapped: false,
    transparent: true,
    alphaTest: 0.4,
    side: THREE.FrontSide,
    roughness: 0.38,
    metalness: 0.18,
    envMapIntensity: 1.25,
  });
  const faceB = new THREE.MeshStandardMaterial({
    map: back,
    color: '#ffffff',
    toneMapped: false,
    transparent: true,
    alphaTest: 0.4,
    side: THREE.FrontSide,
    roughness: 0.4,
    metalness: 0.16,
    envMapIntensity: 1.18,
  });
  return [edge, edge, edge, edge, faceF, faceB];
}

export function disposeTagMaterials(materials: TagMaterials | null): void {
  if (!materials) return;
  const seen = new Set<THREE.Material>();
  for (const material of materials) {
    if (seen.has(material)) continue;
    seen.add(material);
    const map = (material as THREE.MeshStandardMaterial).map;
    if (map) map.dispose();
    material.dispose();
  }
}
