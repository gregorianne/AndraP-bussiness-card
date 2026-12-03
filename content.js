/* ============================================================
   CONȚINUTUL SITE-ULUI

   Reguli:
   - Pune textele între ghilimele "…". Dacă vrei ghilimele în interiorul textului, folosește ' sau \" .
   - Fiecare rând de text se termină cu virgulă.
   - Poți adăuga sau șterge paragrafe și puncte din liste, oricâte vrei.
   - Păstrează ambele limbi (ro și en), cu aceleași câmpuri.

   La push, Cloudflare rulează singur  node build.js  (scrie paginile în dist/).
   Ca să vezi local:  node build.js && node tools/serve.js  ->  http://localhost:8788
   ============================================================ */

window.SITE = {

  /* ---- Date comune, la fel în ambele limbi ---- */
  siteUrl: "https://andrapops.andrapops.workers.dev",   // adresa site-ului, fără / la final (pentru previzualizarea la share și Google)
  name:   "Andra I. Pop",                         // apare în titlu, în tab-ul browserului și în footer
  github: "https://github.com/gregorianne",  // linkul butoanelor GitHub
  email:  "gregorianne@proton.me",                        // adresa pentru butoanele de email
  footer: "Andra A.P., FMI II",                   // textul din josul paginii
  // domenii pentru Google (date structurate JSON-LD de tip Person, pe prima pagină)
  knowsAbout: ["Java", "Object-oriented programming", "Databases", "JavaScript", "HTML", "CSS",
               "Illustration", "Character design", "Digital painting"],

  /* ---- Galerie (pagina /ro/galerie, /en/gallery) ----
     Pune pozele în folderul "desene/" și adaugă câte o linie aici.
     Rulează apoi  python3 tools/webp.py  ca să facă variante .webp mici;
     build.js le folosește automat în locul PNG-urilor.
     ro / en = titlul pozei (apare la mărire și în tooltip);
     desc = ce se vede în poză, pentru cititoarele de ecran (alt = "titlu: descriere"). */
  gallery: [
     { src: "desene/1.png", ro: "Mesagerul", en: "The Messenger",
       desc: { ro: "portret digital al unui băiețel cu bonetă de hârtie, care ține un ziar rulat și privește surprins",
               en: "digital portrait of a little boy in a paper cap, holding a rolled-up newspaper and looking surprised" } },
     { src: "desene/3.png", ro: "Studiu de culoare", en: "Saturated coloring study",
       desc: { ro: "un bulldog alb pictat în roz și violet saturat, pe fundal verde cu galben",
               en: "a white bulldog painted in saturated pinks and purples against a green and yellow background" } },
     { src: "desene/2.png", ro: "Studiu de chip masculin", en: "Male face study",
       desc: { ro: "schiță în creion a unui chip de bărbat, într-un caiet cu spirală",
               en: "pencil sketch of a man's face in a spiral sketchbook" } },
     { src: "desene/4.png", ro: "Studiu de profil feminin", en: "Female profile study",
       desc: { ro: "profilul unei femei cu părul roz și o bandă de culoare peste ochi, pe fundal verde-mentă",
               en: "profile of a woman with pink hair and a band of colour across her eyes, on a mint-green background" } },
     { src: "desene/5.png", ro: "Meet the artist", en: "Meet the artist",
       desc: { ro: "autoportret: o fată cu părul lung și castaniu, așezată, care desenează cu creionul",
               en: "self-portrait: a girl with long brown hair, sitting and drawing with a pencil" } },
     { src: "desene/6.png", ro: "Studiu de poziție dinamică, Inktober", en: "Dynamic pose study, Inktober",
       desc: { ro: "desen în tuș alb-negru al unei figuri care dansează",
               en: "black-and-white ink drawing of a dancing figure" } },
     { src: "desene/7.png", ro: "Van Gogh cu flori", en: "Van Gogh with sunflowers",
       desc: { ro: "Van Gogh în sacou albastru, cu un buchet de floarea-soarelui",
               en: "Van Gogh in a blue jacket, holding a bunch of sunflowers" } },
     { src: "desene/8.png", ro: "Schițe diverse", en: "Sketches",
       desc: { ro: "pagină de schițe în creion, cu chipuri și siluete și pete de galben",
               en: "sketchbook page of pencil faces and figures with touches of yellow" } },
     { src: "desene/9.png", ro: "Pahar de fructe", en: "Strawberry cup",
       desc: { ro: "un pahar cu căpșuni și frișcă, desenat în culori calde",
               en: "a glass of strawberries and whipped cream, drawn in warm colours" } },
     { src: "desene/10.png", ro: "Doodle în acuarelă", en: "Watercolor doodle",
       desc: { ro: "un burger cu chiflă în formă de pisică, salată și ou ochi",
               en: "a burger with a cat-shaped bun, lettuce and a fried egg" } }
  ],

  /* ---- Română ---- */
  ro: {
    title: "Andra I. Pop · Studentă la Informatică & ilustratoare",   // titlul paginii (tab, Google, share)
    hi:   "Salut, sunt",                    // textul mic de deasupra numelui
    lead: "Studentă la Informatică, UBB. Traducător full time din vis în cod :)",

    workTitle: "Portofoliu",
    galleryTitle: "Galerie",
    galleryText:  "Desene, grafică și character design.",
    galleryBack:  "← Înapoi",
    galleryClose: "Închide",
    galleryPrev:  "Desenul anterior",
    galleryNext:  "Desenul următor",
    galleryEmpty: "Desenele vin în curând.",
    galleryRights: "Toate drepturile rezervate.",
    projects: [
             {
        name: "Galerie de desene",
        text: "Desen, grafică și character design, adunate într-o pagină separată.",
        tags: ["Desen", "Character design", "Krita"],
        page: "gallery",                   // link către o pagină a site-ului (adresa corectă pe limbă o pune build.js)
        linkText: "Vezi galeria →"
      },
      {
        name: "Site-portofoliu",
        text: "Site cu prezentare și galerie, în română și engleză, cu panglică patchwork animată pe canvas și efecte la scroll. Publicat pe Cloudflare.",
        tags: ["HTML", "CSS", "JavaScript", "Canvas"],
        link: "https://github.com/gregorianne/AndraP-bussiness-card"
      },
             {
        name: "Toy Network",
        text: "Rețea de socializare în Java, construită cu principii OOP: clase, moștenire, interfețe, colecții și fișiere.",
        tags: ["Java", "OOP"],
        link: "https://github.com/gregorianne/ToyNetworkMAP"
      },
    ],

    nowTitle: "Ce fac acum",
    paragraphs: [
      "Sunt în anul II la Informatică, FMI UBB. Învăț Java, OOP și baze de date și îmi construiesc primele proiecte pe GitHub.",
      "Vin dintr-o viață de desen și character design și încerc să țin codul și arta la un loc :)"
    ],
    bullets: [
      "Lucrez la un desktop assistant",
      "Predau desen în tabere de copii (4+ ani) și fac voluntariat: video, evenimente, ghidaj turistic",
      "Caut un internship unde să învăț lucruri noi"
    ],

    contactTitle: "Codul și contactul",
    contactText:  "Proiectele mele sunt pe GitHub. Răspund și la email-uri.",
    emailButton:  "Scrie-mi",

    skipLink:    "Sari la conținut",
    langNav:     "Limba site-ului",          // eticheta (pentru cititoarele de ecran) a butoanelor RO / EN
    newTab:      "(se deschide într-o filă nouă)",
    animPause:   "Oprește animațiile"        // butonul ❚❚ / ▶ de lângă RO / EN
  },

  /* ---- English ---- */
  en: {
    title: "Andra I. Pop · Computer science student & illustrator",
    hi:   "Hi, I'm",
    lead: "Computer science student. Full time translator of dreams to code.",

    workTitle: "Portfolio",
    galleryTitle: "Gallery",
    galleryText:  "Drawings, graphic design and character design.",
    galleryBack:  "← Back",
    galleryClose: "Close",
    galleryPrev:  "Previous drawing",
    galleryNext:  "Next drawing",
    galleryEmpty: "Drawings coming soon.",
    galleryRights: "All rights reserved.",
    projects: [
      {
        name: "Drawing gallery",
        text: "Drawing, graphic design and character design, collected on a separate page.",
        tags: ["Drawing", "Character design", "Krita"],
        page: "gallery",
        linkText: "View the gallery →"
      },
      {
        name: "Portfolio website",
        text: "Portfolio and gallery site in Romanian and English, with an animated patchwork ribbon on canvas and scroll effects. Hosted on Cloudflare.",
        tags: ["HTML", "CSS", "JavaScript", "Canvas"],
        link: "https://github.com/gregorianne/AndraP-bussiness-card"
      },
      {
        name: "Toy Network",
        text: "Social network in Java, built with OOP principles: classes, inheritance, interfaces, collections and files.",
        tags: ["Java", "OOP"],
        link: "https://github.com/gregorianne/ToyNetworkMAP"
      }
    ],

    nowTitle: "What I'm up to",
    paragraphs: [
      "2nd year Computer Science student at UBB. I'm learning Java, OOP and databases, and building my first projects on GitHub.",
      "I come from a lifetime of drawing and character design, and I'm trying to keep code and art together :)"
    ],
    bullets: [
      "Working on a desktop assistant",
      "Teaching drawing at kids' camps (4+ years) and volunteering: video, events, tour guiding",
      "Looking for an internship where I can learn new things"
    ],

    contactTitle: "Code and contact",
    contactText:  "My projects are on GitHub. I also do check my email.",
    emailButton:  "Email me",

    skipLink:    "Skip to content",
    langNav:     "Site language",
    newTab:      "(opens in a new tab)",
    animPause:   "Pause animations"
  }
};
