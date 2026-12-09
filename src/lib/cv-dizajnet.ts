// Dizajnet e CV-së (Genti, 30.11: "4-5 opsione… dhe nëse CV-ja e dërguar ka dizajn të mirë, e mbajmë atë dhe ndërrojmë
// vetëm tekstin"). Pesë dizajne profesionale + "Si CV-ja ime" (nga `stili` i analizës). Pavarur nga formati: formati
// (ks / europass / eu / us / uk / ats) vendos çka shfaqet (p.sh. datëlindja), dizajni si duket. ATS mbetet gjithmonë i
// thjeshtë. HTML për expo-print: A4, fonte që ekzistojnë në iOS dhe Android, pa imazhe dhe pa fonte nga rrjeti.
// I pastër, pa importe nga app-i (vetëm tipe): tests/cv-dizajnet.test.mjs.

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
  pervoja: { roli: string; vendi: string; periudha: string; pershkrimi: string }[];
  projektet: { titulli: string; pershkrimi: string; linku: string | null }[];
  aftesite: string[];
  gjuhet: { gjuha: string; niveli: string }[];
};

export type Dizajni = "klasik" | "modern" | "kompakt" | "kreativ" | "minimal" | "imi";

export const DIZAJNET: { id: Exclude<Dizajni, "imi">; emri: string; pershkrimi: string }[] = [
  { id: "klasik", emri: "Klasik", pershkrimi: "Një kolonë, tituj serif" },
  { id: "modern", emri: "Modern", pershkrimi: "Kolonë anësore me ngjyrë" },
  { id: "kompakt", emri: "Kompakt", pershkrimi: "I dendur, në një faqe" },
  { id: "kreativ", emri: "Kreativ", pershkrimi: "Koka me ngjyrë" },
  { id: "minimal", emri: "Minimal", pershkrimi: "Shumë hapësirë, pa vija" },
];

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
  if (stili && eMire) return { dizajni: "imi", shenimi: null, stili };
  if (stili && cilesia)
    return {
      dizajni: "modern",
      shenimi: "Dizajni i CV-së sate s'lexohej mirë (ngjyra, rendi ose kontrasti): e nisëm me Modern.",
      stili,
    };
  return { dizajni: "modern", shenimi: null, stili };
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

const PA_DATELINDJE: FormatiCVDizajn[] = ["us", "uk", "ats"];

export function kontaktet(cv: CvPerDizajn, formati: FormatiCVDizajn): string[] {
  return [cv.email, cv.telefoni, cv.qyteti, PA_DATELINDJE.includes(formati) ? null : cv.datelindja].filter(
    (v): v is string => !!v,
  );
}

/** Përmbajtja HTML e secilit seksion (e njëjtë për të gjitha dizajnet; ndryshon vetëm CSS-ja). Bosh → "". */
function permbajtja(cv: CvPerDizajn): Record<Seksioni, string> {
  const e = escapeHtml;
  return {
    profili: cv.profili.trim() ? `<p>${e(cv.profili)}</p>` : "",
    pervoja: cv.pervoja
      .map((p) => `<div class="z"><div class="zk"><b>${e(p.roli)}</b><span>${e(p.periudha)}</span></div><div class="zv">${e(p.vendi)}</div><p>${e(p.pershkrimi)}</p></div>`)
      .join(""),
    projektet: cv.projektet
      .map((p) => `<div class="z"><div class="zk"><b>${e(p.titulli)}</b></div><p>${e(p.pershkrimi)}${p.linku ? `<br/><span class="l">${e(p.linku)}</span>` : ""}</p></div>`)
      .join(""),
    arsimi: cv.arsimi
      .map((a) => `<div class="z"><div class="zk"><b>${e(a.programi)}</b><span>${e(a.periudha)}</span></div><div class="zv">${e(a.institucioni)}</div></div>`)
      .join(""),
    aftesite: cv.aftesite.length ? `<ul class="et">${cv.aftesite.map((a) => `<li>${e(a)}</li>`).join("")}</ul>` : "",
    gjuhet: cv.gjuhet.length ? `<ul class="et">${cv.gjuhet.map((g) => `<li>${e(g.gjuha)} · ${e(g.niveli)}</li>`).join("")}</ul>` : "",
  };
}

