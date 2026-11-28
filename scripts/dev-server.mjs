import { execFile } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

const IGNORED_PARTS = ["node_modules", "dist", ".git", "test-results", "playwright-report"];
const RELOAD_SNIPPET =
  "<script>if(!navigator.webdriver){new EventSource('/__dev_reload').onmessage=()=>location.reload();}</script>";

function applyArg(config, arg) {
  if (arg === "--open") config.open = true;
  if (arg === "--no-reload") config.reload = false;
  if (arg.startsWith("--port=")) config.port = Number(arg.slice(7)) || 3000;
  if (arg.startsWith("--host=")) config.host = arg.slice(7) || "127.0.0.1";
  if (arg.startsWith("--dir=")) config.dir = arg.slice(6) || ".";
}

function parseArgs(argv) {
  const config = { port: 3000, host: "127.0.0.1", dir: ".", open: false, reload: true };
  for (const arg of argv) {
    applyArg(config, arg);
  }
  return config;
}

function resolveStaticPath(rootDir, rawUrl) {
  const pathname = new URL(rawUrl, "http://localhost").pathname;
  const cleanPath = decodeURIComponent(pathname === "/" ? "/index.html" : pathname);
  const candidate = path.resolve(rootDir, `.${cleanPath}`);
  const isInsideRoot = candidate === rootDir || candidate.startsWith(`${rootDir}${path.sep}`);
  if (!isInsideRoot) return null;

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    const indexCandidate = path.join(candidate, "index.html");
    return fs.existsSync(indexCandidate) ? indexCandidate : null;
  }
  return candidate;
}

function sendStaticFile(res, filePath, enableReload) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
  const headers = {
    "Content-Type": contentType,
    "Cache-Control": "no-cache, no-store, must-revalidate",
    Pragma: "no-cache",
    Expires: "0",
  };
  const body = fs.readFileSync(filePath);
  if (ext === ".html" && enableReload) {
    const html = body.toString("utf8").replace("</body>", `${RELOAD_SNIPPET}\n</body>`);
    res.writeHead(200, headers);
    res.end(html);
    return;
  }
  res.writeHead(200, headers);
  res.end(body);
}

function attachLiveWatcher(rootDir, clients) {
  let timer = null;
  return fs.watch(rootDir, { recursive: true }, (_event, filename) => {
    if (filename && IGNORED_PARTS.some((part) => filename.includes(part))) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      for (const client of clients) client.write("data: reload\n\n");
    }, 80);
  });
}

function openBrowser(url) {
  if (process.platform === "darwin") execFile("open", [url]);
}

const args = parseArgs(process.argv.slice(2));
const rootDir = path.resolve(process.cwd(), args.dir);
const sseClients = new Set();

const server = http.createServer((req, res) => {
  const url = req.url ?? "/";
  if (args.reload && url === "/__dev_reload") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
    res.write("retry: 500\n\n");
    sseClients.add(res);
    req.on("close", () => sseClients.delete(res));
    return;
  }

  const filePath = resolveStaticPath(rootDir, url);
  if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Tidak Ditemukan");
    return;
  }
  sendStaticFile(res, filePath, args.reload);
});

const watcher = args.reload ? attachLiveWatcher(rootDir, sseClients) : null;

server.listen(args.port, args.host, () => {
  const url = `http://${args.host}:${args.port}`;
  console.log(`Server Vanilla JS aktif di ${url} (Zero-Cache, reload=${args.reload})`);
  if (args.open) openBrowser(url);
});

process.on("SIGINT", () => {
  watcher?.close();
  server.close(() => process.exit(0));
});
