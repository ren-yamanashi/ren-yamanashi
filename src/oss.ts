import { dataUri, github, graphql } from "./api.ts";

export type OssRepo = { repo: string; stars: number; pullRequests: number; issues: number };

type SearchPage = { total_count: number; items: { repository_url: string }[] };

const PER_PAGE = 100;

// 検索の結果は 1 回に 100 件までしか返らないので、全件そろうまでページを進める
const searchRepos = async (login: string, filter: string, page = 1): Promise<string[]> => {
  const q = encodeURIComponent(`author:${login} is:public -user:${login} ${filter}`);
  const res = await github<SearchPage>(`search/issues?q=${q}&per_page=${PER_PAGE}&page=${page}`);
  const repos = res.items.map((i) => i.repository_url.replace("https://api.github.com/repos/", ""));
  if (page * PER_PAGE >= res.total_count) return repos;
  return [...repos, ...(await searchRepos(login, filter, page + 1))];
};

const countBy = (repos: string[]): Map<string, number> =>
  repos.reduce((acc, r) => acc.set(r, (acc.get(r) ?? 0) + 1), new Map<string, number>());

export const fetchOss = async (login: string): Promise<OssRepo[]> => {
  const [prs, issues] = (
    await Promise.all([searchRepos(login, "is:pr is:merged"), searchRepos(login, "is:issue")])
  ).map(countBy);
  const names = [...new Set([...prs.keys(), ...issues.keys()])];
  const repos = await Promise.all(
    names.map(async (repo) => ({
      repo,
      stars: (await github<{ stargazers_count: number }>(`repos/${repo}`)).stargazers_count,
      pullRequests: prs.get(repo) ?? 0,
      issues: issues.get(repo) ?? 0,
    })),
  );
  const total = (r: OssRepo): number => r.pullRequests + r.issues;
  return repos.sort((a, b) => total(b) - total(a) || b.stars - a.stars);
};

export type Sponsor = { login: string; avatar: string };

const SPONSORING = `query($login: String!) {
  user(login: $login) {
    sponsoring(first: 100) {
      nodes {
        ... on User { login avatarUrl(size: 128) }
        ... on Organization { login avatarUrl(size: 128) }
      }
    }
  }
}`;

type Sponsoring = { user: { sponsoring: { nodes: { login: string; avatarUrl: string }[] } } };

export const fetchSponsoring = async (login: string): Promise<Sponsor[]> => {
  const { nodes } = (await graphql<Sponsoring>(SPONSORING, { login })).user.sponsoring;
  return Promise.all(
    nodes.map(async (n) => ({ login: n.login, avatar: await dataUri(n.avatarUrl) })),
  );
};
