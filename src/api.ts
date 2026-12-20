const get = async (url: string, init?: RequestInit): Promise<Response> => {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`${url}: ${res.status} ${await res.text()}`);
  return res;
};

export const getJson = async <T>(url: string, init?: RequestInit): Promise<T> =>
  (await (await get(url, init)).json()) as T;

export const getText = async (url: string): Promise<string> => (await get(url)).text();

export const getBytes = async (url: string): Promise<Buffer> =>
  Buffer.from(await (await get(url)).arrayBuffer());

// SVG は README に <img> で載り、中から外の画像を読めないので、画像は中身ごと埋め込む
export const dataUri = async (url: string): Promise<string> => {
  const res = await get(url);
  const type = res.headers.get("content-type") ?? "image/png";
  return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
};

export const github = async <T>(path: string, body?: unknown): Promise<T> => {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN is required");
  return getJson<T>(`https://api.github.com/${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json" },
    body: body ? JSON.stringify(body) : undefined,
  });
};

export const graphql = async <T>(query: string, variables: Record<string, unknown>): Promise<T> => {
  const res = await github<{ data?: T; errors?: unknown }>("graphql", { query, variables });
  if (!res.data || res.errors) throw new Error(`GitHub GraphQL: ${JSON.stringify(res.errors)}`);
  return res.data;
};
