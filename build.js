/* ============================================================
   BUILD: generează paginile finale din content.js + src/*.html

   Rulare (din folderul proiectului):   node build.js

   Rezultat: folderul dist/ = exact ce se publică pe Cloudflare
     dist/ro/index.html   dist/ro/galerie.html   ->  /ro/   /ro/galerie
     dist/en/index.html   dist/en/gallery.html   ->  /en/   /en/gallery
     dist/404.html, dist/sitemap.xml, dist/robots.txt, dist/_headers, dist/_redirects
     + copii: fonts/*.woff2, desene/*.webp, favicon-uri, og-*.png
   "/" și "/galerie" nu sunt fișiere: le tratează Worker-ul (worker/index.mjs),
   care trimite vizitatorul la limba lui.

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
const LANG_FULL = { ro: "Română", en: "English" };

/* paginile site-ului și adresa fiecăreia pe limbi (aceleași adrese ca în worker/index.mjs) */
const PAGES = [
  { id: "home", tpl: "index.html", slug: { ro: "", en: "" }, root: "/" },
  { id: "gallery", tpl: "galerie.html", slug: { ro: "galerie", en: "gallery" }, root: "/galerie" },
];
const PAGE = Object.fromEntries(PAGES.map((p) => [p.id, p]));
const pageUrl = (lang, id) => `/${lang}/${PAGE[id].slug[lang]}`;                 // "/ro/", "/en/gallery"
const outFile = (lang, p) => `${lang}/${p.slug[lang] || "index"}.html`;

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

/* srcset pentru o poză din galerie: variantele -400 / -800 făcute de tools/webp.py + originalul
   (cât de lată e o coloană din grilă: GALLERY_SIZES) */
const GALLERY_SIZES = "(max-width: 37.5rem) calc(100vw - 3rem), 22rem";
function srcset(src, ext, size) {
  const base = src.replace(/\.[a-z0-9]+$/i, "");
  const items = [400, 800].filter((w) => fs.existsSync(path.join(ROOT, `${base}-${w}.${ext}`)))
    .map((w) => ({ url: abs(`${base}-${w}.${ext}`), w }));
  if (size && fs.existsSync(path.join(ROOT, `${base}.${ext}`))) items.push({ url: abs(`${base}.${ext}`), w: size.w });
  if (items.length < 2) return {};
  const fallback = (items.find((x) => x.w >= 800) || items[items.length - 1]).url.slice(1);
  return { set: items.map((x) => `${x.url} ${x.w}w`).join(", "), fallback };
}

/* folosește varianta .webp dacă există lângă original */
function bestImage(src) {
  const webp = src.replace(/\.(png|jpe?g)$/i, ".webp");
  return webp !== src && fs.existsSync(path.join(ROOT, webp)) ? webp : src;
}

const isExternal = (u) => /^[a-z][a-z0-9+.-]*:/i.test(u);   // https:, mailto: ...
const abs = (u) => (isExternal(u) || u.startsWith("/") || u.startsWith("#") ? u : "/" + u);   // "desene/1.webp" -> "/desene/1.webp"

/* butoanele RO / EN: câte un link pe limbă, într-un <nav>. Numele accesibil începe cu textul vizibil
   ("RO – Română"), limba curentă are aria-current="page" */
function langSwitch(lang, page, T) {
  const links = LANGS.map((l) => `<a href="${pageUrl(l, page.id)}" hreflang="${l}" lang="${l}" data-lang="${l}"` +
    `${l === lang ? ' aria-current="page"' : ""}>${LANG_NAMES[l]}<span class="sr-only"> – ${LANG_FULL[l]}</span></a>`).join("");
  return `<nav class="lang" aria-label="${esc(T.langNav)}">${links}</nav>`;
}

/* link extern: se deschide mereu într-o filă nouă și o anunță cititoarelor de ecran */
const newTabAttrs = ' target="_blank" rel="noopener"';

/* <head>: descriere, adrese canonice / alternative pe limbi (pentru Google)
   și Open Graph (previzualizarea la share pe WhatsApp, LinkedIn, Facebook, Discord...) */
const OG_LOCALE = { ro: "ro_RO", en: "en_US" };
const SITE = String(S.siteUrl || "").replace(/\/+$/, "");
const pageTitle = (lang, page, name) => (page.id === "home" ? S[lang].title || name : `${S[lang].galleryTitle} · ${name}`);

