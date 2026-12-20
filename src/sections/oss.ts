import { type Block, gap, header, rowOf, rule } from "../blocks.ts";
import { BIG, LABEL, SMALL, format } from "../chart.ts";
import { text } from "../font.ts";
import type { OssRepo, Sponsor } from "../oss.ts";
import { PADDING, type Piece, WIDTH } from "../svg.ts";
import type { Theme } from "../theme.ts";

const AVATAR = 64;

const COLUMNS = [
  { label: "PRs", right: WIDTH - PADDING - 150, value: (r: OssRepo) => r.pullRequests },
  { label: "Issues", right: WIDTH - PADDING, value: (r: OssRepo) => r.issues },
];

const totals = (repos: OssRepo[]): { prs: number; issues: number } => ({
  prs: repos.reduce((acc, r) => acc + r.pullRequests, 0),
  issues: repos.reduce((acc, r) => acc + r.issues, 0),
});

const columnLabels = (t: Theme): Block => ({
  height: 30,
  draw: (y) => COLUMNS.map((c) => text(c.label, c.right, y + 22, SMALL, t.muted, "end")),
});

// 0 件の欄は薄い色にして、件数のある欄を目立たせる
const row = (r: OssRepo, t: Theme): Block => ({
  height: 80,
  draw: (y) => [
    text(r.repo, PADDING, y + 30, LABEL, t.fg),
    text(`${format(r.stars)} stars`, PADDING, y + 72, SMALL, t.muted),
    ...COLUMNS.map((c) => {
      const value = c.value(r);
      return text(format(value), c.right, y + 50, BIG, value === 0 ? t.line : t.fg, "end");
    }),
  ],
});

const avatar = (s: Sponsor, x: number, y: number, t: Theme): string => {
  const r = AVATAR / 2;
  return [
    `<clipPath id="avatar"><circle cx="${x + r}" cy="${y + r}" r="${r}"/></clipPath>`,
    `<image href="${s.avatar}" x="${x}" y="${y}" width="${AVATAR}" height="${AVATAR}" clip-path="url(#avatar)"/>`,
    `<circle cx="${x + r}" cy="${y + r}" r="${r - 1}" fill="none" stroke="${t.line}" stroke-width="2"/>`,
  ].join("");
};

export const ossHeadingAlt = (repos: OssRepo[]): string => {
  const { prs, issues } = totals(repos);
  return `OSS Contributions — ${format(prs)} merged pull requests and ${format(issues)} issues`;
};

export const ossHeadingSvg = (repos: OssRepo[], t: Theme): string => {
  const { prs, issues } = totals(repos);
  return rowOf(
    [
      header("OSS Contributions", t, `${format(prs)} PRs / ${format(issues)} issues`),
      rule(t),
      columnLabels(t),
    ],
    t,
    "first",
  );
};

export const repoAlt = (r: OssRepo): string =>
  `${r.repo} (${format(r.stars)} stars): ${format(r.pullRequests)} PRs, ${format(r.issues)} issues`;

export const repoSvg = (r: OssRepo, t: Theme, piece: Piece): string =>
  rowOf([gap(24), row(r, t)], t, piece);

export const sponsoringSvg = (t: Theme, piece: Piece): string =>
  rowOf(
    [rule(t), { height: 30, draw: (y) => [text("Sponsoring", PADDING, y + 22, LABEL, t.fg)] }],
    t,
    piece,
  );

export const sponsorAlt = (s: Sponsor): string => `Sponsoring @${s.login}`;

export const sponsorSvg = (s: Sponsor, t: Theme, piece: Piece): string =>
  rowOf(
    [
      gap(20),
      {
        height: AVATAR,
        draw: (y) => [
          avatar(s, PADDING, y, t),
          text(`@${s.login}`, PADDING + AVATAR + 16, y + AVATAR / 2 + 10, LABEL, t.muted),
        ],
      },
    ],
    t,
    piece,
  );
