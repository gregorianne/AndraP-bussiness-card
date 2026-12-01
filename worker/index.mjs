/* ============================================================
   WORKER CLOUDFLARE: rulează doar pentru rutele din wrangler.jsonc
   (assets.run_worker_first); restul site-ului e servit direct din dist/.

   - "/" și "/galerie" (plus vechiul "/galerie.html"): trimite vizitatorul la
     /ro/... sau /en/... după cookie-ul "lang" (pus de butonul RO / EN),
     altfel după limba browserului (Accept-Language). 302 + Vary.
   - POST /csp-report: primește rapoartele Content-Security-Policy-Report-Only
     și le scrie în log (Cloudflare → Workers → andrapops → Logs).
   ============================================================ */

const LANGS = ["ro", "en"];
const DEFAULT_LANG = "en";
/* adresa fiecărei pagini în fiecare limbă (la fel ca PAGES din build.js) */
const LANDING = {
  "/": { ro: "/ro/", en: "/en/" },
  "/galerie": { ro: "/ro/galerie", en: "/en/gallery" },
  "/galerie.html": { ro: "/ro/galerie", en: "/en/gallery" },
  "/gallery": { ro: "/ro/galerie", en: "/en/gallery" },
};

function cookieLang(header) {
  const m = /(?:^|;\s*)lang=(ro|en)(?:;|$)/.exec(header || "");
  return m ? m[1] : null;
}

/* "ro-RO,ro;q=0.9,en-US;q=0.8" -> limba suportată cu cel mai mare q (la egalitate, prima) */
function acceptLang(header) {
  let best = null, bestQ = 0;
  for (const part of String(header || "").split(",")) {
    const [tag, ...params] = part.trim().toLowerCase().split(";");
    const base = tag.split("-")[0];
    if (!LANGS.includes(base)) continue;
    const qp = params.find((p) => p.trim().startsWith("q="));
    const q = qp ? parseFloat(qp.trim().slice(2)) : 1;
    if (q > bestQ) { best = base; bestQ = q; }
  }
  return best;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/csp-report") {
      if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
      const body = (await request.text()).slice(0, 8192);
      console.log("CSP report:", body);
      return new Response(null, { status: 204 });
    }

    const target = LANDING[url.pathname];
    if (target) {
      const lang = cookieLang(request.headers.get("Cookie")) || acceptLang(request.headers.get("Accept-Language")) || DEFAULT_LANG;
      return new Response(null, {
        status: 302,
        headers: {
          Location: target[lang] + url.search,
          Vary: "Accept-Language, Cookie",
          "Cache-Control": "private, no-cache",
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
