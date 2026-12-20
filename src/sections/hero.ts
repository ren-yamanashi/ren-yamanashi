import { measure, text, type TextStyle } from "../font.ts";
import { PADDING, WIDTH, card, hline, svg } from "../svg.ts";
import type { Theme } from "../theme.ts";

export type Hero = {
  name: string;
  role: string;
  location: string;
  interests: string[];
};

const NAME: TextStyle = { face: "medium", size: 88 };
const ROLE: TextStyle = { face: "sans", size: 32 };
const SUB: TextStyle = { face: "sans", size: 28 };

const NAME_BASELINE = 112;
const RULE_Y = 150;
const ROLE_BASELINE = 204;
const INTERESTS_BASELINE = 254;
const HEIGHT = 302;

export const heroAlt = (hero: Hero): string =>
  `${hero.name} — ${hero.role}, ${hero.location} — ${hero.interests.join(" / ")}`;

export const heroSvg = (hero: Hero, t: Theme): string => {
  const dotX = PADDING + measure(hero.name, NAME) + 16;
  return svg(HEIGHT, [
    card(HEIGHT, t.card),
    text(hero.name, PADDING, NAME_BASELINE, NAME, t.fg),
    `<circle cx="${dotX}" cy="${NAME_BASELINE - 8}" r="8" fill="${t.accent}"/>`,
    hline(RULE_Y, t.line),
    text(hero.role, PADDING, ROLE_BASELINE, ROLE, t.fg),
    text(hero.location, WIDTH - PADDING, ROLE_BASELINE, SUB, t.muted, "end"),
    text(hero.interests.join("  /  "), PADDING, INTERESTS_BASELINE, SUB, t.muted),
  ]);
};