function meta(lang, page, T, name) {
  const site = SITE;
  const title = pageTitle(lang, page, name);
  const desc = page.id === "home" ? T.lead : T.galleryText;
  const lines = [`<meta name="description" content="${esc(desc)}">`];
  if (!site) {
    console.warn("  atenție: lipsește siteUrl din content.js - fără Open Graph / adrese canonice");
    for (const l of LANGS) lines.push(`<link rel="alternate" hreflang="${l}" href="${pageUrl(l, page.id)}">`);
    return lines.join("\n");
  }
  const url = site + pageUrl(lang, page.id);
  const img = `${site}/og-${lang}.png`;
  lines.push(`<link rel="canonical" href="${esc(url)}">`);
  for (const l of LANGS) lines.push(`<link rel="alternate" hreflang="${l}" href="${esc(site + pageUrl(l, page.id))}">`);
  lines.push(`<link rel="alternate" hreflang="x-default" href="${esc(site + page.root)}">`);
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

/* fonturile preîncărcate: latin + italic peste tot; latin-ext (ă, ș, ț...) doar pe paginile în română */
function fontPreloads(lang) {
  const files = ["fraunces-latin", "fraunces-italic-latin", ...(lang === "ro" ? ["fraunces-latin-ext"] : [])];
  return files.map((f) => `<link rel="preload" href="/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join("\n");
}

/* date structurate pentru Google: cine e autoarea site-ului (schema.org/Person) */
function personJsonLd(lang, name) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    url: SITE ? SITE + pageUrl(lang, "home") : undefined,
    description: S[lang].lead,
    sameAs: [S.github].filter(Boolean),
    knowsAbout: S.knowsAbout || [],
  };
  const json = JSON.stringify(data, null, 2).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">\n${json}\n</script>`;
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
    homeUrl: pageUrl(lang, "home"),
    extLink: newTabAttrs,
    preloads: fontPreloads(lang),
    jsonld: page.id === "home" ? personJsonLd(lang, name) : "",
  };
  for (const [k, val] of Object.entries(T)) if (typeof val === "string") v[k] = esc(val);
  v.title = esc(pageTitle(lang, page, name));        // după texte: T.title e doar titlul primei pagini

  v.paragraphs = (T.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("\n        ");
  v.bullets = (T.bullets || []).map((b) => `<li>${esc(b)}</li>`).join("");   // culoarea bulinei: din CSS (nth-child)
  v.projects = (T.projects || []).map((p) => {
    let h = `<article class="box proj${p.link || p.page ? " has-link" : ""}"><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p>`;
    if (p.tags && p.tags.length) h += `<ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
    const href = p.page ? pageUrl(lang, p.page) : p.link;
    if (href) {
      const ext = /^https?:/.test(href);
      const text = String(p.linkText || "GitHub").replace(/\s*[→↗]\s*$/, "");    // săgeata e doar decor
      const sr = (ext || !p.linkText ? ` ${p.name}` : "") + (ext ? ` ${T.newTab}` : "");
      h += `<a class="proj-link" href="${esc(href)}"${ext ? newTabAttrs : ""}>${esc(text)}` +
        `${sr ? `<span class="sr-only">:${esc(sr)}</span>` : ""}<span aria-hidden="true"> →</span></a>`;
    }
    return h + "</article>";
  }).join("\n      ");

  v.gallery = (S.gallery || []).map((it, i) => {
    const src = bestImage(it.src);
    const size = imageSize(path.join(ROOT, src));
    if (!size) console.warn(`  atenție: nu găsesc imaginea ${src}`);
    const title = it[lang] || it.ro || it.en || "";
    const desc = it.desc && (it.desc[lang] || it.desc.ro || it.desc.en);
    const alt = desc ? `${title}: ${desc}` : title;
    const dim = size ? ` width="${size.w}" height="${size.h}"` : "";
    const load = i < 4 ? ' fetchpriority="' + (i === 0 ? "high" : "auto") + '"' : ' loading="lazy"';
    const webp = srcset(src, "webp", size), avif = srcset(src, "avif", size);
    const full = (ext) => src.replace(/\.[a-z0-9]+$/i, "." + ext);
    const fullAvif = fs.existsSync(path.join(ROOT, full("avif"))) ? ` data-full-avif="${esc(abs(full("avif")))}"` : "";
    const img = `<img src="${esc(abs(webp.fallback || src))}"${webp.set ? ` srcset="${esc(webp.set)}" sizes="${GALLERY_SIZES}"` : ""}` +
      ` alt="${esc(alt)}"${dim}${load} decoding="async">`;
    const pic = avif.set ? `<picture><source type="image/avif" srcset="${esc(avif.set)}" sizes="${GALLERY_SIZES}">${img}</picture>` : img;
    return `<button type="button" class="shot" data-title="${esc(title)}" data-wm="${esc(watermark)}" data-full="${esc(abs(src))}"${fullAvif}>` +
      pic + `</button>`;
  }).join("\n    ");

  const rights = T.galleryRights || "";
  v.galleryFooter = esc(watermark + (rights ? (/\.$/.test(watermark) ? " " : ". ") + rights : ""));
  return v;
}

/* ---------- pagini pe limbi ---------- */
for (const lang of LANGS) {
  fs.mkdirSync(path.join(OUT, lang), { recursive: true });
  for (const page of PAGES) {
    const tpl = fs.readFileSync(path.join(ROOT, "src", page.tpl), "utf8");
    const out = render(tpl, vars(lang, page), "src/" + page.tpl);
    fs.writeFileSync(path.join(OUT, outFile(lang, page)), out);
    console.log(`  ${outFile(lang, page)}  ->  ${pageUrl(lang, page.id)}`);
  }
}

/* ---------- _redirects: adrese vechi sau „în limba greșită" -> adresa curată ---------- */
{
  const lines = [];
  for (const page of PAGES) for (const lang of LANGS) for (const other of LANGS) {
    const wrong = page.slug[other];
    if (wrong && wrong !== page.slug[lang]) {          // ex. /en/galerie -> /en/gallery
      lines.push(`/${lang}/${wrong} ${pageUrl(lang, page.id)} 301`, `/${lang}/${wrong}.html ${pageUrl(lang, page.id)} 301`);
    }
  }
  fs.writeFileSync(path.join(OUT, "_redirects"), [...new Set(lines)].join("\n") + "\n");
  console.log("  _redirects");
}

/* ---------- sitemap.xml + robots.txt (pentru Google) ---------- */
{
  const site = String(S.siteUrl || "").replace(/\/+$/, "");
  if (site) {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [];
    for (const page of PAGES) {
      for (const lang of LANGS) {
        const alts = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${esc(site + pageUrl(l, page.id))}"/>`)
          .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(site + page.root)}"/>`).join("\n");
        urls.push(`  <url>\n    <loc>${esc(site + pageUrl(lang, page.id))}</loc>\n    <lastmod>${today}</lastmod>\n${alts}\n  </url>`);
      }
    }
    fs.writeFileSync(path.join(OUT, "sitemap.xml"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`);
    fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
    console.log("  sitemap.xml, robots.txt");
  }
}

/* ---------- fișiere statice copiate în dist/ ---------- */
function copy(from, to = from) {
  fs.mkdirSync(path.dirname(path.join(OUT, to)), { recursive: true });
  fs.copyFileSync(path.join(ROOT, from), path.join(OUT, to));
}
const listDir = (dir, re) => (fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)) : [])
  .filter((f) => re.test(f)).map((f) => dir + "/" + f);
const statics = [
  ...listDir("src/css", /\.css$/i).map((f) => [f, f.replace(/^src\//, "")]),
  ...listDir("src/js", /\.js$/i).map((f) => [f, f.replace(/^src\//, "")]),
  ...listDir("fonts", /\.woff2$/i),
  ...listDir("desene", /\.(webp|avif)$/i),
  ...["favicon.ico", "favicon.png", "apple-touch-icon.png", "icon-192.png"],
  ...LANGS.map((l) => `og-${l}.png`),
].map((f) => (Array.isArray(f) ? f : [f, f])).filter(([from]) => fs.existsSync(path.join(ROOT, from)));
statics.forEach(([from, to]) => copy(from, to));
console.log(`  ${statics.length} fișiere statice (css, js, fonturi, desene .webp/.avif, iconițe, og-*.png)`);
// galeria publică doar .webp: un desen fără .webp ar lipsi de pe site
for (const it of S.gallery || []) {
  const src = bestImage(it.src);
  if (!/\.webp$/i.test(src)) console.warn(`  atenție: ${src} nu are variantă .webp și nu e publicat - rulează python3 tools/webp.py`);
}

/* ---------- site.webmanifest: numele și iconița când site-ul e adăugat pe ecranul telefonului ---------- */
{
  const name = String(S.name || "").replace(/\s+/g, " ").trim();
  const manifest = {
    name: S.en.title || name,
    short_name: name,
    description: S.en.lead,
    start_url: "/",
    scope: "/",
    display: "browser",
    background_color: "#F6EFB9",
    theme_color: "#F6EFB9",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png", purpose: "any" },
    ],
  };
  fs.writeFileSync(path.join(OUT, "site.webmanifest"), JSON.stringify(manifest, null, 2) + "\n");
  console.log("  site.webmanifest");
}

/* ---------- _headers (Cloudflare): securitate + cache ----------
   CSP e încă „Report-Only": nu blochează nimic, doar raportează la /csp-report (Worker -> Logs).
   Când Logs nu mai arată încălcări, schimbă numele headerului în Content-Security-Policy. */
const CSP = [
  "default-src 'self'",
  "img-src 'self' data:",          // data: = cursorul-frunză din CSS
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "report-uri /csp-report",
].join("; ");
fs.writeFileSync(path.join(OUT, "_headers"), `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cross-Origin-Opener-Policy: same-origin
  X-Frame-Options: DENY
  Content-Security-Policy-Report-Only: ${CSP}

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/desene/*
  Cache-Control: public, max-age=2592000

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
<meta name="theme-color" content="#F6EFB9">
<title>404 – ${name}</title>
<link rel="stylesheet" href="/css/404.css">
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
