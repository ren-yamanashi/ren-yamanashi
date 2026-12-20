import sharp from "sharp";

import { getBytes, getText } from "./api.ts";

export type Talk = {
  event: string;
  date: string;
  title: string;
  subtitle?: string;
  language: string;
  slides: string;
};

const OG_IMAGE = /<meta\s+property="og:image"\s+content="([^"]+)"/;

// カードには幅 240 で載せる。元の画像は 200KB を超えるものがあり、そのまま埋め込むと SVG が重いので、
// 高密度の画面でもぼやけない 2 倍の幅に縮めて JPEG にする
const THUMBNAIL_PIXELS = 480;

const thumbnailOf = async (slides: string): Promise<string> => {
  const url = (await getText(slides)).match(OG_IMAGE)?.[1];
  if (!url) throw new Error(`${slides}: og:image not found`);
  const image = await sharp(await getBytes(url.replaceAll("&amp;", "&")))
    .resize({ width: THUMBNAIL_PIXELS })
    .jpeg({ quality: 80 })
    .toBuffer();
  return `data:image/jpeg;base64,${image.toString("base64")}`;
};

export const fetchThumbnails = async (talks: Talk[]): Promise<Record<string, string>> =>
  Object.fromEntries(
    await Promise.all(talks.map(async (t) => [t.slides, await thumbnailOf(t.slides)] as const)),
  );
