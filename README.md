# Portofoliu personal

Site-portofoliu de o pagină/ Business card digital.
More to come! ^^ Versiune 1.1

## Ce conține

- Prezentare scurtă, cu link-uri către GitHub și email
- Secțiunea „Ce fac acum"
- Contact
- Variantă în română și în engleză, cu buton RO / EN

## Tehnologii

- HTML și CSS, în `src/*.html`; textele, în `content.js`
- JavaScript simplu (vanilla), fără biblioteci
- Un script Node fără dependențe (`build.js`) care pune textele direct în pagini
- `<canvas>` pentru panglica animată
- Font: Fraunces, găzduit chiar pe site (`fonts/`, licență OFL), preîncărcat ca textul să nu-și schimbe fontul după afișare

## Structura

```
content.js        # toate textele, link-urile și numele (aici editezi conținutul)
src/index.html    # șablonul paginii principale: structură, stiluri, scripturi
src/galerie.html  # șablonul galeriei
build.js          # generează paginile finale: node build.js
tools/webp.py     # convertește desenele în .webp (mult mai mici)
desene/           # desenele (PNG original + .webp)
fonts/            # fontul Fraunces (.woff2) + licența OFL

ro/, en/          # GENERATE de build.js - nu le edita de mână
index.html        # GENERAT: trimite vizitatorul la /ro/ sau /en/
galerie.html      # GENERAT: idem, pentru galerie
```

## Cum modific site-ul

1. Editez textele în `content.js` (sau aspectul în `src/*.html`).
2. Dacă am adăugat desene noi: `python3 tools/webp.py`
3. `node build.js`
4. `git add -A && git commit -m "..." && git push`

## Cum funcționează

- **Panglica:** textura patchwork (petice colorate, flori, frunze și pătrate cu cod) se desenează o singură dată pe un canvas ascuns. La fiecare cadru se redesenează doar forma panglicii, pentru partea vizibilă pe ecran, și textura e decupată după ea. Astfel mișcarea rămâne fluidă fără să redesenez sute de elemente.
- **Efecte la scroll:** textul și butoanele apar cu fade-in când ajung pe ecran, iar titlurile se scriu litera cu literă (typewriter), cu `IntersectionObserver`. Fiecare efect rulează o singură dată pe element.
- **Conținut și limbi:** textele, numele și link-urile sunt în `content.js` (`window.SITE`), separate de cod, în română și engleză. `build.js` le scrie direct în HTML, câte o pagină pe limbă: `/ro/` și `/en/`. Astfel textul apare imediat, fără placeholder. Butonul RO / EN e un link simplu între cele două versiuni. Pagina din rădăcină trimite vizitatorul la ultima limbă vizitată (`localStorage`) sau, prima dată, la limba browserului.
- **Imagini:** desenele sunt servite ca WebP (de ~10 ori mai mici decât PNG-urile), cu lățimea și înălțimea scrise în HTML, ca grila să nu sară cât se încarcă. Primele 4 se încarcă imediat, restul doar când ajung aproape de ecran.
- **Accesibilitate:** dacă sistemul are „reduce motion" activat, animațiile sunt oprite și panglica rămâne statică. Titlurile au `aria-label` cu textul complet.

## Publicare

Paginile pot fi indexate de motoarele de căutare. Au doar `noai, noimageai`, o cerere ca textele și desenele să nu fie folosite pentru antrenarea modelelor AI. Nu toate companiile o respectă. 

## Idei pentru mai târziu

- Secțiune de proiecte, cu link-uri către repo-uri
- Galerie de artă
