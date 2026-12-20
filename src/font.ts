import { readFileSync } from "node:fs";

import opentype from "opentype.js";

// SVG は README に <img> で載るので Web フォントを読めない。字は輪郭のパスにして埋め込む
const load = (file: string): opentype.Font => {
  const buf = readFileSync(new URL(`../fonts/${file}`, import.meta.url));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
};

const FONTS = {
  sans: load("Geist-Regular.ttf"),
  medium: load("Geist-Medium.ttf"),
  mono: load("GeistMono-Regular.ttf"),
};

export type TextStyle = { face: keyof typeof FONTS; size: number };

export const measure = (text: string, style: TextStyle): number =>
  FONTS[style.face].getAdvanceWidth(text, style.size);

// 語の切れ目で折り返す
export const wrap = (value: string, style: TextStyle, maxWidth: number): string[] =>
  value.split(" ").reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && measure(`${last} ${word}`, style) <= maxWidth) {
      return [...lines.slice(0, -1), `${last} ${word}`];
    }
    return [...lines, word];
  }, []);

export const text = (
  value: string,
  x: number,
  baseline: number,
  style: TextStyle,
  fill: string,
  anchor: "start" | "end" = "start",
): string => {
  const left = anchor === "end" ? x - measure(value, style) : x;
  const d = FONTS[style.face].getPath(value, left, baseline, style.size).toPathData(1);
  return `<path d="${d}" fill="${fill}"/>`;
};
