/* ============================================================
   BUILD: generează paginile finale din content.js + src/*.html

   Rulare (din folderul proiectului):   node build.js

   Rezultat: folderul dist/ = exact ce se publică pe Cloudflare
     dist/ro/index.html   dist/ro/galerie.html
     dist/en/index.html   dist/en/galerie.html
     dist/index.html, dist/galerie.html  -> redirecționează spre limba vizitatorului
     dist/404.html, dist/sitemap.xml, dist/robots.txt, dist/_headers
     + copii: fonts/*.woff2, desene/*.webp, favicon-uri, og-*.png

   dist/ e șters și refăcut la fiecare build și nu e în git
   (Cloudflare rulează singur "node build.js" la fiecare push).
   Textele se schimbă în content.js, aspectul în src/*.html.
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = __dirname;
const OUT = path.join(ROOT, "dist");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const LANGS = ["ro", "en"];
const LANG_NAMES = { ro: "RO", en: "EN" };

/* ---------- citește content.js (setează window.SITE) ---------- */
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "content.js"), "utf8"), sandbox, { filename: "content.js" });
const S = sandbox.window.SITE;
if (!S) throw new Error("content.js nu definește window.SITE");
for (const l of LANGS) if (!S[l]) throw new Error(`content.js: lipsește secțiunea "${l}"`);

/* ---------- utilitare ---------- */
const esc = (s) => String(s == null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function render(tpl, vars, file) {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in vars)) throw new Error(`${file}: câmpul {{${k}}} nu există`);
    return vars[k];
  });
}

/* dimensiunea unei imagini PNG / WebP / JPEG, ca pagina să-i rezerve locul înainte să se încarce */
function imageSize(file) {
  let b;
  try { b = fs.readFileSync(file); } catch (e) { return null; }
  if (b.toString("ascii", 1, 4) === "PNG") return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const chunk = b.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (chunk === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1], len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + len;
    }
  }
  return null;
}

/* folosește varianta .webp dacă există lângă original */
function bestImage(src) {
  const webp = src.replace(/\.(png|jpe?g)$/i, ".webp");
  return webp !== src && fs.existsSync(path.join(ROOT, webp)) ? webp : src;
}