// ---------- CSS ----------

const SERIF = `Georgia, "Times New Roman", "Noto Serif", serif`;
const SANS = `"Helvetica Neue", Helvetica, Arial, Roboto, "Noto Sans", sans-serif`;

const BAZA = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { color: #1B1B1B; background: #fff; font-size: 10.5pt; line-height: 1.42; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1 { margin: 0; font-size: 22pt; line-height: 1.1; }
h2 { margin: 0 0 6pt; font-size: 10.5pt; letter-spacing: .06em; text-transform: uppercase; }
p { margin: 3pt 0 0; }
section { margin-top: 13pt; page-break-inside: avoid; }
.z { margin-bottom: 8pt; page-break-inside: avoid; }
.zk { display: flex; justify-content: space-between; gap: 8pt; }
.zk span { color: #666; white-space: nowrap; font-size: 9.5pt; }
.zv { color: #555; font-size: 9.5pt; }
.l { color: #555; font-size: 9pt; }
.et { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4pt 10pt; }
.titulli { margin-top: 3pt; font-size: 11.5pt; color: #444; }
.kontakt { margin-top: 6pt; font-size: 9.5pt; color: #444; }
`;

function css(dizajni: Exclude<Dizajni, "imi">, ngjyra: string): string {
  switch (dizajni) {
    case "klasik":
      return `body { font-family: ${SANS}; padding: 22mm 20mm; }
h1, h2 { font-family: ${SERIF}; } h1 { font-weight: 700; }
header { text-align: center; border-bottom: 1.5pt solid #1B1B1B; padding-bottom: 10pt; }
h2 { border-bottom: .75pt solid #BBB; padding-bottom: 3pt; letter-spacing: .08em; }`;
    case "modern":
      return `body { font-family: ${SANS}; padding: 0; }
.faqe { display: flex; min-height: 297mm; }
aside { width: 64mm; background: ${ngjyra}; color: #fff; padding: 20mm 8mm 16mm 10mm; }
aside h1 { font-size: 19pt; } aside .titulli, aside .kontakt { color: rgba(255,255,255,.85); }
aside h2 { color: #fff; border-bottom: .75pt solid rgba(255,255,255,.4); padding-bottom: 3pt; }
aside .et { display: block; } aside .et li { margin-bottom: 3pt; }
main { flex: 1; padding: 20mm 14mm 16mm 12mm; }
main h2 { color: ${ngjyra}; }`;
    case "kompakt":
      return `body { font-family: ${SANS}; padding: 12mm 13mm; font-size: 9.5pt; line-height: 1.32; }
h1 { font-size: 18pt; } .titulli { font-size: 10pt; } section { margin-top: 8pt; }
header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1pt solid #1B1B1B; padding-bottom: 6pt; }
header .kontakt { text-align: right; margin: 0; }
h2 { font-size: 9pt; margin-bottom: 3pt; } .z { margin-bottom: 5pt; }`;
    case "kreativ":
      return `body { font-family: ${SANS}; padding: 0 0 14mm; }
header { background: ${ngjyra}; color: #fff; padding: 18mm 18mm 12mm; }
header .titulli, header .kontakt { color: rgba(255,255,255,.88); }
.trupi { padding: 2mm 18mm 0; }
h2 { color: ${ngjyra}; display: flex; align-items: center; gap: 6pt; }
h2::before { content: ""; width: 14pt; height: 3pt; border-radius: 2pt; background: ${ngjyra}; display: inline-block; }
.et li { background: #F2F2F2; border-radius: 9pt; padding: 1.5pt 7pt; }`;
    case "minimal":
      return `body { font-family: ${SANS}; padding: 26mm 24mm; color: #222; }
h1 { font-weight: 300; font-size: 26pt; letter-spacing: -.01em; }
h2 { font-weight: 600; color: #888; letter-spacing: .14em; font-size: 8.5pt; }
section { margin-top: 18pt; } .zk span { color: #999; }`;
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
      ? `.kolonat { display: flex; gap: 10mm; } .kolonat .m { flex: 1.7; } .kolonat .a { flex: 1; } .a .et { display: block; } .a .et li { margin-bottom: 3pt; }`
      : "";
  return `body { font-family: ${fonti}; padding: 18mm 18mm; } h2 { color: ${s.ngjyra}; } ${koka} ${dyKolona}`;
}

// ---------- HTML ----------

function koka(cv: CvPerDizajn, formati: FormatiCVDizajn): string {
  const e = escapeHtml;
  return `<h1>${e(cv.emri)}</h1><div class="titulli">${e(cv.titulli)}</div><div class="kontakt">${kontaktet(cv, formati).map(e).join(" · ")}</div>`;
}

function seksionet(lista: readonly Seksioni[], p: Record<Seksioni, string>, t: Record<Seksioni, string>): string {
  return lista.filter((s) => p[s]).map((s) => `<section><h2>${t[s]}</h2>${p[s]}</section>`).join("");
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
function htmlATS(cv: CvPerDizajn, gjuha: GjuhaCVDizajn): string {
  const t = titujt(gjuha);
  const p = permbajtja(cv);
  return dokumenti(
    gjuha,
    `body { font-family: Arial, Helvetica, sans-serif; padding: 16mm; font-size: 10.5pt; } h2 { font-size: 11pt; } .zk { display: block; } .zk span::before { content: " · "; } .et { display: block; } .et li { display: inline; } .et li + li::before { content: ", "; }`,
    `<header>${koka(cv, "ats")}</header>${seksionet(RENDI.ats, p, t)}`,
  );
}

function dokumenti(gjuha: GjuhaCVDizajn, stili: string, trupi: string): string {
  return `<!DOCTYPE html><html lang="${gjuha}"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><style>${BAZA}${stili}</style></head><body>${trupi}</body></html>`;
}

/**
 * HTML-ja e PDF-së: `dizajni` vendos pamjen, `formati` çka shfaqet dhe radhën e seksioneve (ATS gjithmonë i thjeshtë).
 * "imi" pa `stili` bie te Modern. `ngjyra` e Modern/Kreativ: e stilit origjinal kur dihet, përndryshe blu e errët.
 */
export function krijoHtmlCV(
  cv: CvPerDizajn,
  formati: FormatiCVDizajn,
  gjuha: GjuhaCVDizajn,
  dizajni: Dizajni,
  stili: StiliICV | null = null,
): string {
  if (formati === "ats") return htmlATS(cv, gjuha);
  const t = titujt(gjuha);
  const p = permbajtja(cv);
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

  const d: Exclude<Dizajni, "imi"> = dizajni === "imi" ? "modern" : dizajni;
  const ngjyra = stili?.ngjyra ?? "#1F3A5F";
  if (d === "modern") {
    const anesore: Seksioni[] = ["aftesite", "gjuhet"];
    return dokumenti(
      gjuha,
      css(d, ngjyra),
      `<div class="faqe"><aside>${koka(cv, formati)}${seksionet(anesore, p, t)}</aside><main>${seksionet(rendi.filter((s) => !anesore.includes(s)), p, t)}</main></div>`,
    );
  }
  if (d === "kreativ") {
    return dokumenti(gjuha, css(d, ngjyra), `<header>${koka(cv, formati)}</header><div class="trupi">${seksionet(rendi, p, t)}</div>`);
  }
  if (d === "kompakt") {
    const e = escapeHtml;
    return dokumenti(
      gjuha,
      css(d, ngjyra),
      `<header><div><h1>${e(cv.emri)}</h1><div class="titulli">${e(cv.titulli)}</div></div><div class="kontakt">${kontaktet(cv, formati).map(e).join("<br/>")}</div></header>${seksionet(rendi, p, t)}`,
    );
  }
  return dokumenti(gjuha, css(d, ngjyra), `<header>${koka(cv, formati)}</header>${seksionet(rendi, p, t)}`);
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
