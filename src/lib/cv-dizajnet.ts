// Dizajnet e CV-së. 30.11 (Genti): disa opsione + "Si CV-ja ime" (nga `stili` i analizës). 10.12 (testi i APK-së):
// kolona anësore me ngjyrën e CV-së dukej jashtë markës dhe e mbushur me 20 fjalë, versioni i thjeshtë si Word. Tani
// parazgjedhja është "Karriera" (drejtimi dir-d i bordit): një kolonë që ATS-ja e lexon, neutrale, një theks portokalli
// vetëm te titujt dhe vijat, pikat si listë e vërtetë, aftësitë në grupe, dendësia sipas sasisë së tekstit (A4 e
// mbushur pa dalë në faqen e dytë). "I thjeshtë · ATS" mbetet zgjedhja pa ngjyrë. Formati (ks / europass / eu / us /
// uk / ats) vendos çka shfaqet (p.sh. datëlindja) dhe rendin; dizajni si duket.
// HTML për expo-print: A4, fonte që ekzistojnë në iOS dhe Android, pa imazhe dhe pa fonte nga rrjeti.
// Pa importe nga app-i: tests/cv-dizajnet.test.mjs.
import {
  EMRAT_E_GRUPEVE,
  eshteListe,
  grupetPerShfaqje,
  lidhjetPerShfaqje,
  ndajPikat,
  pikatE,
  type GrupiAftesive,
  type LidhjetECV,
  type StatusiIProjektit,
} from "./cv-permbajtja.ts";

export type FormatiCVDizajn = "ks" | "europass" | "eu" | "us" | "uk" | "ats";
export type GjuhaCVDizajn = "sq" | "en";

/** E njëjta formë si CvStrukturuar te src/lib/cv.ts (kopjuar këtu që testet të mos varen nga Supabase). */
export type CvPerDizajn = {
  emri: string;
  titulli: string;
  qyteti: string;
  email: string;
  telefoni: string | null;
  datelindja: string | null;
  profili: string;
  arsimi: { programi: string; institucioni: string; periudha: string }[];
  pervoja: { roli: string; vendi: string; periudha: string; pershkrimi: string; pikat?: string[] }[];
  projektet: {
    titulli: string;
    pershkrimi: string;
    linku: string | null;
    pikat?: string[];
    stack?: string[];
    periudha?: string | null;
    statusi?: StatusiIProjektit | null;
  }[];
  aftesite: string[];
  gjuhet: { gjuha: string; niveli: string }[];
  // CV-ja e përmirësuar (cv-create "permireso", 10.12); CV-të e vjetra s'i kanë.
  aftesite_grupet?: GrupiAftesive[];
  lidhjet?: LidhjetECV;
};

export type Dizajni = "karriera" | "klasik" | "kompakt" | "thjeshte" | "imi";

/** Parazgjedhja (10.12): Karriera, edhe kur CV-ja origjinale kishte dizajnin e vet ("Si CV-ja ime" mbetet zgjedhje). */
export const DIZAJNI_PARAZGJEDHUR: Dizajni = "karriera";

export const DIZAJNET: { id: Exclude<Dizajni, "imi">; emri: string; pershkrimi: string }[] = [
  { id: "karriera", emri: "Karriera", pershkrimi: "Një kolonë, theks i qetë portokalli" },
  { id: "klasik", emri: "Klasik", pershkrimi: "Një kolonë, tituj serif" },
  { id: "kompakt", emri: "Kompakt", pershkrimi: "I dendur, në një faqe" },
  { id: "thjeshte", emri: "I thjeshtë · ATS", pershkrimi: "Pa ngjyrë, për sistemet automatike" },
];

/** Dizajnet që njihen sot; një zgjedhje e vjetër e ruajtur në telefon ("modern", "kreativ"…) bie te parazgjedhja. */
export function dizajniINjohur(v: unknown): Dizajni | null {
  return v === "imi" || DIZAJNET.some((d) => d.id === v) ? (v as Dizajni) : null;
}