const isExternal = (u) => /^[a-z][a-z0-9+.-]*:/i.test(u);   // https:, mailto: ...
const rel = (u) => (isExternal(u) || u.startsWith("/") || u.startsWith("#") ? u : "../" + u);
// link-urile din content.js către pagini ale site-ului (ex. "galerie.html") rămân în folderul limbii
const pageLink = (u) => (isExternal(u) || u.startsWith("/") || u.startsWith("#") || /\.html?(#|$)/.test(u) ? u : "../" + u);

const COLORS = ["var(--blue)", "var(--coral)", "var(--green)", "var(--violet)", "var(--sun)"];

function langSwitch(lang, page, T) {
  const other = LANGS.find((l) => l !== lang);
  const spans = LANGS.map((l) => `<span${l === lang ? ' class="on"' : ""}>${LANG_NAMES[l]}</span>`).join("");
  return `<a class="lang" href="../${other}/${page === "index.html" ? "" : page}" hreflang="${other}" ` +
    `aria-label="${esc(T.switchLabel)}" title="${esc(T.switchLabel)}">${spans}</a>`;
}

/* <head>: descriere, adrese canonice / alternative pe limbi (pentru Google)
   și Open Graph (previzualizarea la share pe WhatsApp, LinkedIn, Facebook, Discord...) */
const OG_LOCALE = { ro: "ro_RO", en: "en_US" };
function meta(lang, page, T, name) {
  const site = String(S.siteUrl || "").replace(/\/+$/, "");
  const file = page === "index.html" ? "" : page;
  const title = page === "index.html" ? name : `${T.galleryTitle} – ${name}`;
  const desc = page === "index.html" ? T.lead : T.galleryText;
  const lines = [`<meta name="description" content="${esc(desc)}">`];
  if (!site) {
    console.warn("  atenție: lipsește siteUrl din content.js - fără Open Graph / adrese canonice");
    const other = LANGS.find((l) => l !== lang);
    lines.push(`<link rel="alternate" hreflang="${other}" href="../${other}/${file}">`);
    return lines.join("\n");
  }
  const url = `${site}/${lang}/${file}`;
  const img = `${site}/og-${lang}.png`;
  lines.push(`<link rel="canonical" href="${esc(url)}">`);
  for (const l of LANGS) lines.push(`<link rel="alternate" hreflang="${l}" href="${esc(`${site}/${l}/${file}`)}">`);
  lines.push(`<link rel="alternate" hreflang="x-default" href="${esc(`${site}/${file}`)}">`);
  lines.push(
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(name)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}">`,
    ...LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}">`),
    `<meta property="og:image" content="${esc(img)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(`${name} – ${T.lead}`)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  );
  if (!fs.existsSync(path.join(ROOT, `og-${lang}.png`))) console.warn(`  atenție: lipsește og-${lang}.png - rulează python3 tools/og.py`);
  return lines.join("\n");
}

function vars(lang, page) {
  const T = S[lang];
  const name = String(S.name || "").replace(/\s+/g, " ").trim();
  const watermark = "© " + name;
  const v = {
    lang, otherLang: LANGS.find((l) => l !== lang),
    name: esc(name), github: esc(S.github), email: esc(S.email), footer: esc(S.footer),
    watermark: esc(watermark),
    langSwitch: langSwitch(lang, page, T),
    meta: meta(lang, page, T, name),
  };
  for (const [k, val] of Object.entries(T)) if (typeof val === "string") v[k] = esc(val);

  v.paragraphs = (T.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("\n        ");
  v.bullets = (T.bullets || []).map((b, i) => `<li style="--c:${COLORS[i % COLORS.length]}">${esc(b)}</li>`).join("");
  v.projects = (T.projects || []).map((p) => {
    let h = `<article class="box proj${p.link ? " has-link" : ""}"><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p>`;
    if (p.tags && p.tags.length) h += `<ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
    if (p.link) {
      const ext = /^https?:/.test(p.link);
      h += `<a class="proj-link" href="${esc(pageLink(p.link))}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(p.linkText || "GitHub →")}</a>`;
    }
    return h + "</article>";
  }).join("\n      ");

  v.gallery = (S.gallery || []).map((it, i) => {
    const src = bestImage(it.src);
    const size = imageSize(path.join(ROOT, src));
    if (!size) console.warn(`  atenție: nu găsesc imaginea ${src}`);
    const alt = it[lang] || it.ro || it.en || "";
    const dim = size ? ` width="${size.w}" height="${size.h}"` : "";
    const load = i < 4 ? ' fetchpriority="' + (i === 0 ? "high" : "auto") + '"' : ' loading="lazy"';
    return `<button type="button" class="shot" data-wm="${esc(watermark)}" style="animation-delay:${Math.min(i, 12) * 60}ms">` +
      `<img src="${esc(rel(src))}" alt="${esc(alt)}"${dim}${load} decoding="async"></button>`;
  }).join("\n    ");

  const rights = T.galleryRights || "";
  v.galleryFooter = esc(watermark + (rights ? (/\.$/.test(watermark) ? " " : ". ") + rights : ""));
  return v;
}

/* ---------- pagini pe limbi ---------- */
const PAGES = ["index.html", "galerie.html"];
for (const lang of LANGS) {
  fs.mkdirSync(path.join(OUT, lang), { recursive: true });
  for (const page of PAGES) {
    const tpl = fs.readFileSync(path.join(ROOT, "src", page), "utf8");
    const out = render(tpl, vars(lang, page), "src/" + page);
    fs.writeFileSync(path.join(OUT, lang, page), out);
    console.log(`  ${lang}/${page}`);
  }
}

