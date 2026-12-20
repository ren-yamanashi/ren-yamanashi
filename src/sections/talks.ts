import { type Block, cardOf } from "../blocks.ts";
import { SMALL } from "../chart.ts";
import { type TextStyle, text, wrap } from "../font.ts";
import { PADDING, type Piece, WIDTH } from "../svg.ts";
import type { Talk } from "../talks.ts";
import type { Theme } from "../theme.ts";

const TITLE: TextStyle = { face: "medium", size: 32 };
const THUMBNAIL = { width: 240, height: 135 };
const TEXT_X = PADDING + THUMBNAIL.width + 32;
const TEXT_WIDTH = WIDTH - PADDING - TEXT_X;

// rise は 1 つ前の行の baseline からの距離
type Line = { value: string; style: TextStyle; fill: string; rise: number };

const dateOf = (date: string): string =>
  new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

const wrapped = (
  value: string,
  style: TextStyle,
  fill: string,
  first: number,
  next: number,
): Line[] =>
  wrap(value, style, TEXT_WIDTH).map((v, i) => ({
    value: v,
    style,
    fill,
    rise: i === 0 ? first : next,
  }));

// 題は英訳して載せているので、スライドの言語を書いて開く前に分かるようにする
const linesOf = (talk: Talk, t: Theme): Line[] => [
  { value: talk.event, style: SMALL, fill: t.accent, rise: 22 },
  ...wrapped(talk.title, TITLE, t.fg, 48, 40),
  ...(talk.subtitle ? wrapped(talk.subtitle, SMALL, t.muted, 40, 36) : []),
  ...wrapped(`${dateOf(talk.date)} · Slides in ${talk.language}`, SMALL, t.muted, 48, 36),
];

const thumbnail = (image: string, y: number, t: Theme): string => {
  const { width, height } = THUMBNAIL;
  return [
    `<clipPath id="thumbnail"><rect x="${PADDING}" y="${y}" width="${width}" height="${height}" rx="8"/></clipPath>`,
    `<image href="${image}" x="${PADDING}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" clip-path="url(#thumbnail)"/>`,
    `<rect x="${PADDING + 1}" y="${y + 1}" width="${width - 2}" height="${height - 2}" rx="7" fill="none" stroke="${t.line}" stroke-width="2"/>`,
  ].join("");
};

const body = (talk: Talk, image: string, t: Theme): Block => {
  const lines = linesOf(talk, t).reduce<(Line & { baseline: number })[]>(
    (acc, l) => [...acc, { ...l, baseline: (acc.at(-1)?.baseline ?? 0) + l.rise }],
    [],
  );
  const textHeight = (lines.at(-1)?.baseline ?? 0) + 8;
  return {
    height: Math.max(THUMBNAIL.height, textHeight),
    draw: (y) => [
      thumbnail(image, y, t),
      ...lines.map((l) => text(l.value, TEXT_X, y + l.baseline, l.style, l.fill)),
    ],
  };
};

export const talkAlt = (talk: Talk): string =>
  `${talk.event}, ${dateOf(talk.date)} — ${talk.title}${talk.subtitle ? `: ${talk.subtitle}` : ""} (slides in ${talk.language})`;

export const talkSvg = (talk: Talk, image: string, t: Theme, piece: Piece): string =>
  cardOf([body(talk, image, t)], t, piece);