export const SEKSIONET = ["profili", "pervoja", "projektet", "arsimi", "aftesite", "gjuhet"] as const;
export type Seksioni = (typeof SEKSIONET)[number];

/**
 * Stili i CV-së origjinale, siç e kthen `cv-review` (fusha `stili`). E lexojmë me tolerancë: çdo fushë e panjohur ose
 * e gabuar merr vlerën e parazgjedhur; pa asnjë fushë të vlefshme → null.
 */
export type StiliICV = {
  faqosja: "nje_kolone" | "dy_kolona";
  ngjyra: string; // #RRGGBB, ngjyra kryesore e titujve/kokës
  fonti: "serif" | "sans";
  rendi: Seksioni[];
  koka: "majtas" | "qender" | "e_mbushur";
};

const HEX = /^#[0-9a-f]{6}$/i;

export function lexoStilin(v: unknown): StiliICV | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const faqosja = o.faqosja === "dy_kolona" || o.layout === "two_column" || o.layout === "dy_kolona" ? "dy_kolona" : "nje_kolone";
  const ngjyraE = typeof o.ngjyra === "string" ? o.ngjyra : typeof o.color === "string" ? o.color : null;
  const fontiE = o.fonti ?? o.font;
  const fonti = typeof fontiE === "string" && /serif/i.test(fontiE) && !/sans/i.test(fontiE) ? "serif" : "sans";
  const rendiE = Array.isArray(o.rendi) ? o.rendi : Array.isArray(o.section_order) ? o.section_order : [];
  const rendi = rendiE.filter((s): s is Seksioni => typeof s === "string" && (SEKSIONET as readonly string[]).includes(s));
  const kokaE = o.koka ?? o.header;
  const koka = kokaE === "qender" || kokaE === "center" ? "qender" : kokaE === "e_mbushur" || kokaE === "filled" ? "e_mbushur" : "majtas";
  const kaFushe = ngjyraE !== null || fontiE !== undefined || rendiE.length > 0 || kokaE !== undefined || o.faqosja !== undefined || o.layout !== undefined;
  if (!kaFushe) return null;
  return {
    faqosja,
    ngjyra: ngjyraE && HEX.test(ngjyraE) ? ngjyraE : "#1F3A5F",
    fonti,
    // Seksionet që mungojnë te rendi shtohen në fund, në radhën tonë.
    rendi: [...new Set([...rendi, ...SEKSIONET])],
    koka,
  };
}

/** Dizajni i parazgjedhur dhe një fjali për përdoruesin (null kur s'ka çka të thuhet). */
export function zgjidhDizajnin(analiza: { stili?: unknown; cilesia_e_dizajnit?: unknown } | null | undefined): {
  dizajni: Dizajni;
  shenimi: string | null;
  stili: StiliICV | null;
} {
  const stili = lexoStilin(analiza?.stili);
  const cilesia = typeof analiza?.cilesia_e_dizajnit === "string" ? analiza.cilesia_e_dizajnit.toLowerCase() : null;
  const eMire = cilesia === "good" || cilesia === "mire" || cilesia === "e_mire";
  // 10.12: parazgjedhja është gjithmonë Karriera; "Si CV-ja ime" ofrohet kur dizajni origjinal ishte i mirë.
  if (stili && eMire) return { dizajni: DIZAJNI_PARAZGJEDHUR, shenimi: null, stili };
  if (stili && cilesia)
    return {
      dizajni: DIZAJNI_PARAZGJEDHUR,
      shenimi: "Dizajni i CV-së sate s'lexohej mirë (ngjyra, rendi ose kontrasti): e nisëm me Karrierën.",
      stili: null,
    };
  return { dizajni: DIZAJNI_PARAZGJEDHUR, shenimi: null, stili: null };
}

// ---------- Teksti ----------

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

