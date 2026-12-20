import { LABEL, LEGEND_LINE, type Segment, TITLE, legend, stackBar } from "./chart.ts";
import { type TextStyle, text } from "./font.ts";
import { PADDING, type Piece, WIDTH, card, hline, svg } from "./svg.ts";
import type { Theme } from "./theme.ts";

// カードの中身を上から積む単位。height は描いたものの下端まで (字の下へのはみ出し 8px を含む)
export type Block = { height: number; draw: (y: number) => string[] };

export const gap = (height: number): Block => ({ height, draw: () => [] });

export const rule = (t: Theme): Block => ({ height: 92, draw: (y) => [hline(y + 40, t.line)] });

export const header = (title: string, t: Theme, meta?: string): Block => ({
  height: 42,
  draw: (y) => [
    text(title, PADDING, y + 34, TITLE, t.fg),
    ...(meta ? [text(meta, WIDTH - PADDING, y + 34, LABEL, t.muted, "end")] : []),
  ],
});

// 見出しと合計、横棒と凡例。凡例が何行になるかは描くまで分からないので、先に 1 度並べて行数を得る
export const breakdown = (
  title: string,
  total: string,
  totalStyle: TextStyle,
  segments: Segment[],
  valueText: (s: Segment) => string,
  t: Theme,
): Block => {
  const lines = legend(0, segments, valueText, t).lines;
  return {
    height: 108 + (lines - 1) * LEGEND_LINE + 8,
    draw: (y) => [
      text(title, PADDING, y + 30, LABEL, t.fg),
      text(total, WIDTH - PADDING, y + 30, totalStyle, t.fg, "end"),
      ...stackBar(y + 52, segments),
      ...legend(y + 108, segments, valueText, t).parts,
    ],
  };
};

const place = (blocks: Block[], top: number): { y: number; parts: string[] } =>
  blocks.reduce<{ y: number; parts: string[] }>(
    (acc, b) => ({ y: acc.y + b.height, parts: [...acc.parts, ...b.draw(acc.y)] }),
    { y: top, parts: [] },
  );

// first の下につなげるカード (middle / last) は、上端に区切りの線を引く
export const cardOf = (blocks: Block[], t: Theme, piece: Piece = "single"): string => {
  const { y, parts } = place(blocks, PADDING);
  const height = Math.round(y + PADDING);
  const divider = piece === "middle" || piece === "last" ? [hline(1, t.line)] : [];
  return svg(height, [card(height, t.card, piece), ...divider, ...parts]);
};

// 行ごとにリンクを付けるため 1 行ずつ分けた画像。つなぎ目に余白も線も置かず、1 枚のカードの中の行に見せる
export const rowOf = (blocks: Block[], t: Theme, piece: Piece): string => {
  const top = piece === "single" || piece === "first" ? PADDING : 0;
  const bottom = piece === "single" || piece === "last" ? PADDING : 0;
  const { y, parts } = place(blocks, top);
  const height = Math.round(y + bottom);
  return svg(height, [card(height, t.card, piece), ...parts]);
};

export const pieceOf = (index: number, count: number): Piece =>
  index === count - 1 ? "last" : "middle";

// 中身のカードを 1 枚ずつリンクにする節で、カードの並びの上につなげて置く見出し
export const headingCard = (title: string, t: Theme): string =>
  cardOf([header(title, t)], t, "first");
