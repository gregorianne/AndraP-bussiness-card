# Portofoliu personal

Site-portofoliu / business card digital, în română și engleză.
More to come! ^^ Versiune 1.1

## Ce conține

- **Prima pagină** (`/ro/`, `/en/`): prezentare scurtă, cu link-uri către GitHub și email; „Ce fac acum"; Portofoliu (carduri de proiect clickabile); Contact
- **Galerie** (`/ro/galerie`, `/en/gallery`): desene într-o grilă; la click se deschid mărite, cu navigare prin săgeți, tastele ← → sau swipe pe mobil
- Butoane RO / EN pe fiecare pagină și un buton ❚❚ / ▶ care oprește animațiile
- Favicon cu monograma „AP", `site.webmanifest` și `theme-color` galben (bara browserului pe telefon)

## Tehnologii

- HTML în `src/*.html`, CSS în `src/css/`, JavaScript în `src/js/` (fără stiluri sau scripturi inline, ca să meargă Content-Security-Policy); textele, în `content.js`
- JavaScript simplu (vanilla), fără biblioteci
- Un script Node fără dependențe (`build.js`) care pune textele direct în pagini
- `<canvas>` pentru panglica animată
- Font: Fraunces, găzduit chiar pe site (`fonts/`, licență OFL), cu `font-display: optional`: dacă nu e gata în primele ~100 ms, pagina rămâne cu Georgia, fără să sară textul. Se preîncarcă doar ce trebuie: latin + italic peste tot, latin-ext (ă, ș, ț) doar pe paginile în română

## Structura

```
content.js           # toate textele, link-urile, proiectele și lista de desene (aici editezi conținutul)
src/index.html       # șablonul primei pagini (HTML)
src/galerie.html     # șablonul galeriei (HTML)
src/css/             # stilurile: home.css, gallery.css, 404.css
src/js/              # scripturile: head.js (în <head>), home.js (panglica, efecte), gallery.js
build.js             # generează site-ul publicabil în dist/: node build.js
wrangler.jsonc       # configurația Cloudflare: Worker-ul + folderul dist/
worker/index.mjs     # Worker: „/” și „/galerie” -> /ro/ sau /en/ (cookie, apoi limba browserului); rapoarte CSP
tools/serve.js       # server local care imită Cloudflare: node tools/serve.js
tools/webp.py        # face din desene .webp (și .avif, dacă Pillow știe) la 400 px, 800 px și mărimea originală
tools/og.py          # generează og-ro.png / og-en.png (imaginea de la share)
desene/              # desenele (PNG original + .webp)
fonts/               # fontul Fraunces (.woff2) + licența OFL
favicon.ico, favicon.png, apple-touch-icon.png, icon-192.png   # iconițele site-ului
og-ro.png, og-en.png # imaginea afișată când trimiți linkul (1200x630)

dist/                # GENERAT de build.js, nu e în git - exact ce se publică:
  ro/, en/           #   paginile pe limbi: /ro/, /ro/galerie, /en/, /en/gallery
  _redirects         #   adrese greșite sau vechi -> adresa curată (ex. /en/galerie -> /en/gallery)
  404.html           #   pagina pentru adrese inexistente, în stilul site-ului, cu link-uri spre /ro/ și /en/
  site.webmanifest   #   nume, culoare și iconiță când site-ul e adăugat pe ecranul telefonului
  sitemap.xml, robots.txt  # lista paginilor pentru Google
  _headers           #   headere Cloudflare: securitate (HSTS, CSP...) + cache
  css/, js/          #   copii din src/css, src/js
  fonts/, desene/, iconițe, og-*.png  # copii (din desene/ doar .webp/.avif)
```

## Cum modific site-ul

1. Editez textele în `content.js` (sau aspectul în `src/*.html`).
   Proiectele din Portofoliu sunt în `projects`, separat pe limbi; păstrez aceeași ordine în `ro` și `en`.
2. Dacă am adăugat desene noi: le pun în `desene/`, le adaug în `gallery` din `content.js`, apoi rulez `python3 tools/webp.py` (are nevoie de Pillow; pentru AVIF, Pillow >= 11.2: `pip install -U pillow`).
3. Dacă am schimbat numele, salutul sau descrierea de sus (`name`, `hi`, `lead`): `python3 tools/og.py`
4. Opțional, ca să văd rezultatul local: `node build.js && node tools/serve.js`, apoi deschid `http://localhost:8788`. Serverul imită Cloudflare (Worker, adrese fără `.html`, `_headers`, 404), așa că local site-ul se poartă ca în producție.
5. `git add -A && git commit -m "..." && git push`. Cloudflare rulează singur `node build.js` și publică `dist/`.

## Cum funcționează

