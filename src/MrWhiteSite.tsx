import React, { useEffect, useMemo, useRef, useState } from "react";

// Gyorsan szerkeszthető adatok
const COMPANY_NAME = "Sárvári Káldor E.V.";
const PHONE_DISPLAY = "+36 70 677 41 10";
const PHONE_LINK = "tel:+36706774110";
const INSTAGRAM_URL = "https://www.instagram.com/mr.white.renovalas/";
const FACEBOOK_URL = "https://facebook.com/yourprofile";
const GOOGLE_REVIEW_URL = "https://share.google/UPF4BrfnPs3ZwW76l";
const BEIGE = "#E1DED2";

/**
 * BASE_URL:
 * - Vite alatt az import.meta.env.BASE_URL értékét használjuk
 * - fallback: relatív "./" (GitHub Pages-en is működik)
 * - NINCS process, így nem kell @types/node
 */
const BASE_URL =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.BASE_URL) ||
  "./";

// A képek helye: public/Gallery  (figyelj a nagy G betűre!)
const GALLERY_DIR = "Gallery";
const GALLERY_ROOT = BASE_URL + GALLERY_DIR;

// Projektek: csak a mappanevet és a képek számát add meg
// A fájlneveknek 1.webp, 2.webp, 3.webp... formában kell lenniük
type ProjectSpec = { folder: string; count: number };
const PROJECTS: ProjectSpec[] = [
  { folder: "1. Kertesház", count: 7 },
  { folder: "2. Modern Lakás", count: 6 },
  { folder: "3. Modern Lakás", count: 7 },
  { folder: "4. Lépcsőház", count: 3 },
  { folder: "5. Otthon", count: 5 },
  { folder: "6. Parkettacsiszolás", count: 4 },
];

// Megjelenített szekciócím: vágd le az első két karaktert (pl. "1.")
function displayNameFromFolder(name: string) {
  const sliced = name.slice(2);
  return sliced.replace(/^[\s._-]*/, "");
}

// Kép elérési útvonal (Galéria)
function galleryPath(folder: string, file: string) {
  return `${GALLERY_ROOT}/${encodeURIComponent(folder)}/${file}`;
}

// 1.webp..N.webp lista generálása
function numberFiles(count: number) {
  return Array.from({ length: count }, (_, i) => `${i + 1}.webp`);
}

/* =========================
   SZOLGÁLTATÁS OLDALAK
   ========================= */

// Árlista alap (innen szűrünk a szolgáltatás-oldalakra)
const ALL_PRICES = [
  { title: "Szobafestés", desc: "Fal és mennyezet festés", price: "1 500 - 3 500 Ft/m²" },
  { title: "Könnyű és nehéz tapétázás", desc: "Vékony és mintás anyagok", price: "4 500 - 6 500 Ft/m²" },
  { title: "Gipszkarton válaszfal és mennyezet", desc: "Szerkezet, burkolás és gipszkarton dekor elemek", price: "6 000 - 18 000 Ft/m²" },
  { title: "Melegburkolás", desc: "Laminált vagy vinyl lerakás", price: "2 500 - 4 500 Ft/m²" },
  { title: "Parketta csiszolás", desc: "Felújítás, lakkozás, olajozás", price: "9 500 - 18 000 Ft/m²" },
];

type ServiceSlug = "szobafestes" | "melegburkolas" | "gipszkartonozas" | "parkettacsiszolas";

type ServiceSpec = {
  slug: ServiceSlug;
  title: string;
  description: string;
  images: { folder: string; count: number }; // public/Services/<slug>/
  priceRows: { title: string; desc: string; price: string }[];
};

