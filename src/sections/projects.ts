import { type Block, breakdown, cardOf, gap, rule } from "../blocks.ts";
import { BIG, INNER, LABEL, NUMBER, SMALL, TITLE, format } from "../chart.ts";
import { type TextStyle, text, wrap } from "../font.ts";
import type { ProjectContent, ProjectData } from "../projects.ts";
import { PADDING, type Piece, WIDTH } from "../svg.ts";
import type { Theme } from "../theme.ts";

const FEATURED_NAME: TextStyle = { face: "medium", size: 64 };
const LINE_HEIGHT = 42;
const DOWNLOADS = "npm downloads (last 30 days)";

const top = (p: ProjectContent, d: ProjectData, t: Theme): Block => ({
  height: 30,
  draw: (y) => [
    text(p.category, PADDING, y + 22, SMALL, t.accent),
    ...(d.version ? [text(`v${d.version}`, WIDTH - PADDING, y + 22, NUMBER, t.muted, "end")] : []),
  ],
});

// 名前の字の大きさで、大きく見せるもの (featured) と他を分ける
const name = (p: ProjectContent, t: Theme): Block => {
  const style = p.featured ? FEATURED_NAME : TITLE;
  const baseline = Math.round(style.size * 0.72);
  return {
    height: baseline + 8,
    draw: (y) => [text(p.name, PADDING, y + baseline, style, t.fg)],
  };
};

const description = (p: ProjectContent, t: Theme): Block => {
  const lines = wrap(p.description, LABEL, INNER);
  return {
    height: 22 + (lines.length - 1) * LINE_HEIGHT + 8,
    draw: (y) => lines.map((l, i) => text(l, PADDING, y + 22 + i * LINE_HEIGHT, LABEL, t.muted)),
  };
};

const facts = (d: ProjectData, t: Theme): Block => {
  const items = [
    { label: "Stars", value: format(d.stars) },
    { label: "Languages", value: d.languages.join(" / ") },
  ];
  const column = INNER / items.length;
  return {
    height: 70,
    draw: (y) =>
      items.flatMap(({ label, value }, i) => [
        text(label, PADDING + i * column, y + 20, SMALL, t.muted),
        text(value, PADDING + i * column, y + 62, LABEL, t.fg),
      ]),
  };
};

const downloads = (d: ProjectData, t: Theme): Block[] => {
  if (d.downloads.length === 0) return [];
  const colors = [t.accent, t.muted, t.line];
  const segments = d.downloads.map((x, i) => ({ label: x.name, value: x.count, color: colors[i] }));
  const total = format(d.downloads.reduce((acc, x) => acc + x.count, 0));
  return [rule(t), breakdown(DOWNLOADS, total, BIG, segments, (s) => format(s.value), t)];
};

export const projectAlt = (p: ProjectContent, d: ProjectData): string => {
  const facts = [
    ...(d.version ? [`v${d.version}`] : []),
    `Stars ${format(d.stars)}`,
    `Languages ${d.languages.join(" / ")}`,
    ...(d.downloads.length > 0
      ? [`${DOWNLOADS}: ${d.downloads.map((x) => `${x.name} ${format(x.count)}`).join(", ")}`]
      : []),
  ];
  return `${p.name} — ${p.category}. ${p.description} ${facts.join(" / ")}`;
};

export const projectSvg = (p: ProjectContent, d: ProjectData, t: Theme, piece: Piece): string =>
  cardOf(
    [
      top(p, d, t),
      gap(28),
      name(p, t),
      gap(24),
      description(p, t),
      rule(t),
      facts(d, t),
      ...downloads(d, t),
    ],
    t,
    piece,
  );