- **Conținut și limbi:** textele, numele și link-urile sunt în `content.js` (`window.SITE`), separate de cod. `build.js` le scrie direct în HTML, câte o pagină pe limbă, deci textul apare imediat, fără placeholder. Adresele sunt fără `.html`: `/ro/`, `/ro/galerie`, `/en/`, `/en/gallery`. Butonul RO / EN e un link între cele două versiuni și ține minte alegerea într-un cookie `lang`. Pentru `/` și `/galerie`, Worker-ul (`worker/index.mjs`) trimite vizitatorul la limba din cookie sau, prima dată, la limba browserului (`Accept-Language`), cu un redirect 302.
- **Panglica:** textura patchwork (petice colorate, flori, frunze și pătrate cu cod) se desenează o singură dată pe un canvas ascuns. La fiecare cadru se redesenează doar forma panglicii pentru partea vizibilă și textura e decupată după ea. Pe desktop, panglica urmează scroll-ul și se apropie ușor de mouse. Se desenează doar la cerere: cât intră pe ecran, la scroll, resize sau mișcarea mouse-ului, plus încă 1,2 s după; apoi bucla se oprește complet și nu mai consumă procesor. Rezoluția e limitată la 1,5× (ecranele retina nu mai desenează de 4 ori mai mulți pixeli).
- **Panglica pe mobil:** stă pe loc la scroll, e mai lată și se mișcă mai lent. „Ce fac acum" și „Portofoliu" au fundal propriu, pe toată lățimea, și trec peste panglică: ea se vede doar în prima secțiune și la Contact, iar textul din mijloc folosește tot ecranul. Setările sunt în `src/js/home.js`, la `MOB={amp, width, speed}`.
- **Efecte la încărcare și scroll:** titlurile se scriu literă cu literă (typewriter), iar textul și butoanele apar cu fade-in, cu `IntersectionObserver`. Elementele animate pornesc ascunse din CSS, ca să nu apară o clipă înainte de animație. În prima secțiune, numele e scris complet în ~400 ms, iar caseta și iconițele sunt vizibile de la primul cadru (se ridică doar puțin), ca pagina să pară gata imediat.
- **Imagini:** desenele sunt servite ca WebP (de ~10 ori mai mici decât PNG-urile), cu `srcset`/`sizes`: în grilă browserul ia varianta de 400 px sau 800 px potrivită ecranului, iar imaginea mărită folosește originalul. Dacă există și `.avif`, sunt oferite printr-un `<picture>`. Lățimea și înălțimea sunt scrise în HTML, ca grila să nu sară cât se încarcă. Primele 4 se încarcă imediat, restul doar când ajung aproape de ecran. În galeria mărită se preîncarcă desenele vecine.
- **Previzualizare la share și Google:** fiecare pagină are tag-uri Open Graph (titlu, descriere, imagine `og-ro.png` / `og-en.png`), adresă canonică și legături `hreflang` între limbi. Adresele complete pornesc de la `siteUrl` din `content.js`; dacă site-ul se mută pe alt domeniu, schimbi doar acolo și rulezi `tools/og.py` + `build.js`.
- **Accesibilitate (WCAG 2.2 AA):** contrastul textului e de cel puțin 4,5:1 peste tot. Structura e `header` (prima secțiune) → `main` → `footer`; primul Tab arată „Sari la conținut”. Butoanele RO / EN sunt un `<nav>` cu câte un link pe limbă: numele citit e „RO – Română”, cu `lang` corect și `aria-current="page"` pe limba curentă. Linkurile externe (GitHub) se deschid mereu într-o filă nouă și o anunță cititoarelor de ecran; săgețile sunt doar decor (`aria-hidden`), iar fiecare link „GitHub” spune și numele proiectului. Butonul ❚❚ / ▶ de lângă RO / EN oprește panglica și efectele (`aria-pressed`, ținut minte în `localStorage`; pornește oprit dacă sistemul cere „reduce motion”). În galerie, imaginea mărită e un `<dialog>` nativ deschis cu `showModal()`: focusul rămâne în el, Esc îl închide și focusul revine pe desen. Fiecare desen are un text alternativ „titlu: descriere” (`desc` în `content.js`).
- **Google:** `build.js` generează `sitemap.xml` (cele 4 pagini, cu legăturile dintre limbi) și `robots.txt`, care arată unde e sitemap-ul. Prima pagină are și date structurate JSON-LD (`Person`: nume, descriere, GitHub, domenii din `knowsAbout`).

## Securitate și cache

`build.js` scrie `dist/_headers`:
- pe toate paginile: HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (fără cameră, microfon, locație), `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`;
- **CSP** (`default-src 'self'`, `img-src 'self' data:`, `base-uri 'self'`, `frame-ancestors 'none'`...), deocamdată ca `Content-Security-Policy-Report-Only`: nu blochează nimic, doar trimite rapoarte la `/csp-report`, pe care Worker-ul le scrie în log (Cloudflare → Workers → andrapops → Logs). Când acolo nu mai apar rapoarte, se schimbă numele headerului în `Content-Security-Policy` (constanta `CSP` din `build.js`);
- cache: fonturile 1 an (`immutable`), desenele 30 de zile, `og-*.png` o zi; paginile HTML, CSS și JS se reverifică la fiecare vizită.

## Publicare

Codul e pe GitHub; la fiecare push, Cloudflare (Workers Builds) rulează comanda de build `node build.js`, apoi publică folderul `dist/` împreună cu Worker-ul, așa cum scrie în `wrangler.jsonc`. Worker-ul rulează doar pentru `/`, `/galerie` și `/csp-report`; restul paginilor sunt fișiere statice. Paginile generate nu mai sunt în git. Adresele inexistente primesc `404.html`.

Paginile pot fi indexate de motoarele de căutare. Au doar `noai, noimageai`, o cerere ca textele și desenele să nu fie folosite pentru antrenarea modelelor AI.

## Idei pentru mai târziu

- Imagini pentru proiecte
- Dark mode
