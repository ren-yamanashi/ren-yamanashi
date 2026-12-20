import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

import { headingCard, pieceOf } from "./blocks.ts";
import { loadData } from "./data.ts";
import type { ProjectContent } from "./projects.ts";
import { type Image, readme } from "./readme.ts";
import { githubAlt, githubSvg } from "./sections/github.ts";
import { type Hero, heroAlt, heroSvg } from "./sections/hero.ts";
import { type Link, linkAlt, linkSvg } from "./sections/links.ts";
import {
  ossHeadingAlt,
  ossHeadingSvg,
  repoAlt,
  repoSvg,
  sponsorAlt,
  sponsorSvg,
  sponsoringSvg,
} from "./sections/oss.ts";
import { projectAlt, projectSvg } from "./sections/projects.ts";
import { talkAlt, talkSvg } from "./sections/talks.ts";
import type { Piece } from "./svg.ts";
import type { Talk } from "./talks.ts";
import { THEMES, type Theme } from "./theme.ts";

type Content = {
  login: string;
  hero: Hero;
  projects: ProjectContent[];
  talks: Talk[];
  links: Link[];
};

type Section = Image & { render: (theme: Theme) => string };
type Row = Image & { render: (theme: Theme, piece: Piece) => string };

const ROOT = new URL("../", import.meta.url);
const content: Content = JSON.parse(readFileSync(new URL("content.json", ROOT), "utf8"));
const data = await loadData(content, process.env.GITHUB_DATA_CACHE);

const projects: Section[] = content.projects.map((p, i) => {
  const d = data.projects[p.repo];
  return {
    name: `project-${p.repo}`,
    alt: projectAlt(p, d),
    href: d.url,
    render: (t) => projectSvg(p, d, t, pieceOf(i, content.projects.length)),
  };
});

const talks: Section[] = content.talks.map((talk, i) => ({
  name: `talk-${talk.date}`,
  alt: talkAlt(talk),
  href: talk.slides,
  render: (t) => talkSvg(talk, data.thumbnails[talk.slides], t, pieceOf(i, content.talks.length)),
}));

const links: Section[] = content.links.map((link, i) => ({
  name: `link-${link.name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`,
  alt: linkAlt(link),
  href: link.url,
  render: (t) => linkSvg(link, t, pieceOf(i, content.links.length)),
}));

const ossRows: Row[] = [
  ...data.oss.map((r) => ({
    name: `oss-${r.repo.replace("/", "_")}`,
    alt: repoAlt(r),
    href: `https://github.com/${r.repo}`,
    render: (t: Theme, piece: Piece) => repoSvg(r, t, piece),
  })),
  ...(data.sponsoring.length === 0
    ? []
    : [
        { name: "oss-sponsoring", alt: "Sponsoring", render: sponsoringSvg },
        ...data.sponsoring.map((s) => ({
          name: `sponsor-${s.login}`,
          alt: sponsorAlt(s),
          href: `https://github.com/${s.login}`,
          render: (t: Theme, piece: Piece) => sponsorSvg(s, t, piece),
        })),
      ]),
];

const oss: Section[] = ossRows.map((row, i) => ({
  ...row,
  render: (t) => row.render(t, pieceOf(i, ossRows.length)),
}));

// 1 つの組は README の同じ段落に並べ、1 枚のカードにつなげて見せる
const groups: Section[][] = [
  [{ name: "hero", alt: heroAlt(content.hero), render: (t) => heroSvg(content.hero, t) }],
  [{ name: "github", alt: githubAlt(data.github), render: (t) => githubSvg(data.github, t) }],
  [{ name: "projects", alt: "Projects", render: (t) => headingCard("Projects", t) }, ...projects],
  [
    { name: "oss", alt: ossHeadingAlt(data.oss), render: (t) => ossHeadingSvg(data.oss, t) },
    ...oss,
  ],
  [{ name: "talks", alt: "Talks", render: (t) => headingCard("Talks", t) }, ...talks],
  [{ name: "links", alt: "Links", render: (t) => headingCard("Links", t) }, ...links],
];

const files = new Map<string, string>([["README.md", readme(groups)]]);
for (const section of groups.flat()) {
  for (const theme of THEMES) {
    files.set(`assets/${section.name}-${theme.name}.svg`, section.render(theme));
  }
}

const ASSETS = new URL("assets/", ROOT);
mkdirSync(ASSETS, { recursive: true });
// content.json から消した項目の画像が残って commit されないよう、今回作らないものは消す
for (const file of readdirSync(ASSETS)) {
  if (!files.has(`assets/${file}`)) rmSync(new URL(file, ASSETS));
}
for (const [path, body] of files) {
  writeFileSync(new URL(path, ROOT), body);
}
