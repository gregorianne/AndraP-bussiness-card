/* ============================================================
   SERVER LOCAL care imită Cloudflare (Workers + static assets)

   Rulare (din folderul proiectului):
     node build.js && node tools/serve.js        ->  http://localhost:8788

   Opțiuni:  --port 8788   --dir dist   --no-worker

   Ce imită, ca site-ul să se poarte local ca în producție:
   - Worker-ul din wrangler.jsonc ("main"), pentru rutele din assets.run_worker_first
     (redirecționarea pe limbă de la "/" și "/galerie", raportele CSP)
   - adrese fără .html: /ro/galerie servește ro/galerie.html,
     /ro/galerie.html -> 307 /ro/galerie, /ro/index.html -> 307 /ro/
   - _redirects, _headers (doar pe fișierele statice, ca la Cloudflare)
   - 404.html pentru adrese inexistente, compresie br/gzip
   Fără dependențe: doar Node (18+).
   ============================================================ */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf("--" + name); return i >= 0 ? args[i + 1] : def; };
const PORT = Number(opt("port", process.env.PORT || 8788));
const DIR = path.resolve(ROOT, opt("dir", "dist"));
const USE_WORKER = !args.includes("--no-worker");

/* ---------- wrangler.jsonc ---------- */
let cfg = {};
try {
  const raw = fs.readFileSync(path.join(ROOT, "wrangler.jsonc"), "utf8")
    .replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, str) => str || "")
    .replace(/,(\s*[}\]])/g, "$1");
  cfg = JSON.parse(raw);
} catch (e) { /* fără configurație: doar fișiere statice */ }
const assetsCfg = cfg.assets || {};
const runFirst = Array.isArray(assetsCfg.run_worker_first) ? assetsCfg.run_worker_first : assetsCfg.run_worker_first ? ["/*"] : [];

const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".ico": "image/x-icon", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".woff2": "font/woff2",
};
const COMPRESSIBLE = /^(text\/|application\/(json|xml|manifest\+json)|image\/svg)/;

/* ---------- _headers și _redirects ---------- */
function readRules(file) {
  try { return fs.readFileSync(path.join(DIR, file), "utf8").split("\n"); } catch (e) { return []; }
}
const globRe = (p) => new RegExp("^" + p.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$");
const headerRules = [];
for (const line of readRules("_headers")) {
  if (!line.trim() || line.trim().startsWith("#")) continue;
  if (!/^\s/.test(line)) headerRules.push({ re: globRe(line.trim()), headers: [] });
  else if (headerRules.length) {
    const i = line.indexOf(":");
    headerRules[headerRules.length - 1].headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
  }
}
const redirectRules = readRules("_redirects").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
  .map((l) => { const [from, to, status] = l.split(/\s+/); return { re: globRe(from), to, status: Number(status) || 302 }; });

/* ---------- fișiere statice (ca env.ASSETS.fetch) ---------- */
const inDir = (p) => { const f = path.join(DIR, p); return f.startsWith(DIR) ? f : null; };
const isFile = (p) => { const f = inDir(p); return !!f && fs.existsSync(f) && fs.statSync(f).isFile(); };

function fileResponse(rel, status, req) {
  const file = inDir(rel);
  let body = fs.readFileSync(file);
  const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
  const headers = new Headers({ "Content-Type": type, "Cache-Control": "public, max-age=0, must-revalidate" });
  const etag = '"' + crypto.createHash("sha1").update(body).digest("hex").slice(0, 16) + '"';
  headers.set("ETag", etag);
  for (const r of headerRules) if (r.re.test(new URL(req.url).pathname)) for (const [k, v] of r.headers) headers.set(k, v);
  if (status === 200 && req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  const ae = req.headers.get("accept-encoding") || "";
  if (COMPRESSIBLE.test(type) && body.length > 512) {
    if (/\bbr\b/.test(ae)) { body = zlib.brotliCompressSync(body); headers.set("Content-Encoding", "br"); }
    else if (/\bgzip\b/.test(ae)) { body = zlib.gzipSync(body); headers.set("Content-Encoding", "gzip"); }
    headers.set("Vary", "Accept-Encoding");
  }
  return new Response(req.method === "HEAD" ? null : body, { status, headers });
}
const redirect = (to, status = 307) => new Response(null, { status, headers: { Location: to } });

async function assetsFetch(input) {
  const req = input instanceof Request ? input : new Request(input);
  const url = new URL(req.url);
  let p = decodeURIComponent(url.pathname);
  for (const r of redirectRules) if (r.re.test(p)) return redirect(r.to + url.search, r.status);
  if (p.endsWith("/")) { if (isFile(p + "index.html")) return fileResponse(p + "index.html", 200, req); }
  else if (p.endsWith("/index.html")) { if (isFile(p)) return redirect(p.slice(0, -10) + url.search); }
  else if (p.endsWith(".html")) { if (isFile(p)) return redirect(p.slice(0, -5) + url.search); }
  else if (isFile(p)) return fileResponse(p, 200, req);
  else if (isFile(p + ".html")) return fileResponse(p + ".html", 200, req);
  else if (isFile(p + "/index.html")) return redirect(p + "/" + url.search);
  if (assetsCfg.not_found_handling === "404-page") {
    for (let d = path.posix.dirname(p.endsWith("/") ? p + "x" : p); ; d = path.posix.dirname(d)) {
      const f = path.posix.join(d, "404.html");
      if (isFile(f)) return fileResponse(f, 404, req);
      if (d === "/") break;
    }
  }
  return new Response("Not found", { status: 404 });
}

/* ---------- Worker ---------- */
let worker = null;
async function loadWorker() {
  if (!USE_WORKER || !cfg.main) return;
  worker = (await import(pathToFileURL(path.join(ROOT, cfg.main)).href)).default;
}
const workerFirst = (p) => runFirst.some((pat) => globRe(pat).test(p));

http.createServer(async (nreq, nres) => {
  try {
    const url = `http://localhost:${PORT}${nreq.url}`;
    const chunks = [];
    for await (const c of nreq) chunks.push(c);
    const body = ["GET", "HEAD"].includes(nreq.method) ? undefined : Buffer.concat(chunks);
    const hdrs = Object.entries(nreq.headers).filter(([k]) => !/^(host|connection|keep-alive|transfer-encoding|upgrade)$/i.test(k));
    const req = new Request(url, { method: nreq.method, headers: hdrs, body });
    const env = { ASSETS: { fetch: assetsFetch } };
    const res = worker && workerFirst(new URL(url).pathname) ? await worker.fetch(req, env, {}) : await assetsFetch(req);
    const headers = {};
    res.headers.forEach((v, k) => { headers[k] = v; });
    nres.writeHead(res.status, headers);
    nres.end(res.body ? Buffer.from(await res.arrayBuffer()) : undefined);
    console.log(`${res.status} ${nreq.method} ${nreq.url}`);
  } catch (e) {
    console.error(e);
    nres.writeHead(500); nres.end("Eroare server: " + e.message);
  }
}).listen(PORT, async () => {
  await loadWorker();
  console.log(`Site: http://localhost:${PORT}  (folder ${path.relative(ROOT, DIR) || DIR}${worker ? ", cu Worker" : ""})`);
});
