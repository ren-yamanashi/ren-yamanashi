import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, watch } from "node:fs";
import { type ServerResponse, createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = new URL("../", import.meta.url);
const PORT = Number(process.env.PORT ?? 4870);
const WATCHED = /^(content\.json|src\/|fonts\/)/;
// GitHub のプロフィールで README の本文が占める幅 (画面の幅 1280px / 390px で測った値)
const WIDTHS = { desktop: 846, mobile: 308 };

const token =
  process.env.GITHUB_TOKEN ?? execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
// GitHub のデータはプレビューを起動した回ごとに 1 度だけ取り、以後の作り直しでは使い回す
const cache = join(tmpdir(), `readme-preview-${process.pid}.json`);

let html = "";
let error = "";
const clients = new Set<ServerResponse>();

const build = (): Promise<void> =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["src/build.ts"], {
      cwd: ROOT,
      stdio: "pipe",
      env: { ...process.env, GITHUB_TOKEN: token, GITHUB_DATA_CACHE: cache },
    });
    let stderr = "";
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(stderr))));
  });

// GitHub と同じ規則で HTML に変換するため、GitHub の Markdown API を使う
const render = async (): Promise<string> => {
  const res = await fetch("https://api.github.com/markdown", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json" },
    body: JSON.stringify({ text: readFileSync(new URL("README.md", ROOT), "utf8"), mode: "gfm" }),
  });
  if (!res.ok) throw new Error(`Markdown API ${res.status}: ${await res.text()}`);
  return res.text();
};

const refresh = async (): Promise<void> => {
  try {
    await build();
    html = await render();
    error = "";
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  for (const client of clients) client.write("data: reload\n\n");
};

let running: Promise<void> | undefined;
let pending = false;
const schedule = (): void => {
  if (running) {
    pending = true;
    return;
  }
  running = refresh().finally(() => {
    running = undefined;
    if (pending) {
      pending = false;
      schedule();
    }
  });
};

// light / dark を並べて見るため、<picture> を片方の画像だけの <img> に置き換える
const PICTURE =
  /<picture><source media="\(prefers-color-scheme: dark\)" srcset="([^"]+)">(<img [^>]*>)<\/picture>/g;
const themed = (theme: string): string =>
  html.replace(PICTURE, (_, dark: string, img: string) =>
    theme === "dark" ? img.replace(/src="[^"]*"/, `src="${dark}"`) : img,
  );

const frame = (theme: string): string => `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/github-markdown-css@5/github-markdown-${theme}.css">
<style>body{margin:0}.markdown-body{min-height:100vh;padding:24px 0}</style>
<article class="markdown-body">${themed(theme)}</article>`;

const page = (device: keyof typeof WIDTHS): string => `<!doctype html><meta charset="utf-8">
<title>README preview</title>
<style>body{margin:0;font:14px sans-serif;background:#888}nav{padding:8px 16px}
main{display:flex;flex-wrap:wrap;gap:16px;padding:0 16px}
iframe{border:0;width:${WIDTHS[device]}px;height:calc(100vh - 48px)}
pre{background:#fdd;color:#900;padding:12px;margin:0 16px 8px;white-space:pre-wrap}</style>
<nav><a href="/?device=desktop">desktop</a> | <a href="/?device=mobile">mobile</a></nav>
${error ? `<pre>${error.replaceAll("<", "&lt;")}</pre>` : ""}
<main><iframe src="/frame?theme=light"></iframe><iframe src="/frame?theme=dark"></iframe></main>
<script>new EventSource("/events").onmessage = () => location.reload();</script>`;

const ASSET = /^\/assets\/[\w.-]+\.svg$/;

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname === "/events") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }
  if (ASSET.test(url.pathname)) {
    const file = new URL(`.${url.pathname}`, ROOT);
    if (!existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": "image/svg+xml", "cache-control": "no-store" });
    res.end(readFileSync(file));
    return;
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  if (url.pathname === "/frame") {
    res.end(frame(url.searchParams.get("theme") === "dark" ? "dark" : "light"));
    return;
  }
  res.end(page(url.searchParams.get("device") === "mobile" ? "mobile" : "desktop"));
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));

watch(ROOT, { recursive: true }, (_, filename) => {
  if (filename && WATCHED.test(filename)) schedule();
});
schedule();
