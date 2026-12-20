import { github, graphql } from "./api.ts";

export type GitHubData = {
  login: string;
  calendar: { total: number; days: { date: string; count: number }[] };
  commits: { own: number; other: number };
  languages: { name: string; color: string; commits: number }[];
  pullRequests: { merged: number; open: number; closed: number };
  issues: { closed: number; open: number };
  stars: { repo: string; count: number }[];
  repositories: number;
};

type RepoCommits = {
  repository: {
    owner: { login: string };
    isPrivate: boolean;
    primaryLanguage: { name: string; color: string } | null;
  };
  contributions: { totalCount: number };
};

// 手元では個人のトークンで取るので、非公開のものが混ざらないよう is:public で絞る
const count = async (login: string, filter: string): Promise<number> => {
  const q = encodeURIComponent(`author:${login} is:public ${filter}`);
  return (await github<{ total_count: number }>(`search/issues?per_page=1&q=${q}`)).total_count;
};

const PROFILE = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionYears
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100,
                 orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      nodes { name stargazerCount }
    }
  }
}`;

const COMMITS = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      commitContributionsByRepository(maxRepositories: 100) {
        repository { owner { login } isPrivate primaryLanguage { name color } }
        contributions { totalCount }
      }
    }
  }
}`;

type Profile = {
  user: {
    contributionsCollection: {
      contributionYears: number[];
      contributionCalendar: {
        totalContributions: number;
        weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
      };
    };
    repositories: { totalCount: number; nodes: { name: string; stargazerCount: number }[] };
  };
};

const commitsOf = async (login: string, year: number): Promise<RepoCommits[]> => {
  const data = await graphql<{
    user: { contributionsCollection: { commitContributionsByRepository: RepoCommits[] } };
  }>(COMMITS, { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` });
  return data.user.contributionsCollection.commitContributionsByRepository.filter(
    (r) => !r.repository.isPrivate,
  );
};

const languagesOf = (repos: RepoCommits[]): GitHubData["languages"] => {
  const byName = new Map<string, { name: string; color: string; commits: number }>();
  for (const { repository, contributions } of repos) {
    const lang = repository.primaryLanguage;
    if (!lang) continue;
    const prev = byName.get(lang.name)?.commits ?? 0;
    byName.set(lang.name, { ...lang, commits: prev + contributions.totalCount });
  }
  return [...byName.values()].sort((a, b) => b.commits - a.commits);
};

export const fetchGitHub = async (login: string): Promise<GitHubData> => {
  const { user } = await graphql<Profile>(PROFILE, { login });
  const { contributionYears, contributionCalendar } = user.contributionsCollection;
  const repos = (await Promise.all(contributionYears.map((y) => commitsOf(login, y)))).flat();
  const commitsWhere = (own: boolean): number =>
    repos
      .filter((r) => (r.repository.owner.login === login) === own)
      .reduce((sum, r) => sum + r.contributions.totalCount, 0);
  const [merged, open, closed, issuesClosed, issuesOpen] = await Promise.all([
    count(login, "type:pr is:merged"),
    count(login, "type:pr is:open"),
    count(login, "type:pr is:closed is:unmerged"),
    count(login, "type:issue is:closed"),
    count(login, "type:issue is:open"),
  ]);
  return {
    login,
    calendar: {
      total: contributionCalendar.totalContributions,
      days: contributionCalendar.weeks
        .flatMap((w) => w.contributionDays)
        .map((d) => ({ date: d.date, count: d.contributionCount })),
    },
    commits: { own: commitsWhere(true), other: commitsWhere(false) },
    languages: languagesOf(repos),
    pullRequests: { merged, open, closed },
    issues: { closed: issuesClosed, open: issuesOpen },
    stars: user.repositories.nodes
      .filter((r) => r.stargazerCount > 0)
      .map((r) => ({ repo: r.name, count: r.stargazerCount })),
    repositories: user.repositories.totalCount,
  };
};
