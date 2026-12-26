// 配色工具：纯函数，无 React 依赖，可被 3D 纹理 / SVG 封面 / DOM 复用。
// 规则（K 定）：4 色中取 3 色作卡纸，最深一色作连接线/强调色；
// 卡纸文字色从 4 色里挑对比度最高者（双色参考图风格），不足 4.5 时回退近黑/近白。

export type ThemeColors = [string, string, string, string];

export type PaperSpec = {
  paper: string;
  ink: string;
  dark: boolean;
  soft: string;
};

export type Palette = {
  papers: PaperSpec[];
  line: string;
  bright: string;
  raw: ThemeColors;
};

const NEAR_BLACK = '#141414';
const NEAR_WHITE = '#F7F1EA';

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

/** WCAG 相对亮度（0–1）。 */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 对比度（1–21）。 */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function mixWhite(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export function pickInk(paper: string, colors: ThemeColors): string {
  let best = colors[0];
  let bestRatio = 0;
  for (const color of colors) {
    const ratio = contrast(color, paper);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      best = color;
    }
  }
  if (bestRatio >= 4.5) return best;
  return contrast(NEAR_BLACK, paper) >= contrast(NEAR_WHITE, paper) ? NEAR_BLACK : NEAR_WHITE;
}

export function makePalette(raw: ThemeColors): Palette {
  // 按亮度降序：前 3 = 卡纸（亮→暗），最后 = 最深色（连接线）。
  const sorted = [...raw].sort((a, b) => luminance(b) - luminance(a));
  const papers = sorted.slice(0, 3);
  const line = sorted[sorted.length - 1];
  const specs: PaperSpec[] = papers.map((paper) => {
    const ink = pickInk(paper, raw);
    return {
      paper,
      ink,
      dark: luminance(ink) > luminance(paper),
      soft: withAlpha(ink, 0.6),
    };
  });
  return { papers: specs, line, bright: mixWhite(line, 0.5), raw };
}

// 原味默认：纸 #F5EFE5 / #9692AC / #793F4D，线 #2E4C8C。
export const MARGIN_COLORS: ThemeColors = ['#F5EFE5', '#9692AC', '#793F4D', '#2E4C8C'];

export const DEFAULT_PALETTE: Palette = makePalette(MARGIN_COLORS);