// Szövegek a kérésed szerint (enyhe helyesírási javításokkal)
const SERVICE_SPECS: ServiceSpec[] = [
  {
    slug: "szobafestes",
    title: "Szobafestés, tapétázás",
    description:
      `Nagy gyakorlatunk van nemcsak festésben, illetve különböző típusú tapéták ragasztásában, vállalunk dekor panelek, stukkók, rozetták és egyéb díszítőelemek elhelyezését is.
`,
    images: { folder: "szobafestes", count: 8 },
    priceRows: ALL_PRICES.filter(r => ["Szobafestés", "Könnyű és nehéz tapétázás"].includes(r.title)),
  },
  {
    slug: "melegburkolas",
    title: "Melegburkolás",
    description:
      `Minőségi munkát végzünk különböző melegburkolatok lerakásakor, legyen az valódi fa svédpadló, laminált vagy vinyl padló. A szegélyezést az ügyfél igénye szerinti leghatékonyabb módszerrel végezzük el.`,
    images: { folder: "melegburkolas", count: 8 },
    priceRows: ALL_PRICES.filter(r => ["Melegburkolás"].includes(r.title)),
  },
  {
    slug: "gipszkartonozas",
    title: "Gipszkartonozás",
    description:
      `Válaszfalak és mennyezetek kiépítése az építési előírások figyelembevételével, megbízható minőségben és gondos kivitelben. Vállaljuk rejtett világításokhoz mennyezeti vagy oldalfali dekor elemek építését is.`,
    images: { folder: "gipszkartonozas", count: 8 },
    priceRows: ALL_PRICES.filter(r => ["Gipszkarton válaszfal és mennyezet"].includes(r.title)),
  },
  {
    slug: "parkettacsiszolas",
    title: "Parkettacsiszolás",
    description:
      `Professzionális gépekkel, igényesen magas minőségben, bármilyen fajtájú fa padlón végzünk csiszolást és felújítást. Tömör fa szegélyek precíz illesztése és rögzítése, valamint lépcsőszegélyek szabását is vállaljuk.`,
    images: { folder: "parkettacsiszolas", count: 8 },
    priceRows: ALL_PRICES.filter(r => ["Parketta csiszolás"].includes(r.title)),
  },
];

