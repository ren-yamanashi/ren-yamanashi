import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { type GitHubData, fetchGitHub } from "./github.ts";
import { type OssRepo, type Sponsor, fetchOss, fetchSponsoring } from "./oss.ts";
import { type ProjectContent, type ProjectData, fetchProjects } from "./projects.ts";
import { type Talk, fetchThumbnails } from "./talks.ts";

export type Data = {
  github: GitHubData;
  projects: Record<string, ProjectData>;
  oss: OssRepo[];
  sponsoring: Sponsor[];
  thumbnails: Record<string, string>;
};

type Source = { login: string; projects: ProjectContent[]; talks: Talk[] };

const fetchData = async ({ login, projects, talks }: Source): Promise<Data> => {
  const [github, projectData, oss, sponsoring, thumbnails] = await Promise.all([
    fetchGitHub(login),
    fetchProjects(login, projects),
    fetchOss(login),
    fetchSponsoring(login),
    fetchThumbnails(talks),
  ]);
  return {
    github,
    projects: Object.fromEntries(projects.map((p, i) => [p.repo, projectData[i]])),
    oss,
    sponsoring,
    thumbnails,
  };
};

// プレビューでは保存のたびに作り直すので、取得した結果を cache に置いて API の回数を抑える。
// content.json に足したリポジトリや発表が cache に無ければ取り直す
export const loadData = async (source: Source, cache?: string): Promise<Data> => {
  if (cache && existsSync(cache)) {
    const cached = JSON.parse(readFileSync(cache, "utf8")) as Data;
    const covered =
      source.projects.every((p) => p.repo in cached.projects) &&
      source.talks.every((t) => t.slides in cached.thumbnails);
    if (covered) return cached;
  }
  const data = await fetchData(source);
  if (cache) writeFileSync(cache, JSON.stringify(data));
  return data;
};