/* ---------- pagini de redirecționare în rădăcină ---------- */
function redirect(page) {
  const target = page === "index.html" ? "" : page;
  const name = String(S.name || "").replace(/\s+/g, " ").trim();
  /* previzualizarea la share pentru adresa fără /ro/ sau /en/ (WhatsApp, LinkedIn etc. nu rulează scriptul de mai jos):
     tag-urile Open Graph ale versiunii în engleză, dar cu adresa paginii acesteia */
  const site = String(S.siteUrl || "").replace(/\/+$/, "");
  const og = site ? meta("en", page, S.en, name).split("\n")
    .filter((l) => /^<meta (property="og:|name="twitter:|name="description")/.test(l))
    .map((l) => l.startsWith('<meta property="og:url"') ? `<meta property="og:url" content="${esc(`${site}/${target}`)}">` : l)
    .join("\n") + "\n" : "";
  return `<!DOCTYPE html>
<html lang="ro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="favicon.png">
<title>${esc(name)}</title>
${og}
<style>html{background:#F6EFB9;color:#1D2C5B;font-family:Georgia,serif}body{display:grid;place-items:center;min-height:100vh;margin:0}a{margin:0 .6rem}</style>
<script>
/* limba: ultima aleasă (localStorage), altfel limba browserului */
(function(){var l="";try{l=localStorage.getItem("lang")||""}catch(e){}
if(l!=="ro"&&l!=="en")l=/^ro\\b/i.test(navigator.language||"")?"ro":"en";
location.replace(l+"/${target}"+location.hash)})();
</script>
<noscript><meta http-equiv="refresh" content="0; url=ro/${target}"></noscript>
</head>
<body><p><a href="ro/${target}" hreflang="ro">Română</a> · <a href="en/${target}" hreflang="en">English</a></p></body>
</html>
`;
}
for (const page of PAGES) {
  fs.writeFileSync(path.join(OUT, page), redirect(page));
  console.log(`  ${page} (redirecționare)`);
}
/* ---------- sitemap.xml + robots.txt (pentru Google) ---------- */
{
  const site = String(S.siteUrl || "").replace(/\/+$/, "");
  if (site) {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [];
    for (const page of PAGES) {
      const file = page === "index.html" ? "" : page;
      for (const lang of LANGS) {
        const alts = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${esc(`${site}/${l}/${file}`)}"/>`)
          .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(`${site}/${file}`)}"/>`).join("\n");
        urls.push(`  <url>\n    <loc>${esc(`${site}/${lang}/${file}`)}</loc>\n    <lastmod>${today}</lastmod>\n${alts}\n  </url>`);
      }
    }
    fs.writeFileSync(path.join(OUT, "sitemap.xml"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`);
    fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
    console.log("  sitemap.xml, robots.txt");
  }
}

/* ---------- fișiere statice copiate în dist/ ---------- */
function copy(rel) {
  fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true });
  fs.copyFileSync(path.join(ROOT, rel), path.join(OUT, rel));
}
const listDir = (dir, re) => (fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)) : [])
  .filter((f) => re.test(f)).map((f) => dir + "/" + f);
const statics = [
  ...listDir("fonts", /\.woff2$/i),
  ...listDir("desene", /\.webp$/i),
  ...["favicon.ico", "favicon.png", "apple-touch-icon.png"],
  ...LANGS.map((l) => `og-${l}.png`),
].filter((f) => fs.existsSync(path.join(ROOT, f)));
statics.forEach(copy);
console.log(`  ${statics.length} fișiere statice (fonturi, desene .webp, iconițe, og-*.png)`);
// galeria publică doar .webp: un desen fără .webp ar lipsi de pe site
for (const it of S.gallery || []) {
  const src = bestImage(it.src);
  if (!/\.webp$/i.test(src)) console.warn(`  atenție: ${src} nu are variantă .webp și nu e publicat - rulează python3 tools/webp.py`);
}

/* ---------- _headers (Cloudflare): securitate + cache ---------- */
fs.writeFileSync(path.join(OUT, "_headers"), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/desene/*
  Cache-Control: public, max-age=604800

/og-*
  Cache-Control: public, max-age=86400
`);
console.log("  _headers");

/* ---------- 404.html (Cloudflare îl arată pentru orice adresă inexistentă) ---------- */
{
  const name = esc(String(S.name || "").replace(/\s+/g, " ").trim());
  fs.writeFileSync(path.join(OUT, "404.html"), `<!DOCTYPE html>
<html lang="ro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/favicon.png">
<title>404 – ${name}</title>
<style>
@font-face{font-family:"Fraunces";font-style:normal;font-weight:300 600;font-display:swap;src:url(/fonts/fraunces-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F}
@font-face{font-family:"Fraunces";font-style:normal;font-weight:300 600;font-display:swap;src:url(/fonts/fraunces-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF}
html{background:#F6EFB9;color:#1D2C5B;font-family:"Fraunces",Georgia,serif}
body{display:grid;place-items:center;min-height:100vh;margin:0;padding:2rem;box-sizing:border-box;text-align:center}
h1{font-weight:600;font-size:clamp(4rem,14vw,8rem);line-height:1;margin:0 0 1rem;letter-spacing:-.03em}
p{font-size:1.2rem;margin:.3rem 0}
.links{display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;margin-top:2rem}
a{color:inherit;text-decoration:none;padding:.55rem 1.4rem .6rem;border:1.5px solid #1D2C5B;border-radius:2rem 2rem 2rem .4rem;transition:background .25s,color .25s}
a:hover{background:#1D2C5B;color:#F6EFB9}
:focus-visible{outline:3px solid #3A63B0;outline-offset:4px}
</style>
</head>
<body>
<main>
  <h1>404</h1>
  <p>Pagina nu există.</p>
  <p lang="en">This page doesn't exist.</p>
  <div class="links">
    <a href="/ro/" hreflang="ro">Acasă · RO</a>
    <a href="/en/" hreflang="en" lang="en">Home · EN</a>
  </div>
</main>
</body>
</html>
`);
  console.log("  404.html");
}
console.log("Gata: dist/");
