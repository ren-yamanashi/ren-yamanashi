import { getJson, graphql } from "./api.ts";

export type ProjectContent = {
  repo: string;
  name: string;
  category: string;
  featured?: boolean;
  description: string;
  npm?: string[];
};

export type ProjectData = {
  url: string;
  stars: number;
  languages: string[];
  version?: string;
  downloads: { name: string; count: number }[];
};

const REPO = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    url
    stargazerCount
    latestRelease { tagName }
    languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
      totalSize
      edges { size node { name } }
    }
  }
}`;

type Repo = {
  repository: {
    url: string;
    stargazerCount: number;
    latestRelease: { tagName: string } | null;
    languages: { totalSize: number; edges: { size: number; node: { name: string } }[] };
  };
};

// npm に出しているものは npm の版を、そうでないものは GitHub の最新のリリースの版を使う
const versionOf = async (repo: Repo["repository"], npm: string[]): Promise<string | undefined> => {
  if (npm.length > 0) {
    return (await getJson<{ version: string }>(`https://registry.npmjs.org/${npm[0]}/latest`))
      .version;
  }
  return repo.latestRelease?.tagName.match(/\d+\.\d+\.\d+/)?.[0];
};

const downloadsOf = async (name: string): Promise<{ name: string; count: number }> => {
  const url = `https://api.npmjs.org/downloads/point/last-month/${name}`;
  return { name, count: (await getJson<{ downloads: number }>(url)).downloads };
};

const fetchProject = async (login: string, p: ProjectContent): Promise<ProjectData> => {
  const { repository } = await graphql<Repo>(REPO, { owner: login, name: p.repo });
  const npm = p.npm ?? [];
  const { totalSize, edges } = repository.languages;
  return {
    url: repository.url,
    stars: repository.stargazerCount,
    // 設定のスクリプトのように少しだけ含まれる言語は出さない
    languages: edges.filter((e) => e.size / totalSize >= 0.1).map((e) => e.node.name),
    version: await versionOf(repository, npm),
    downloads: await Promise.all(npm.map(downloadsOf)),
  };
};

export const fetchProjects = (login: string, projects: ProjectContent[]): Promise<ProjectData[]> =>
  Promise.all(projects.map((p) => fetchProject(login, p)));
