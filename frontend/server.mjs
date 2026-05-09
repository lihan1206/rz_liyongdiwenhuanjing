import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { extname, join, normalize } from "node:path";

const distDir = new URL("./dist/", import.meta.url);
const backendBase = "http://backend:8000";

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath);
  const candidate = normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, "");
  return candidate === "/" ? "/index.html" : candidate;
}

async function proxyRequest(req, res) {
  const target = new URL(req.url, backendBase);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value !== undefined) {
      headers.set(key, Array.isArray(value) ? value.join(",") : value);
    }
  }
  headers.delete("host");
  headers.delete("content-length");

  const init = {
    method: req.method,
    headers,
    redirect: "manual",
  };

  if (!["GET", "HEAD"].includes(req.method || "")) {
    init.body = await new Promise((resolve, reject) => {
      const chunks = [];
      req.on("data", (chunk) => chunks.push(chunk));
      req.on("end", () => resolve(Buffer.concat(chunks)));
      req.on("error", reject);
    });
  }

  const upstream = await fetch(target, init);
  res.writeHead(upstream.status, Object.fromEntries(upstream.headers.entries()));
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  const buffer = Buffer.from(await upstream.arrayBuffer());
  res.end(buffer);
}

async function serveStatic(req, res) {
  const requestUrl = new URL(req.url, "http://localhost");
  const pathName = safePath(requestUrl.pathname);
  const candidate = join(distDir.pathname, pathName);

  try {
    let filePath = candidate;
    let fileStat = await stat(filePath);
    if (fileStat.isDirectory()) {
      filePath = join(filePath, "index.html");
      fileStat = await stat(filePath);
    }

    const ext = extname(filePath);
    res.setHeader("Content-Type", contentTypes[ext] ?? "application/octet-stream");
    res.setHeader("Cache-Control", pathName.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
    res.writeHead(200);
    createReadStream(filePath).pipe(res);
    return;
  } catch {
    const indexHtml = await readFile(join(distDir.pathname, "index.html"));
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.writeHead(200);
    res.end(indexHtml);
  }
}

createServer(async (req, res) => {
  try {
    if ((req.url || "").startsWith("/api/")) {
      await proxyRequest(req, res);
      return;
    }
    await serveStatic(req, res);
  } catch (error) {
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "前端服务异常", detail: error instanceof Error ? error.message : "未知错误" }));
  }
}).listen(80, "0.0.0.0", () => {
  console.log("前端服务已启动，监听 http://0.0.0.0:80");
});
