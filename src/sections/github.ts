import { type Block, breakdown, cardOf, gap, header, rule } from "../blocks.ts";
import { BIG, INNER, LABEL, NUMBER, SMALL, format } from "../chart.ts";
import { measure, text } from "../font.ts";
import type { GitHubData } from "../github.ts";
import { PADDING, WIDTH } from "../svg.ts";
import type { Theme } from "../theme.ts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CHART_TOP = 52;
const CHART_HEIGHT = 100;

const weeksOf = (days: GitHubData["calendar"]["days"]): { first: string; count: number }[] => {
  const offset = new Date(days[0].date).getUTCDay();
  const weekOf = (i: number): number => Math.floor((i + offset) / 7);
  return Array.from({ length: weekOf(days.length - 1) + 1 }, (_, w) => {
    const inWeek = days.filter((_, i) => weekOf(i) === w);
    return { first: inWeek[0].date, count: inWeek.reduce((sum, d) => sum + d.count, 0) };
  });
};

const calendar = (data: GitHubData, t: Theme): Block => {
  const weeks = weeksOf(data.calendar.days);
  const pitch = INNER / weeks.length;
  const max = Math.max(...weeks.map((w) => w.count));
  const monthStarts = weeks
    .map((w, i) => ({
      x: PADDING + i * pitch,
      label: MONTHS[Number(w.first.slice(5, 7)) - 1],
      day: Number(w.first.slice(8)),
    }))
    .filter(
      ({ x, label, day }) =>
        x > PADDING && day <= 7 && x + measure(label, SMALL) <= WIDTH - PADDING,
    );
  const bar = (count: number, i: number, y: number): string => {
    const h = count === 0 ? 3 : Math.max(3, (CHART_HEIGHT * count) / max);
    const top = y + CHART_TOP + CHART_HEIGHT - h;
    return `<rect x="${(PADDING + i * pitch).toFixed(1)}" y="${top.toFixed(1)}" width="${(pitch - 4).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${count === 0 ? t.line : t.accent}"/>`;
  };
  return {
    height: CHART_TOP + CHART_HEIGHT + 48,
    draw: (y) => [
      text("Contributions in the last year", PADDING, y + 22, LABEL, t.fg),
      text(format(data.calendar.total), WIDTH - PADDING, y + 22, NUMBER, t.fg, "end"),
      ...weeks.map((w, i) => bar(w.count, i, y)),
      ...monthStarts.map(({ x, label }) =>
        text(label, x, y + CHART_TOP + CHART_HEIGHT + 40, SMALL, t.muted),
      ),
    ],
  };
};

const percent = (value: number, total: number): string => `${((value * 100) / total).toFixed(1)}%`;

const languages = (data: GitHubData, t: Theme): Block => {
  const segments = data.languages.map((l) => ({ label: l.name, value: l.commits, color: l.color }));
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  return breakdown("Languages by commit", "", NUMBER, segments, (s) => percent(s.value, total), t);
};

type Part = { label: string; value: number };
type Stat = { title: string; parts: Part[] };

const sum = (parts: Part[]): number => parts.reduce((acc, p) => acc + p.value, 0);

const statsOf = (data: GitHubData): Stat[] => {
  const { commits, pullRequests: pr, issues } = data;
  const others = data.stars.slice(3).reduce((acc, s) => acc + s.count, 0);
  return [
    {
      title: "Commits",
      parts: [
        { label: "Own repos", value: commits.own },
        { label: "Other repos", value: commits.other },
      ],
    },
    {
      title: "Pull requests",
      parts: [
        { label: "Merged", value: pr.merged },
        { label: "Open", value: pr.open },
        { label: "Closed", value: pr.closed },
      ],
    },
    {
      title: "Issues",
      parts: [
        { label: "Closed", value: issues.closed },
        { label: "Open", value: issues.open },
      ],
    },
    {
      title: "Stars",
      parts: [
        ...data.stars.slice(0, 3).map((s) => ({ label: s.repo, value: s.count })),
        ...(others > 0 ? [{ label: "others", value: others }] : []),
      ],
    },
  ];
};

// 内訳の先頭 (いちばん見せたい値) だけ差し色にし、残りは灰色で順に薄くする
const stat = ({ title, parts }: Stat, t: Theme): Block => {
  const colors = [t.accent, t.muted, t.line, t.line];
  const segments = parts.map((p, i) => ({ ...p, color: colors[i] }));
  return breakdown(title, format(sum(parts)), BIG, segments, (s) => format(s.value), t);
};

const repositories = (count: number, t: Theme): Block => ({
  height: 38,
  draw: (y) => [
    text("Repositories", PADDING, y + 30, LABEL, t.fg),
    text(format(count), WIDTH - PADDING, y + 30, BIG, t.fg, "end"),
  ],
});

export const githubAlt = (data: GitHubData): string => {
  const total = data.languages.reduce((acc, l) => acc + l.commits, 0);
  const langs = data.languages.map((l) => `${l.name} ${percent(l.commits, total)}`).join(", ");
  const stats = statsOf(data)
    .map(({ title, parts }) => {
      const detail = parts.map((p) => `${p.label} ${format(p.value)}`).join(", ");
      return `${title} ${format(sum(parts))} (${detail})`;
    })
    .join("; ");
  return `GitHub — Contributions in the last year: ${format(data.calendar.total)} / Languages by commit: ${langs} / ${stats}; Repositories ${format(data.repositories)}`;
};

export const githubSvg = (data: GitHubData, t: Theme): string =>
  cardOf(
    [
      header("GitHub", t, `@${data.login}`),
      rule(t),
      calendar(data, t),
      rule(t),
      languages(data, t),
      rule(t),
      ...statsOf(data).flatMap((s) => [stat(s, t), gap(48)]),
      repositories(data.repositories, t),
    ],
    t,
  );
