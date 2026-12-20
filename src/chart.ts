import { measure, text, type TextStyle } from "./font.ts";
import { PADDING, WIDTH } from "./svg.ts";
import type { Theme } from "./theme.ts";

export type Segment = { label: string; value: number; color: string };

export const INNER = WIDTH - PADDING * 2;
export const TITLE: TextStyle = { face: "medium", size: 44 };
export const BIG: TextStyle = { face: "mono", size: 40 };
export const LABEL: TextStyle = { face: "sans", size: 30 };
export const SMALL: TextStyle = { face: "sans", size: 28 };
export const NUMBER: TextStyle = { face: "mono", size: 28 };

const BAR_HEIGHT = 12;
const BAR_GAP = 4;
const SWATCH = 16;
const LEGEND_GAP = 32;
export const LEGEND_LINE = 44;

export const format = (n: number): string => n.toLocaleString("en-US");

// 値の比で幅を分けた横棒。小さい値も見えるよう、各区画に最低 4px を残す
export const stackBar = (y: number, segments: Segment[]): string[] => {
  const shown = segments.filter((s) => s.value > 0);
  const total = shown.reduce((sum, s) => sum + s.value, 0);
  const room = INNER - BAR_GAP * (shown.length - 1);
  const widths = shown.map((s) => Math.max(4, (room * s.value) / total));
  const scale = room / widths.reduce((sum, w) => sum + w, 0);
  const starts = widths.map(
    (_, i) => PADDING + widths.slice(0, i).reduce((sum, w) => sum + w * scale + BAR_GAP, 0),
  );
  return shown.map(
    (s, i) =>
      `<rect x="${starts[i].toFixed(1)}" y="${y}" width="${(widths[i] * scale).toFixed(1)}" height="${BAR_HEIGHT}" rx="2" fill="${s.color}"/>`,
  );
};

type Item = { width: number; draw: (x: number, baseline: number) => string[] };

const legendItem = (s: Segment, valueText: string, t: Theme): Item => {
  const labelWidth = measure(s.label, SMALL);
  return {
    width: SWATCH + 12 + labelWidth + 12 + measure(valueText, NUMBER),
    draw: (x, baseline) => [
      `<rect x="${x}" y="${baseline - SWATCH - 2}" width="${SWATCH}" height="${SWATCH}" rx="2" fill="${s.color}"/>`,
      text(s.label, x + SWATCH + 12, baseline, SMALL, t.muted),
      text(valueText, x + SWATCH + 12 + labelWidth + 12, baseline, NUMBER, t.fg),
    ],
  };
};

// 凡例を左から並べ、幅を超えたら次の行に送る。描いた行数も返す
export const legend = (
  baseline: number,
  segments: Segment[],
  valueText: (s: Segment) => string,
  t: Theme,
): { lines: number; parts: string[] } => {
  const items = segments.map((s) => legendItem(s, valueText(s), t));
  const placed = items.reduce<{ x: number; line: number; parts: string[] }>(
    (acc, item) => {
      const wrap = acc.x > PADDING && acc.x + item.width > WIDTH - PADDING;
      const x = wrap ? PADDING : acc.x;
      const line = wrap ? acc.line + 1 : acc.line;
      return {
        x: x + item.width + LEGEND_GAP,
        line,
        parts: [...acc.parts, ...item.draw(x, baseline + line * LEGEND_LINE)],
      };
    },
    { x: PADDING, line: 0, parts: [] },
  );
  return { lines: placed.line + 1, parts: placed.parts };
};