export function titujt(gjuha: GjuhaCVDizajn): Record<Seksioni, string> {
  const en = gjuha === "en";
  return {
    profili: en ? "Profile" : "Profili",
    arsimi: en ? "Education" : "Arsimi",
    pervoja: en ? "Experience" : "Përvoja",
    projektet: en ? "Projects" : "Projektet",
    aftesite: en ? "Skills" : "Aftësitë",
    gjuhet: en ? "Languages" : "Gjuhët",
  };
}

const STATUSI: Record<GjuhaCVDizajn, Record<StatusiIProjektit, string>> = {
  sq: { aktiv: "në zhvillim", perfunduar: "përfunduar" },
  en: { aktiv: "in progress", perfunduar: "completed" },
};

const PA_DATELINDJE: FormatiCVDizajn[] = ["us", "uk", "ats"];

/** Kontaktet e kokës: email, telefoni, qyteti, datëlindja (sipas formatit), pastaj GitHub / LinkedIn / portfolio. */
export function kontaktet(cv: CvPerDizajn, formati: FormatiCVDizajn): string[] {
  return [
    ...[cv.email, cv.telefoni, cv.qyteti, PA_DATELINDJE.includes(formati) ? null : cv.datelindja].filter(
      (v): v is string => !!v && v.trim().length > 0,
    ),
    ...lidhjetPerShfaqje(cv.lidhjet),
  ];
}

/** Një kontakt si HTML: lidhjet (domen.tld/…) bëhen të prekshme në PDF, pa nënvizim. */
function kontaktiHtml(k: string): string {
  const e = escapeHtml(k);
  if (/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(k) && !k.includes("@")) return `<a href="https://${e}">${e}</a>`;
  return e;
}

/** Pikat si listë e vërtetë (<ul>); një tekst pa shenja mbetet paragraf. */
function pikatHtml(pershkrimi: string, pikat: string[] | undefined): string {
  const e = escapeHtml;
  const lista = pikatE({ pershkrimi, pikat });
  if (lista.length === 0) return "";
  if (!pikat?.length && !eshteListe(pershkrimi, ndajPikat(pershkrimi))) return `<p>${e(lista.join(" "))}</p>`;
  return `<ul class="pikat">${lista.map((p) => `<li>${e(p)}</li>`).join("")}</ul>`;
}

