import * as icons from "simple-icons";
import type { SimpleIcon } from "simple-icons";

import { cardOf } from "../blocks.ts";
import { LABEL } from "../chart.ts";
import { text } from "../font.ts";
import { PADDING, type Piece, WIDTH } from "../svg.ts";
import type { Theme } from "../theme.ts";

// icon は simple-icons のアイコンの slug
export type Link = { name: string; url: string; icon: string };

const ICON = 32;

const addressOf = (url: string): string => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

// ブランドの色は X と dev.to が黒でダークモードの背景に埋もれるので、字と同じ色で描く
const logo = (slug: string, y: number, t: Theme): string => {
  const icon = Object.values(icons)
    .filter((i): i is SimpleIcon => "slug" in i)
    .find((i) => i.slug === slug);
  if (!icon) throw new Error(`simple-icons has no icon "${slug}"`);
  return `<path transform="translate(${PADDING} ${y}) scale(${ICON / 24})" d="${icon.path}" fill="${t.fg}"/>`;
};

export const linkAlt = (link: Link): string => `${link.name}: ${addressOf(link.url)}`;

export const linkSvg = (link: Link, t: Theme, piece: Piece): string =>
  cardOf(
    [
      {
        height: 38,
        draw: (y) => [
          logo(link.icon, y + 3, t),
          text(link.name, PADDING + ICON + 20, y + 30, LABEL, t.fg),
          text(addressOf(link.url), WIDTH - PADDING, y + 30, LABEL, t.muted, "end"),
        ],
      },
    ],
    t,
    piece,
  );
