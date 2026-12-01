# Portofoliu personal

Site-portofoliu / business card digital, în română și engleză.
More to come! ^^ Versiune 1.1

## Ce conține

- **Prima pagină** (`/ro/`, `/en/`): prezentare scurtă, cu link-uri către GitHub și email; „Ce fac acum"; Portofoliu (carduri de proiect clickabile); Contact
- **Galerie** (`/ro/galerie.html`, `/en/galerie.html`): desene într-o grilă; la click se deschid mărite, cu navigare prin săgeți, tastele ← → sau swipe pe mobil
- Buton RO / EN pe fiecare pagină
- Favicon cu monograma „AP"

## Tehnologii

- HTML și CSS, în `src/*.html`; textele, în `content.js`
- JavaScript simplu (vanilla), fără biblioteci
- Un script Node fără dependențe (`build.js`) care pune textele direct în pagini
- `<canvas>` pentru panglica animată
- Font: Fraunces, găzduit chiar pe site (`fonts/`, licență OFL), preîncărcat ca textul să nu-și schimbe fontul după afișare

## Structura

```
content.js           # toate textele, link-urile, proiectele și lista de desene (aici editezi conținutul)
src/index.html       # șablonul primei pagini: structură, stiluri, scripturi
src/galerie.html     # șablonul galeriei
build.js             # generează site-ul publicabil în dist/: node build.js
wrangler.jsonc       # configurația Cloudflare: publică folderul dist/
tools/webp.py        # convertește desenele în .webp (mult mai mici)
tools/og.py          # generează og-ro.png / og-en.png (imaginea de la share)
desene/              # desenele (PNG original + .webp)
fonts/               # fontul Fraunces (.woff2) + licența OFL
favicon.ico, favicon.png, apple-touch-icon.png   # iconițele site-ului
og-ro.png, og-en.png # imaginea afișată când trimiți linkul (1200x630)

dist/                # GENERAT de build.js, nu e în git - exact ce se publică:
  ro/, en/           #   paginile pe limbi
  index.html         #   trimite vizitatorul la /ro/ sau /en/
  galerie.html       #   idem, pentru galerie (pentru link-uri vechi)
  404.html           #   pagina pentru adrese inexistente
  sitemap.xml, robots.txt  # lista paginilor pentru Google
  _headers           #   headere Cloudflare: securitate + cache pentru fonturi și imagini
  fonts/, desene/, iconițe, og-*.png  # copii (din desene/ doar .webp)
```

## Cum modific site-ul

1. Editez textele în `content.js` (sau aspectul în `src/*.html`).
   Proiectele din Portofoliu sunt în `projects`, separat pe limbi; păstrez aceeași ordine în `ro` și `en`.
2. Dacă am adăugat desene noi: le pun în `desene/`, le adaug în `gallery` din `content.js`, apoi rulez `python3 tools/webp.py` (are nevoie de Pillow).
3. Dacă am schimbat numele, salutul sau descrierea de sus (`name`, `hi`, `lead`): `python3 tools/og.py`
4. Opțional, ca să văd rezultatul local: `node build.js`, apoi `python3 -m http.server -d dist` și deschid `http://localhost:8000`.
5. `git add -A && git commit -m "..." && git push`. Cloudflare rulează singur `node build.js` și publică `dist/`.

## Cum funcționează

- **Conținut și limbi:** textele, numele și link-urile sunt în `content.js` (`window.SITE`), separate de cod. `build.js` le scrie direct în HTML, câte o pagină pe limbă, deci textul apare imediat, fără placeholder. Butonul RO / EN e un link între cele două versiuni. Pagina din rădăcină trimite vizitatorul la ultima limbă vizitată (`localStorage`) sau, prima dată, la limba browserului.
- **Panglica:** textura patchwork (petice colorate, flori, frunze și pătrate cu cod) se desenează o singură dată pe un canvas ascuns. La fiecare cadru se redesenează doar forma panglicii pentru partea vizibilă și textura e decupată după ea. Pe desktop, panglica urmează scroll-ul și se apropie ușor de mouse.
- **Panglica pe mobil:** stă pe loc la scroll, e mai lată și se mișcă mai lent. „Ce fac acum" și „Portofoliu" au fundal propriu, pe toată lățimea, și trec peste panglică: ea se vede doar în prima secțiune și la Contact, iar textul din mijloc folosește tot ecranul. Setările sunt în `src/index.html`, la `MOB={amp, width, speed}`.
- **Efecte la încărcare și scroll:** titlurile se scriu literă cu literă (typewriter), iar textul și butoanele apar cu fade-in, cu `IntersectionObserver`. Elementele animate pornesc ascunse din CSS, ca să nu apară o clipă înainte de animație.
- **Imagini:** desenele sunt servite ca WebP (de ~10 ori mai mici decât PNG-urile), cu lățimea și înălțimea scrise în HTML, ca grila să nu sară cât se încarcă. Primele 4 se încarcă imediat, restul doar când ajung aproape de ecran. În galeria mărită se preîncarcă desenele vecine.
- **Previzualizare la share și Google:** fiecare pagină are tag-uri Open Graph (titlu, descriere, imagine `og-ro.png` / `og-en.png`), adresă canonică și legături `hreflang` între limbi. Adresele complete pornesc de la `siteUrl` din `content.js`; dacă site-ul se mută pe alt domeniu, schimbi doar acolo și rulezi `tools/og.py` + `build.js`.
- **Accesibilitate (WCAG):** contrastul textului e de cel puțin 4,5:1 peste tot. Primul Tab arată linkul „Sari la conținut”, apoi butonul RO / EN. Cât e deschisă o imagine în galerie, focusul rămâne în ea (restul paginii devine `inert`), iar la Esc revine pe desenul de pe care ai pornit. Dacă sistemul are „reduce motion” activat, animațiile sunt oprite și panglica rămâne statică. Titlurile au `aria-label` cu textul complet, iar butoanele au etichete în limba paginii.
- **Google:** `build.js` generează `sitemap.xml` (cele 4 pagini, cu legăturile dintre limbi) și `robots.txt`, care arată unde e sitemap-ul.

## Publicare

Codul e pe GitHub; la fiecare push, Cloudflare (Workers Builds) rulează comanda de build `node build.js`, apoi publică folderul `dist/`, așa cum scrie în `wrangler.jsonc`. Paginile generate nu mai sunt în git. Adresele inexistente primesc `404.html`.

Paginile pot fi indexate de motoarele de căutare. Au doar `noai, noimageai`, o cerere ca textele și desenele să nu fie folosite pentru antrenarea modelelor AI.

## Idei pentru mai târziu

- Imagini pentru proiecte
- Dark mode