function projektiHtml(p: CvPerDizajn["projektet"][number], gjuha: GjuhaCVDizajn): string {
  const e = escapeHtml;
  const djathtas = [p.periudha ?? "", p.statusi ? STATUSI[gjuha][p.statusi] : ""].filter(Boolean).join(" · ");
  const nen = [p.stack?.length ? e(p.stack.join(", ")) : "", p.linku ? kontaktiHtml(p.linku.replace(/^https?:\/\//i, "").replace(/\/+$/, "")) : ""]
    .filter(Boolean)
    .join(" · ");
  const permbledhja = p.pikat?.length && p.pershkrimi.trim() ? `<p>${e(p.pershkrimi.trim())}</p>` : "";
  const trupi = p.pikat?.length ? permbledhja + pikatHtml("", p.pikat) : pikatHtml(p.pershkrimi, undefined);
  return `<div class="z"><div class="zk"><b>${e(p.titulli)}</b>${djathtas ? `<span>${e(djathtas)}</span>` : ""}</div>${
    nen ? `<div class="zv">${nen}</div>` : ""
  }${trupi}</div>`;
}

/** Aftësitë: në grupe me titull kur janë shumë, përndryshe një rresht. */
function aftesiteHtml(cv: CvPerDizajn, gjuha: GjuhaCVDizajn): string {
  const e = escapeHtml;
  const grupet = grupetPerShfaqje(cv);
  if (grupet.length === 0) return "";
  if (grupet.length === 1 && grupet[0].grupi === null) return `<p class="af">${grupet[0].aftesite.map(e).join(" · ")}</p>`;
  return `<div class="grupet">${grupet
    .map((g) => `<div class="gr"><b>${e(g.grupi ? EMRAT_E_GRUPEVE[gjuha][g.grupi] : "")}</b><span>${g.aftesite.map(e).join(" · ")}</span></div>`)
    .join("")}</div>`;
}

/** Përmbajtja HTML e secilit seksion (e njëjtë për të gjitha dizajnet; ndryshon vetëm CSS-ja). Bosh → "". */
function permbajtja(cv: CvPerDizajn, gjuha: GjuhaCVDizajn): Record<Seksioni, string> {
  const e = escapeHtml;
  return {
    profili: cv.profili.trim() ? `<p>${e(cv.profili.trim())}</p>` : "",
    pervoja: cv.pervoja
      .map(
        (p) =>
          `<div class="z"><div class="zk"><b>${e(p.roli)}</b><span>${e(p.periudha)}</span></div><div class="zv">${e(p.vendi)}</div>${pikatHtml(p.pershkrimi, p.pikat)}</div>`,
      )
      .join(""),
    projektet: cv.projektet.map((p) => projektiHtml(p, gjuha)).join(""),
    arsimi: cv.arsimi
      .map((a) => `<div class="z"><div class="zk"><b>${e(a.programi)}</b><span>${e(a.periudha)}</span></div><div class="zv">${e(a.institucioni)}</div></div>`)
      .join(""),
    aftesite: aftesiteHtml(cv, gjuha),
    gjuhet: cv.gjuhet.length ? `<p class="af">${cv.gjuhet.map((g) => `${e(g.gjuha)} · ${e(g.niveli)}`).join("&nbsp;&nbsp;|&nbsp;&nbsp;")}</p>` : "",
  };
}

// ---------- Dendësia ----------

export type Dendesia = "e_rralle" | "normale" | "e_dendur" | "e_ngjeshur";

/** Shkronjat dhe hapësirat e Karrierës sipas dendësisë (pt; mbushja e faqes në mm). Dizajnet e tjera s'ndryshojnë. */
export const DENDESIA: Record<
  Dendesia,
  { madhesia: number; rreshti: number; seksioni: number; z: number; siper: number; anash: number; poshte: number }
> = {
  e_rralle: { madhesia: 10.5, rreshti: 1.45, seksioni: 14, z: 9, siper: 17, anash: 18, poshte: 15 },
  normale: { madhesia: 10, rreshti: 1.38, seksioni: 11, z: 7, siper: 14, anash: 16, poshte: 12 },
  e_dendur: { madhesia: 9.4, rreshti: 1.3, seksioni: 8, z: 5, siper: 11, anash: 13, poshte: 10 },
  // Vetëm kur pa të CV-ja kalon pak në faqen e dytë (p.sh. vetëm Gjuhët).
  e_ngjeshur: { madhesia: 9, rreshti: 1.25, seksioni: 6.5, z: 4, siper: 9, anash: 12, poshte: 8 },
};

const PT_NE_MM = 72 / 25.4;
/** Gjerësia mesatare e një shkronje në Helvetica/Arial (pjesë e madhësisë), pak e madhe që vlerësimi të jetë i sigurt. */
const SHKRONJA = 0.5;

/** Lartësia e lirë e faqes A4 (pt) për një dendësi. */
export function lartesiaEFaqes(d: Dendesia): number {
  return (297 - DENDESIA[d].siper - DENDESIA[d].poshte) * PT_NE_MM;
}

/**
 * Sa pt zë afërsisht CV-ja në Karrierë me dendësinë `d`: e njëjta faqosje si CSS-ja (koka, tituj, pika, grupe),
 * me rreshta të llogaritur nga gjatësia e tekstit dhe gjerësia e kolonës.
 */
export function lartesiaEVleresuar(cv: CvPerDizajn, d: Dendesia, formati: FormatiCVDizajn = "ks"): number {
  const x = DENDESIA[d];
  const m = x.madhesia;
  const gjeresia = (210 - 2 * x.anash) * PT_NE_MM;
  const rr = (t: string, w = gjeresia, madh = m) => (t.trim() ? Math.ceil((t.trim().length * madh * SHKRONJA) / w) : 0);
  const L = m * x.rreshti;
  const Lv = m * 0.9 * x.rreshti; // rreshtat e zbehur (vendi, stack-u)
  const pikat = (lista: string[]) => (lista.length ? 3 + lista.reduce((s, t) => s + 1.5 + rr(t, gjeresia - 12) * L, 0) : 0);

  let h = m * 2.25 * 1.1; // emri
  if (cv.titulli.trim()) h += 4 + m * 1.12 * x.rreshti;
  h += 5 + Math.max(1, rr(kontaktet(cv, formati).join(" | "), gjeresia, m * 0.88)) * m * 0.88 * x.rreshti;
  h += x.seksioni * 0.7 + 1.4;

  const seksioni = (trupi: number) => (trupi > 0 ? x.seksioni + m * 0.84 * x.rreshti + x.z * 0.6 + trupi : 0);
  h += seksioni(cv.profili.trim() ? 3 + rr(cv.profili) * L : 0);
  h += seksioni(cv.arsimi.reduce((s) => s + L + Lv + x.z, 0));
  h += seksioni(cv.pervoja.reduce((s, p) => s + L + (p.vendi.trim() ? Lv : 0) + pikat(pikatE(p)) + x.z, 0));
  h += seksioni(
    cv.projektet.reduce((s, p) => {
      const nen = p.stack?.length || p.linku ? Lv : 0;
      const trupi = p.pikat?.length ? (p.pershkrimi.trim() ? 3 + rr(p.pershkrimi) * L : 0) + pikat(p.pikat) : 3 + rr(p.pershkrimi) * L;
      return s + L + nen + trupi + x.z;
    }, 0),
  );
  const grupet = grupetPerShfaqje(cv);
  const etiketa = 34 * PT_NE_MM + 8;
  h += seksioni(
    grupet.length === 1 && grupet[0].grupi === null
      ? rr(grupet[0].aftesite.join(" · ")) * L
      : grupet.reduce((s, g) => s + 2.5 + Math.max(1, rr(g.aftesite.join(" · "), gjeresia - etiketa)) * L, 0),
  );
  h += seksioni(cv.gjuhet.length ? rr(cv.gjuhet.map((g) => `${g.gjuha} · ${g.niveli}`).join("  |  ")) * L : 0);
  return h;
}

/**
 * Rezerva: në Chromium (si WebView-i i expo-print) vlerësimi del ~4% më i lartë se lartësia e vërtetë. Te nivelet e
 * lirshme mbajmë edhe 3% (po s'hyn, niveli tjetër është ende i lexueshëm); te i ngjeshuri, mjafton që të hyjë.
 */
const REZERVA = 0.97;

/**
 * Dendësia më e lirshme me të cilën CV-ja hyn në një faqe A4: me pak tekst shkronjat dhe hapësirat rriten (faqja
 * s'mbetet bosh), me më shumë ngushtohen deri në 9 pt. Kur s'hyn as ashtu, mbetet e dendur (më e lexueshme) dhe
 * kalon në faqen e dytë me seksione të plota (CSS: titulli s'mbetet vetëm në fund të faqes).
 */
export function dendesiaPerCV(cv: CvPerDizajn, formati: FormatiCVDizajn = "ks"): Dendesia {
  for (const d of ["e_rralle", "normale", "e_dendur", "e_ngjeshur"] as const) {
    if (lartesiaEVleresuar(cv, d, formati) <= lartesiaEFaqes(d) * (d === "e_ngjeshur" ? 1 : REZERVA)) return d;
  }
  return "e_dendur";
}

// ---------- CSS ----------

const SERIF = `Georgia, "Times New Roman", "Noto Serif", serif`;
const SANS = `"Helvetica Neue", Helvetica, Arial, Roboto, "Noto Sans", sans-serif`;

/** Ngjyrat e dir-d (src/lib/tema.ts, e çelët): teksti, i zbehuri, vija, theksi dhe theksi si tekst (AA mbi të bardhë). */
export const NGJYRAT_KARRIERA = {
  teksti: "#141414",
  zbehur: "#5C5953",
  vija: "#E4E2DE",
  theksi: "#F2611D",
  theksiTekst: "#B93F0A",
} as const;

const BAZA = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { color: #1B1B1B; background: #fff; font-size: 10.5pt; line-height: 1.42; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
a { color: inherit; text-decoration: none; }
h1 { margin: 0; font-size: 22pt; line-height: 1.1; }
h2 { margin: 0 0 6pt; font-size: 10.5pt; letter-spacing: .06em; text-transform: uppercase; }
p { margin: 3pt 0 0; }
section { margin-top: 13pt; }
.z { margin-bottom: 8pt; page-break-inside: avoid; }
h2 { break-after: avoid; page-break-after: avoid; }
.s-profili, .s-arsimi, .s-aftesite, .s-gjuhet { break-inside: avoid; page-break-inside: avoid; }
.z, .pikat li, .grupet .gr { break-inside: avoid; }
.zk { display: flex; justify-content: space-between; gap: 8pt; }
.zk span { color: #666; white-space: nowrap; font-size: 9.5pt; }
.zv { color: #555; font-size: 9.5pt; }
.pikat { margin: 3pt 0 0; padding-left: 13pt; }
.pikat li { margin: 1.5pt 0 0; padding-left: 1pt; }
.grupet .gr { display: flex; gap: 8pt; margin-top: 2.5pt; }
.grupet .gr b { flex: 0 0 34mm; font-weight: 600; }
.grupet .gr span { flex: 1; }
.titulli { margin-top: 3pt; font-size: 11.5pt; color: #444; }
.kontakt { margin-top: 6pt; font-size: 9.5pt; color: #444; }
`;

function cssKarriera(d: Dendesia): string {
  const k = NGJYRAT_KARRIERA;
  const x = DENDESIA[d];
  return `body { font-family: ${SANS}; color: ${k.teksti}; padding: ${x.siper}mm ${x.anash}mm ${x.poshte}mm; font-size: ${x.madhesia}pt; line-height: ${x.rreshti}; }
header { padding-bottom: ${x.seksioni * 0.7}pt; border-bottom: 1.4pt solid ${k.theksi}; }
h1 { font-size: ${x.madhesia * 2.25}pt; font-weight: 800; letter-spacing: -.015em; }
.titulli { color: ${k.teksti}; font-size: ${x.madhesia * 1.12}pt; font-weight: 600; margin-top: 4pt; }
.kontakt { color: ${k.zbehur}; font-size: ${x.madhesia * 0.88}pt; margin-top: 5pt; }
.kontakt .nd { color: ${k.vija}; padding: 0 4pt; }
section { margin-top: ${x.seksioni}pt; }
h2 { display: flex; align-items: center; gap: 7pt; color: ${k.theksiTekst}; font-size: ${x.madhesia * 0.84}pt; font-weight: 700; letter-spacing: .12em; margin-bottom: ${x.z * 0.6}pt; }
h2::after { content: ""; flex: 1; height: .6pt; background: ${k.vija}; }
.z { margin-bottom: ${x.z}pt; }
.zk b { font-weight: 700; }
.zk span, .zv { color: ${k.zbehur}; font-size: ${x.madhesia * 0.9}pt; }
.zk span { font-variant-numeric: tabular-nums; }
.pikat { padding-left: 12pt; }
.pikat li::marker { color: ${k.zbehur}; }
.grupet .gr b { color: ${k.zbehur}; font-size: ${x.madhesia * 0.9}pt; padding-top: .5pt; }
.af { margin-top: 0; }`;
}

function css(dizajni: Exclude<Dizajni, "imi" | "karriera" | "thjeshte">): string {
  switch (dizajni) {
    case "klasik":
      return `body { font-family: ${SANS}; padding: 22mm 20mm; }
h1, h2 { font-family: ${SERIF}; } h1 { font-weight: 700; }
header { text-align: center; border-bottom: 1.5pt solid #1B1B1B; padding-bottom: 10pt; }
h2 { border-bottom: .75pt solid #BBB; padding-bottom: 3pt; letter-spacing: .08em; }`;
    case "kompakt":
      return `body { font-family: ${SANS}; padding: 12mm 13mm; font-size: 9.5pt; line-height: 1.32; }
h1 { font-size: 18pt; } .titulli { font-size: 10pt; } section { margin-top: 8pt; }
header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1pt solid #1B1B1B; padding-bottom: 6pt; }
header .kontakt { text-align: right; margin: 0; }
h2 { font-size: 9pt; margin-bottom: 3pt; } .z { margin-bottom: 5pt; } .grupet .gr b { flex-basis: 30mm; }`;
  }
}

/** CSS-ja e "Si CV-ja ime": rikrijon faqosjen, ngjyrën, fontin dhe kokën e CV-së origjinale. */
function cssEImja(s: StiliICV): string {
  const fonti = s.fonti === "serif" ? SERIF : SANS;
  const koka =
    s.koka === "e_mbushur"
      ? `header { background: ${s.ngjyra}; color: #fff; padding: 16mm 18mm 10mm; margin: -18mm -18mm 0; } header .titulli, header .kontakt { color: rgba(255,255,255,.88); }`
      : s.koka === "qender"
        ? `header { text-align: center; border-bottom: 1.2pt solid ${s.ngjyra}; padding-bottom: 8pt; }`
        : `header { border-bottom: 1.2pt solid ${s.ngjyra}; padding-bottom: 8pt; }`;
  const dyKolona =
    s.faqosja === "dy_kolona"
      ? `.kolonat { display: flex; gap: 10mm; } .kolonat .m { flex: 1.7; } .kolonat .a { flex: 1; } .a .grupet .gr { display: block; } .a .grupet .gr b { display: block; }`
      : "";
  return `body { font-family: ${fonti}; padding: 18mm 18mm; } h2 { color: ${s.ngjyra}; } ${koka} ${dyKolona}`;
}

/** I thjeshtë · ATS: një kolonë, Arial, pa ngjyrë, pa tabela dhe pa grafika. */
const CSS_ATS = `body { font-family: Arial, Helvetica, sans-serif; padding: 16mm; font-size: 10.5pt; } h2 { font-size: 11pt; border-bottom: .75pt solid #000; padding-bottom: 2pt; } .zk { display: block; } .zk span::before { content: " · "; } .grupet .gr { display: block; } .grupet .gr b::after { content: ": "; } .grupet .gr b { font-weight: 700; }`;

// ---------- HTML ----------

function koka(cv: CvPerDizajn, formati: FormatiCVDizajn, ndaresi = " · "): string {
  const e = escapeHtml;
  return `<h1>${e(cv.emri)}</h1>${cv.titulli.trim() ? `<div class="titulli">${e(cv.titulli)}</div>` : ""}<div class="kontakt">${kontaktet(cv, formati)
    .map(kontaktiHtml)
    .join(ndaresi)}</div>`;
}

function seksionet(lista: readonly Seksioni[], p: Record<Seksioni, string>, t: Record<Seksioni, string>): string {
  return lista.filter((s) => p[s]).map((s) => `<section class="s-${s}"><h2>${t[s]}</h2>${p[s]}</section>`).join("");
}

const RENDI: Record<FormatiCVDizajn, Seksioni[]> = {
  ks: ["profili", "arsimi", "pervoja", "projektet", "aftesite", "gjuhet"],
  europass: ["profili", "pervoja", "arsimi", "gjuhet", "aftesite", "projektet"],
  eu: ["profili", "pervoja", "arsimi", "projektet", "aftesite", "gjuhet"],
  us: ["profili", "pervoja", "projektet", "arsimi", "aftesite", "gjuhet"],
  uk: ["profili", "pervoja", "arsimi", "projektet", "aftesite", "gjuhet"],
  ats: ["profili", "pervoja", "arsimi", "projektet", "aftesite", "gjuhet"],
};

/** ATS: gjithmonë i thjeshtë (një kolonë, pa ngjyra, pa tabela), sido që të jetë dizajni. */
function htmlATS(cv: CvPerDizajn, formati: FormatiCVDizajn, gjuha: GjuhaCVDizajn): string {
  const t = titujt(gjuha);
  const p = permbajtja(cv, gjuha);
  return dokumenti(gjuha, CSS_ATS, `<header>${koka(cv, formati)}</header>${seksionet(RENDI[formati], p, t)}`);
}

function dokumenti(gjuha: GjuhaCVDizajn, stili: string, trupi: string): string {
  return `<!DOCTYPE html><html lang="${gjuha}"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><style>${BAZA}${stili}</style></head><body>${trupi}</body></html>`;
}

/**
 * HTML-ja e PDF-së: `dizajni` vendos pamjen, `formati` çka shfaqet dhe radhën e seksioneve (ATS gjithmonë i thjeshtë).
 * "imi" pa `stili` bie te Karriera.
 */
export function krijoHtmlCV(
  cv: CvPerDizajn,
  formati: FormatiCVDizajn,
  gjuha: GjuhaCVDizajn,
  dizajni: Dizajni,
  stili: StiliICV | null = null,
): string {
  if (formati === "ats" || dizajni === "thjeshte") return htmlATS(cv, formati, gjuha);
  const t = titujt(gjuha);
  const p = permbajtja(cv, gjuha);
  const rendi = RENDI[formati];

  if (dizajni === "imi" && stili) {
    const rendiIm = stili.rendi;
    if (stili.faqosja === "dy_kolona") {
      const anesore: Seksioni[] = ["aftesite", "gjuhet"];
      const kryesore = rendiIm.filter((s) => !anesore.includes(s));
      return dokumenti(
        gjuha,
        cssEImja(stili),
        `<header>${koka(cv, formati)}</header><div class="kolonat"><div class="m">${seksionet(kryesore, p, t)}</div><div class="a">${seksionet(anesore, p, t)}</div></div>`,
      );
    }
    return dokumenti(gjuha, cssEImja(stili), `<header>${koka(cv, formati)}</header>${seksionet(rendiIm, p, t)}`);
  }

  if (dizajni === "klasik" || dizajni === "kompakt") {
    if (dizajni === "kompakt") {
      const e = escapeHtml;
      return dokumenti(
        gjuha,
        css(dizajni),
        `<header><div><h1>${e(cv.emri)}</h1><div class="titulli">${e(cv.titulli)}</div></div><div class="kontakt">${kontaktet(cv, formati).map(kontaktiHtml).join("<br/>")}</div></header>${seksionet(rendi, p, t)}`,
      );
    }
    return dokumenti(gjuha, css(dizajni), `<header>${koka(cv, formati)}</header>${seksionet(rendi, p, t)}`);
  }

  // Karriera (parazgjedhja, edhe për "imi" pa stil).
  return dokumenti(
    gjuha,
    cssKarriera(dendesiaPerCV(cv, formati)),
    `<header>${koka(cv, formati, '<span class="nd">|</span>')}</header>${seksionet(rendi, p, t)}`,
  );
}

/** Përmasat e A4-së për expo-print (pika, 72 dpi). */
export const A4 = { width: 595, height: 842 } as const;

/**
 * Emri i PDF-së që sheh marrësi kur ndahet: "CV - Emri Mbiemri.pdf" (pa shkronja që s'lejohen në emra skedarësh).
 * Pa emër: "CV.pdf".
 */
export function emriIPdfSeCV(emri: string): string {
  const baza = emri.replace(/[\/:*?"<>|#%{}^~[\]`]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  return baza ? `CV - ${baza}.pdf` : "CV.pdf";
}