// Hash alapján szolgáltatás kikeresése
function parseServiceFromHash(hash: string) {
  const m = hash.match(/^#service\/([a-z0-9-]+)/i);
  if (!m) return null;
  const slug = m[1] as ServiceSlug;
  return SERVICE_SPECS.find(s => s.slug === slug) || null;
}

// Szolgáltatás képek elérése
function serviceImagePath(slug: string, idx: number) {
  return `${BASE_URL}Services/${encodeURIComponent(slug)}/${idx}.webp`;
}

/* =========================
   KÖZÖS LIGHTBOX KOMPONENS
   ========================= */

type LightboxItem = { src: string; alt?: string };

function Lightbox({
  items,
  index,
  onClose,
  setIndex,
}: {
  items: LightboxItem[];
  index: number;
  onClose: () => void;
  setIndex: (i: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;
  const safeIndex = (i: number) => ((i % items.length) + items.length) % items.length;
  const goPrev = () => setIndex(safeIndex(index - 1));
  const goNext = () => setIndex(safeIndex(index + 1));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  if (!items.length) return null;
  const current = items[safeIndex(index)];

  return (
    <dialog
      ref={dialogRef}
      className="mw-lightbox"
      aria-label="Képnézegető"
      onCancel={(event) => {
        event.preventDefault();
        closeHandler.current();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          if (items.length > 1) {
            if (event.key === "ArrowLeft") goPrev();
            else goNext();
          }
        }
      }}
    >
      <img src={current.src} alt={current.alt || "Kép"} className="mw-lightbox-image" draggable={false} />
      {items.length > 1 && (
        <>
          <button type="button" className="mw-lightbox-control mw-lightbox-prev" onClick={goPrev} aria-label="Előző kép">‹</button>
          <button type="button" className="mw-lightbox-control mw-lightbox-next" onClick={goNext} aria-label="Következő kép">›</button>
        </>
      )}
      <span className="mw-lightbox-count" aria-live="polite">{safeIndex(index) + 1} / {items.length}</span>
      <button ref={closeRef} type="button" className="mw-lightbox-control mw-lightbox-close" onClick={onClose} aria-label="Bezárás" title="Bezárás">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
    </dialog>
  );
}

/* =========================
   FŐ KOMPONENS
   ========================= */

export default function MrWhiteSite() {
  const [route, setRoute] = useState<string>(() => window.location.hash || "#home");

  useEffect(() => {
    const onHash = () => setRoute(window.location.hash || "#home");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
  :root{--mw-header-height:120px;--mw-heading:'Manrope',Arial,Helvetica,sans-serif;}
  body{font-family:Arial,Helvetica,sans-serif;}
  h1,h2,h3,.heading{font-family:var(--mw-heading);letter-spacing:-.025em;}
  .mw-hero-title{font-size:clamp(2rem,4.7vw,3.75rem);font-weight:650;line-height:1.13;letter-spacing:-.045em;text-wrap:balance;}
  .mw-header{background-color:#E1DED2;background-repeat:no-repeat;background-position:right center;background-size:auto 100%;}
  .mw-nav-row{height:var(--mw-header-height);display:flex;align-items:center;justify-content:space-between;gap:12px;}
  .mw-nav-logo{height:clamp(42px,14vw,70px);max-width:100%;width:auto;display:block;}
  .mw-nav{display:flex;align-items:center;justify-content:center;gap:clamp(10px,4vw,24px);font:650 clamp(12px,3.3vw,16px)/1.2 var(--mw-heading);letter-spacing:.045em;text-transform:uppercase;flex-shrink:0;color:#fff;}
  .mw-nav a{min-height:44px;display:inline-flex;align-items:center;white-space:nowrap;color:inherit;}
  .mw-nav a:hover,.mw-nav a[aria-current="page"]{text-decoration:underline;text-underline-offset:5px;}
  @media(max-width:359px){.mw-nav-row{gap:8px;padding-inline:12px;}.mw-nav-logo{height:40px;}.mw-nav{gap:10px;font-size:12px;}}
  .mw-home{min-height:calc(100vh - var(--mw-header-height));min-height:calc(100dvh - var(--mw-header-height));}
  .mw-home-inner{min-height:inherit;gap:1rem;}
  .no-scrollbar::-webkit-scrollbar{display:none;}
  .no-scrollbar{-ms-overflow-style:none;scrollbar-width:none;}
  :focus-visible{outline:2px solid #536e88;outline-offset:3px;}
  .mw-lightbox{position:fixed;inset:0;box-sizing:border-box;margin:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;padding:0;border:0;background:rgba(0,0,0,.92);color:white;overflow:hidden;}
  .mw-lightbox[open]{display:grid;place-items:center;}
  .mw-lightbox::backdrop{background:#000;}
  .mw-lightbox-image{display:block;width:auto;height:auto;max-width:calc(100% - 32px);max-height:calc(100% - 152px);object-fit:contain;user-select:none;border-radius:8px;}
  .mw-lightbox-control{position:absolute;z-index:2;display:grid;place-items:center;width:48px;height:48px;border:1px solid rgba(255,255,255,.35);border-radius:50%;background:#fff;color:#161616;cursor:pointer;font:32px/1 Arial,sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.3);touch-action:manipulation;}
  .mw-lightbox-control:hover{background:#e1ded2;}
  .mw-lightbox-close{top:calc(12px + env(safe-area-inset-top,0px));right:calc(12px + env(safe-area-inset-right,0px));}
  .mw-lightbox-prev{top:50%;left:calc(8px + env(safe-area-inset-left,0px));transform:translateY(-50%);}
  .mw-lightbox-next{top:50%;right:calc(8px + env(safe-area-inset-right,0px));transform:translateY(-50%);}
  .mw-lightbox-count{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);font-size:14px;color:#fff;pointer-events:none;}
  @media(min-width:768px){.mw-lightbox-image{max-width:calc(100% - 144px);}}
  @media(max-width:767px){.mw-lightbox-prev,.mw-lightbox-next{top:auto;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:none;}.mw-lightbox-prev{left:calc(16px + env(safe-area-inset-left,0px));}.mw-lightbox-next{right:calc(16px + env(safe-area-inset-right,0px));}.mw-lightbox-count{bottom:calc(26px + env(safe-area-inset-bottom,0px));}}
  @media(max-height:400px){.mw-lightbox-image{max-height:calc(100% - 104px);}}
  @media(max-width:639px){.mw-price-table th,.mw-price-table td{padding:10px 8px;font-size:13px;overflow-wrap:anywhere;}.mw-price-table .price-chunk{white-space:normal;}}
  
  /* Árszöveg kontroll – csak a 7. karakter után törhet */
  .price-chunk{ white-space: nowrap; }

  /* ServiceStrip: egy soros, reszponzív csempesor */
  .strip{ --gap:12px; --cols:2; display:flex; gap:var(--gap); overflow-x:auto; scroll-snap-type:x mandatory; }
  .strip > .tile{ flex:0 0 auto; width: calc((100% - (var(--gap) * (var(--cols) - 1))) / var(--cols)); scroll-snap-align:start; }
  @media (min-width: 640px){ .strip{ --cols:3; } }
  @media (min-width: 1024px){ .strip{ --cols:4; } }
`;
    document.head.appendChild(style);

    return () => {
      try { document.head.removeChild(style); } catch {}
    };
  }, []);

  useEffect(() => { document.title = "Mr. White - renoválás"; }, []);

  function NavBar() {
    const [bgImage, setBgImage] = useState(`${BASE_URL}nav-left.webp`);

    useEffect(() => {
      const mql = window.matchMedia("(min-width: 768px)");
      const update = () => {
        setBgImage(`${BASE_URL}${mql.matches ? "nav-left-big.webp" : "nav-left.webp"}`);
      };
      update();
      mql.addEventListener("change", update);
      return () => mql.removeEventListener("change", update);
    }, []);

    return (
      <header
        className="mw-header sticky top-0 z-50 border-b"
        style={{
          backgroundImage: `url("${bgImage}")`,
        }}
      >
        <div className="mw-nav-row mx-auto max-w-6xl px-4">
          <a href="#home" className="inline-flex items-center gap-2" aria-label="Mr White — Kezdőlap">
            <img
              src={BASE_URL + "aa.svg"}
              alt="Mr White logó"
              className="mw-nav-logo"
              loading="eager"
              decoding="async"
            />
          </a>
          <nav className="mw-nav" aria-label="Fő navigáció">
            <a href="#gallery" aria-current={route === "#gallery" ? "page" : undefined}>Galéria</a>
            <a href="#pricing" aria-current={route === "#pricing" ? "page" : undefined}>Árlista</a>
          </nav>
        </div>
      </header>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <NavBar />

      {route === "#home" && <HomeHero />}
      {route === "#gallery" && <GalleryPage />}
      {route === "#pricing" && <PricingPage />}

      {/* Új: szolgáltatás-oldalak */}
      {route.startsWith("#service/") && <ServicePage route={route} />}

      {route !== "#home" && (
        <footer className="border-t bg-zinc-50">
          <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-zinc-600 flex flex-col md:flex-row items-center justify-between gap-3">
            <div>© {new Date().getFullYear()} {COMPANY_NAME}</div>
            <div className="flex items-center gap-4">
              <a href="#home" className="hover:text-zinc-900">Vissza a főoldalra</a>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

/* =========================
   OLDALAK ÉS KOMPONENSEK
   ========================= */

// Kezdőlap

function HomeHero() {
  return (
    <section id="home" className="mw-home relative">
      <div className="mw-home-inner relative mx-auto max-w-6xl px-4 py-6 md:py-10 flex flex-col justify-between">
        <h1 className="mw-hero-title">
          Mr. White renoválás
        </h1>

        <p className="mt-3 max-w-2xl text-base md:text-xl text-zinc-700">
          Közel 30 éves tapasztalattal rendelkezünk, melyből több mint egy évtizednyi Németország és Skandinávia területéről származik. 
          Küldetésünk, hogy az ott tanult szemléletet hozzuk Magyarországra, Budapestre és környékére.
          Mottónk, hogy lakásából, házából otthon teremtünk.
        </p>

        <div className="mt-6">
          <div className="text-sm uppercase tracking-widest text-zinc-500 mb-3">Vállalunk:</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 w-full items-stretch">
            <MiniCard
              title="Szobafestés"
              desc="Fal és mennyezet festés"
              img="icons/szobafestes.webp"
              link="#service/szobafestes"
            />
            <MiniCard
              title="Melegburkolás"
              desc="Laminált vagy vinyl lerakás"
              img="icons/melegburkolas.webp"
              link="#service/melegburkolas"
            />
            <MiniCard
              title="Gipszkartonozás"
              desc="Szerkezet, burkolás és gipszkarton dekor elemek"
              img="icons/gipszkartonozas.webp"
              link="#service/gipszkartonozas"
            />
            <MiniCard
              title="Parkettacsiszolás"
              desc="Felújítás, lakkozás, olajozás"
              img="icons/parkettacsiszolas.webp"
              link="#service/parkettacsiszolas"
            />
          </div>
        </div>

        {/* Gombok / buborékok */}
        <div className="mt-2 pb-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 w-full text-xs sm:text-sm">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center h-10 md:h-11 px-3 rounded-xl border font-medium bg-white whitespace-nowrap"
            >
              Instagram
            </a>

            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center h-10 md:h-11 px-3 rounded-xl border font-medium bg-white whitespace-nowrap"
            >
              Facebook
            </a>

            <a
              href={GOOGLE_REVIEW_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center h-10 md:h-11 px-3 rounded-xl border font-medium bg-white whitespace-nowrap"
            >
              Google értékelés
            </a>

            <div className="inline-flex items-center h-10 md:h-11 px-3 rounded-xl border font-medium bg-white">
              <span className="whitespace-nowrap">festes.burkolat@gmail.com</span>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText("festes.burkolat@gmail.com")}
                className="ml-2 inline-flex items-center justify-center h-6 w-6 rounded border hover:bg-zinc-50"
                aria-label="E-mail másolása"
                title="E-mail másolása"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect
                    x="9"
                    y="9"
                    width="10"
                    height="12"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <rect
                    x="5"
                    y="3"
                    width="10"
                    height="12"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="2"
                    opacity="0.6"
                  />
                </svg>
              </button>
            </div>

            <span className="inline-flex items-center h-10 md:h-11 px-3 rounded-xl border font-medium bg-white whitespace-nowrap">
              {COMPANY_NAME}
            </span>

            <a
              href={PHONE_LINK}
              className="inline-flex items-center h-10 md:h-11 px-3 rounded-xl bg-zinc-900 text-white font-medium whitespace-nowrap"
            >
              Hívás: {PHONE_DISPLAY}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}


// Árlista
function PricingPage() {
  return (
    <main id="pricing" className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h2 className="text-3xl font-bold">Árlista</h2>
        <p className="mt-2 text-zinc-600">A munkák költsége több tényezőtől függ, ezért pontos árajánlatot csak előzetes helyszíni felmérés alapján tudunk nyújtani.</p>

        <div className="mt-8 overflow-hidden rounded-2xl border bg-white">
          <table className="mw-price-table w-full text-left">
            <thead className="bg-zinc-50 text-zinc-600 text-sm">
              <tr>
                <th className="p-4">Munka</th>
                <th className="p-4">Leírás</th>
                <th className="p-4">Irányár</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              <PriceRow title="Szobafestés" desc="Fal és mennyezet festés" price="1 500 - 3 500 Ft/m²" />
              <PriceRow title="Könnyű és nehéz tapétázás" desc="Vékony és mintás anyagok" price="4 500 - 6 500 Ft/m²" />
              <PriceRow title="Gipszkarton válaszfal és mennyezet" desc="Szerkezet, burkolás és gipszkarton dekor elemek" price="6 000 - 18 000 Ft/m²" />
              <PriceRow title="Melegburkolás" desc="Laminált vagy vinyl lerakás" price="2 500 - 4 500 Ft/m²" />
              <PriceRow title="Parketta csiszolás" desc="Felújítás, lakkozás, olajozás" price="9 500 - 18 000 Ft/m²" />
            </tbody>
          </table>
        </div>
      </div>

      <div className="sticky bottom-0 border-t" style={{ backgroundColor: BEIGE }}>
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 sm:flex-nowrap">
          <span className="text-sm text-zinc-600 text-center sm:text-left">Felmérésért és árajánlatért hívja ezt a számot.</span>
          <a href={PHONE_LINK} className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 text-white font-medium hover:opacity-90 whitespace-nowrap text-center">
            Hívás: {PHONE_DISPLAY}
          </a>
        </div>
      </div>
    </main>
  );
}

// Galéria csempe
function GalleryTile({ src, alt, onOpen }: { src: string; alt: string; onOpen: () => void; }) {
  return (
    <button
      type="button"
      onClick={() => onOpen()}
      className="relative aspect-[4/3] rounded-xl border bg-white overflow-hidden group focus:outline-none focus:ring-2 focus:ring-zinc-900"
      aria-label={alt}
    >
      <img src={src} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-200 group-hover:scale-[1.02]" />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5" />
    </button>
  );
}

// Galéria oldal
function GalleryPage() {
  const [lightbox, setLightbox] = useState<{ open: boolean; projIdx: number; imgIdx: number }>({ open: false, projIdx: -1, imgIdx: -1 });

  const openLightbox = (projIdx: number, imgIdx: number) => setLightbox({ open: true, projIdx, imgIdx });
  const closeLightbox = () => setLightbox({ open: false, projIdx: -1, imgIdx: -1 });

  const items: LightboxItem[] = useMemo(() => {
    if (!lightbox.open) return [];
    const proj = PROJECTS[lightbox.projIdx];
    const files = numberFiles(proj.count);
    return files.map((file, i) => ({
      src: galleryPath(proj.folder, file),
      alt: `${displayNameFromFolder(proj.folder)} - ${i + 1}`,
    }));
  }, [lightbox]);

  return (
    <main id="gallery" className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16 space-y-10">
        <div>
          <h2 className="text-3xl font-bold">Galéria</h2>
          <p className="mt-2 text-zinc-600">Válogatott munkáink projektcsoportokra bontva.</p>
        </div>

        {PROJECTS.map((proj, idx) => {
          const display = displayNameFromFolder(proj.folder);
          const files = numberFiles(proj.count);
          if (!files.length) return null;
          return (
            <section key={idx} aria-labelledby={`proj-${idx}`}>
              <h3 id={`proj-${idx}`} className="text-xl font-semibold mb-4">{display}</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {files.map((file, i) => {
                  const src = galleryPath(proj.folder, file);
                  return (
                    <GalleryTile
                      key={i}
                      src={src}
                      alt={`${display} - ${i + 1}`}
                      onOpen={() => openLightbox(idx, i)}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="sticky bottom-0 border-t" style={{ backgroundColor: BEIGE }}>
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 sm:flex-nowrap">
          <span className="text-sm text-zinc-600 text-center sm:text-left">Felmérésért és árajánlatért hívja ezt a számot.</span>
          <a href={PHONE_LINK} className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 text-white font-medium hover:opacity-90 whitespace-nowrap text-center">
            Hívás: {PHONE_DISPLAY}
          </a>
        </div>
      </div>

      {lightbox.open && (
        <Lightbox
          items={items}
          index={lightbox.imgIdx}
          onClose={closeLightbox}
          setIndex={(i) => setLightbox((s) => ({ ...s, imgIdx: i }))}
        />
      )}
    </main>
  );
}

function MiniCard({ title, desc, img, link }: { title: string; desc: string; img?: string; link?: string }) {
  const Inner = (
    <div className="rounded-xl border p-3 md:p-4 w-full h-full" lang="hu" style={{ backgroundColor: BEIGE }}>
      <div className="grid grid-rows-[auto_auto_auto_1fr] gap-1 h-full">
        {img && (
          <img
            src={BASE_URL + img}
            alt=""
            className="h-8 w-8 md:h-9 md:w-9 block"
            loading="lazy"
            decoding="async"
          />
        )}
        <div
          className="font-semibold leading-tight tracking-tight text-[clamp(12px,1.8vw,15px)] md:text-[clamp(14px,1.4vw,16px)] whitespace-normal break-words"
          style={{ hyphens: "auto" }}
        >
          {title}
        </div>
        <p className="text-black leading-snug text-[clamp(11px,1.6vw,14px)] md:text-[clamp(12px,1.2vw,14px)]">
          {desc}
        </p>
        <div />
      </div>
    </div>
  );

  return link ? (
    <a href={link} className="block h-full focus:outline-none focus:ring-2 focus:ring-zinc-900" aria-label={`${title} részletek`}>
      {Inner}
    </a>
  ) : (
    Inner
  );
}

/* Ártörés – csak a 7. karakter után */
function PriceRow({ title, desc, price }: { title: string; desc: string; price: string }) {
  const BREAK_AT = 7;
  const first = price.slice(0, BREAK_AT).replace(/ /g, "\u00A0");
  const rest  = price.slice(BREAK_AT).replace(/ /g, "\u00A0");
  return (
    <tr>
      <td className="p-4 font-medium">{title}</td>
      <td className="p-4 text-zinc-600">{desc}</td>
      <td className="p-4 whitespace-normal">
        <span className="price-chunk">{first}</span>
        <wbr />
        <span className="price-chunk">{rest}</span>
      </td>
    </tr>
  );
}

// Szolgáltatás oldal komponens
function ServicePage({ route }: { route: string }) {
  const service = useMemo(() => parseServiceFromHash(route), [route]);

  useEffect(() => { window.scrollTo(0, 0); }, [route]);

  const [idx, setIdx] = useState<number>(-1);
  const openAt = (i: number) => setIdx(i);
  const close = () => setIdx(-1);

  if (!service) {
    return (
      <main className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-2xl font-bold">Az oldal nem található</h2>
          <p className="mt-2 text-zinc-600">Lehet, hogy hibás linkre kattintottál.</p>
        </div>
      </main>
    );
  }

  const stripItems: LightboxItem[] = Array.from({ length: service.images.count }).map((_, i) => ({
    src: serviceImagePath(service.slug, i + 1),
    alt: `${service.title} ${i + 1}`,
  }));

  return (
    <section className="relative min-h-[calc(100vh-120px)] bg-white">
      {/* SZÉLESSÉG: ugyanaz, mint a főoldalon */}
      <div className="mx-auto max-w-6xl px-4 py-10 flex flex-col gap-10 overflow-hidden">
        <header>
          <h1 className="text-3xl md:text-4xl font-bold">{service.title}</h1>
          <p className="mt-3 max-w-2xl text-base md:text-lg text-zinc-700 leading-relaxed">
            {service.description}
          </p>
        </header>

        <div className="overflow-hidden rounded-2xl border bg-white">
          <table className="mw-price-table w-full text-left">
            <thead className="bg-zinc-50 text-zinc-600 text-sm">
              <tr>
                <th className="p-4">Munka</th>
                <th className="p-4">Leírás</th>
                <th className="p-4">Irányár</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {service.priceRows.map((r, i) => (
                <PriceRow key={i} title={r.title} desc={r.desc} price={r.price} />
              ))}
            </tbody>
          </table>
        </div>

        {/* Egy soros, reszponzív képsor nyilakkal – a SZÜLŐ teljes szélességén */}
        <ServiceStrip slug={service.slug} count={service.images.count} title={service.title} onOpen={openAt} />
      </div>

      <div className="sticky bottom-0 border-t" style={{ backgroundColor: BEIGE }}>
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 sm:flex-nowrap">
          <span className="text-sm text-zinc-600 text-center sm:text-left">Felmérésért és árajánlatért hívja ezt a számot.</span>
          <a href={PHONE_LINK} className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 text-white font-medium hover:opacity-90 whitespace-nowrap text-center">
            Hívás: {PHONE_DISPLAY}
          </a>
        </div>
      </div>

      {idx >= 0 && (
        <Lightbox items={stripItems} index={idx} onClose={close} setIndex={setIdx} />
      )}
    </section>
  );
}

function ServiceStrip({ slug, count, title, onOpen }: { slug: ServiceSlug; count: number; title: string; onOpen: (i:number)=>void }) {
  const id = `strip-${slug}`;
  return (
    <div className="relative w-full">
      <h3 className="text-xl font-semibold mb-3">Munkáink</h3>

      <div className="relative">
        <div className="strip no-scrollbar w-full" id={id} style={{ scrollBehavior: "smooth" }}>
          {Array.from({ length: count }).map((_, i) => (
            <button
              key={i}
              type="button"
              className="tile relative aspect-[4/3] rounded-xl border bg-white overflow-hidden"
              onClick={() => onOpen(i)}
              aria-label={`${title} ${i + 1} megnyitása`}
            >
              <img
                src={serviceImagePath(slug, i + 1)}
                alt={`${title} ${i + 1}`}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            </button>
          ))}
        </div>

        {/* nyilak megmaradnak – a konténer szélességével léptetünk */}
        <button
          type="button"
          aria-label="Előző képek"
          className="hidden md:flex items-center justify-center absolute left-0 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/90 border shadow"
          onClick={() => {
            const el = document.getElementById(id);
            if (!el) return;
            el.scrollBy({ left: -el.clientWidth, behavior: "smooth" });
          }}
          title="Előző"
        >
          ◀
        </button>

        <button
          type="button"
          aria-label="Következő képek"
          className="hidden md:flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/90 border shadow"
          onClick={() => {
            const el = document.getElementById(id);
            if (!el) return;
            el.scrollBy({ left: el.clientWidth, behavior: "smooth" });
          }}
          title="Következő"
        >
          ▶
        </button>
      </div>
    </div>
  );
}
