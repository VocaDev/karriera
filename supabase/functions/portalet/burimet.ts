// Tri portalet: si lexohet lista dhe, vetëm për punët që hyjnë në HARTA, faqja e shpalljes.
// Pa API të Deno-s (punon edhe me Node). Parsimi bazohet në klasat HTML të 14.11.2026:
// nëse një portal e ndryshon faqen, ky portal kthen 0 shpallje dhe raporti e tregon (s'prish të tjerët).
//
// Kontrolli ligjor (14.11.2026, hollësitë te README):
//   KosovaJob   robots.txt lejon gjithçka përveç /*?*drop=; s'ka faqe "Kushtet" (vetëm privatësia).
//   PortalPune  robots.txt lejon /jobs dhe jep sitemap; kushtet: të drejtat e autorit, pa përfitim
//               për palë të treta pa pëlqim me shkrim → ruajmë vetëm faktet + linkun; i kërkojmë pëlqimin.
//   OfertaPune  robots.txt: Crawl-delay 10; pjesë e KosovaJob (që nga 2019). I ktheu botit tonë 403 → s'përdoret.
//   DuaPune     kushtet (9.3, 9.4) ndalojnë scraper-ët dhe agregatorët → NUK përdoret.
// Kontrolli i 28.11.2026 (hollësitë dhe linqet: docs/burimet-e-puneve.md):
//   Telegrafi Jobs  robots.txt lejon /, jep sitemap me çdo shpallje; kushtet s'ndalojnë leximin automatik
//                   (vetëm të drejtat e autorit) → ruajmë vetëm faktet + linkun, si te të tjerët.
//   APRK            Agjencia e Punësimit (aprk.rks-gov.net): s'ka robots.txt (404); lista publike lexohet nga i njëjti
//                   JSON që e lexon vetë faqja (/JobSeeker/Vacancies), pa hyrje.
//   MerrJep         robots.txt ndalon "listing aggregation" → NUK përdoret.
import { roliIPunes, type Portali, type ShpalljaBruto } from "./harta.ts";
import { ats, bundesagentur, himalayas, jobicy, konkursi, osce, reliefweb, type TabelaATS } from "./burimet-te-reja.ts";
import type { Shfletuesi } from "./shfletuesi.ts";

/** Ajo që një burim i duhet nga shfletuesi (testet japin një të rremë me fixture, pa rrjet). */
export type Lexuesi = Pick<Shfletuesi, "merr" | "merrJSON">;

export type OpsionetEBurimit = {
  /** true = çdo fushë pune (roli "Tjetër" për të tjerat); false = vetëm SWE dhe Asistent/PR (HARTA). */
  teGjitha: boolean;
  /** Tabelat ATS aktive (tabela burimet_ats). */
  ats?: TabelaATS[];
  /** Kufiri i burimit nga tabela burimet (sa shpallje lexohen); null = parazgjedhja e burimit. */
  kufiri?: number | null;
  /** ReliefWeb: appname i miratuar (sekreti RELIEFWEB_APPNAME); pa të burimi anashkalohet. */
  reliefwebAppname?: string | null;
  /** Data e sotme në Kosovë (YYYY-MM-DD). */
  dita?: string;
  /** Faqja e shpalljes merret vetëm për shpalljet e reja (që s'janë ende në databazë). */
  eshteERe: (portali: Portali, idEJashtme: string) => boolean;
  /** Sa faqe shpalljesh lejohen për një portal në një ekzekutim (koha e Edge Function është e kufizuar). */
  maksDetaje: number;
  /** E njëjta punë (titulli + kompania) është tashmë aktive nga një portal tjetër: s'e hapim faqen. */
  eshteDublikate?: (titulli: string, kompania: string) => boolean;
  log: (m: string) => void;
};

export type RezultatiIBurimit = {
  portali: Portali;
  neListe: number; // sa shpallje pa te lista / sitemap
  kandidate: number; // sa i ngjanin SWE ose Asistent/PR nga titulli
  shpalljet: ShpalljaBruto[];
  /** Shpallje që janë tashmë në databazë: vetëm i rifreskojmë (pare_me, afati), pa i shkruar fushat e tjera. */
  teNjohura: { id: string; afati: string | null }[];
  /** Kandidatë që u njohën si dublikatë që nga lista (pa e hapur faqen). */
  dublikataNgaLista: string[];
  /** Çdo id ("<portali>-<id>") që u pa te lista në këtë lexim: ato që mungojnë 3 herë radhazi mbyllen. */
  teParaIds: string[];
  /** true = lista s'u lexua e tëra (kufiri i faqeve): "portalet_pas_leximit" s'thirret, që asgjë të mos mbyllet gabim. */
  listaEPjesshme?: boolean;
  /** Shpallje të reja që hynë vetëm me të dhënat e listës (u arrit kufiri i faqeve të detajeve). */
  paDetaje: number;
  gabime: string[];
};

export function rezultatBosh(portali: Portali): RezultatiIBurimit {
  return { portali, neListe: 0, kandidate: 0, shpalljet: [], teNjohura: [], dublikataNgaLista: [], teParaIds: [], paDetaje: 0, gabime: [] };
}

/** A ia vlen të hapet faqja e kësaj shpalljeje (HARTA, ose çdo vend pune kur teGjitha)? */
export const eKandidat = (op: OpsionetEBurimit, titulli: string, kategoria: string | null = null) =>
  roliIPunes(titulli, kategoria, op.teGjitha) !== null;

// ---------------------------------------------------------------- ndihmës

const ENTITETET: Record<string, string> = {
  amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ",
  euml: "ë", Euml: "Ë", ccedil: "ç", Ccedil: "Ç", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—",
};

export function dekodo(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, e) => ENTITETET[e] ?? m);
}

export function tekstNgaHtml(html: string): string {
  return dekodo(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

/** Si tekstNgaHtml, por e ruan strukturën (rreshta, pikat e listave), që AI-ja t'i dallojë detyrat nga kërkesat. */
export function tekstMeRreshta(html: string): string {
  return dekodo(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<\/(p|div|li|ul|ol|h[1-6]|tr)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t ]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Teksti i plotë i shpalljes nga faqja e saj (i përkohshëm: shkon te AI-ja dhe s'ruhet).
 * KosovaJob e ka te <pre id="defaultSettingsID">; PortalPune te JSON-LD "description". Pa fund = null.
 */
export function trupiNgaFaqja(portali: Portali, html: string): string | null {
  let teksti: string | null = null;
  if (portali === "kosovajob") {
    const m = html.match(/<pre[^>]*id="defaultSettingsID"[^>]*>([\s\S]*?)<\/pre>/i);
    teksti = m ? tekstMeRreshta(m[1]) : null;
  } else if (portali === "telegrafi") {
    const jp = jobPostingNgaNext(html);
    teksti = jp?.description ? tekstMeRreshta(jp.description) : null;
  } else if (portali === "portalpune") {
    for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const j = JSON.parse(m[1]) as { "@type"?: string; description?: string };
        if (j["@type"] === "JobPosting" && j.description) teksti = tekstMeRreshta(j.description);
      } catch {
        // JSON-LD i prishur: provojmë bllokun tjetër
      }
    }
  }
  return teksti && teksti.length >= 40 ? teksti : null;
}

function kap(html: string, regex: RegExp): string | null {
  const m = html.match(regex);
  return m ? tekstNgaHtml(m[1]) || null : null;
}

function metaPershkrimi(html: string): string | null {
  return kap(html, /<meta[^>]+property="og:description"[^>]+content="([^"]*)"/i);
}

/** Copat e listës: çdo kartë fillon me `<div class="jobListCnts` (jo `jobListCntsInner`, që është brenda kartës). */
function kartat(html: string): string[] {
  return html.split(/<div class="jobListCnts(?!Inner)/).slice(1).map((c) => c.slice(0, 4000));
}

function titullNgaSlug(slug: string): string {
  return slug.replace(/-\d+$/, "").replace(/-/g, " ");
}

async function meDetaje(
  shf: Lexuesi,
  op: OpsionetEBurimit,
  rez: RezultatiIBurimit,
  kandidatet: ShpalljaBruto[],
  ploteso: (s: ShpalljaBruto, html: string) => ShpalljaBruto | null,
): Promise<void> {
  let marre = 0;
  let pritin = 0;
  for (const s of kandidatet) {
    if (!op.eshteERe(s.portali, s.id_e_jashtme)) {
      rez.teNjohura.push({ id: `${s.portali}-${s.id_e_jashtme}`, afati: s.afati });
      continue;
    }
    if (s.kompania && op.eshteDublikate?.(s.titulli, s.kompania)) {
      rez.dublikataNgaLista.push(`${s.portali}-${s.id_e_jashtme}`);
      continue;
    }
    if (marre >= op.maksDetaje) {
      // Lista mjafton kur e jep kompaninë (KosovaJob): rreshti hyn sot pa tekstin e plotë; kërkesat i plotëson
      // më vonë "rifresko_kerkesat". Pa kompani (Telegrafi: vetëm linku) pret ekzekutimin tjetër.
      if (s.kompania) {
        rez.shpalljet.push(s);
        rez.paDetaje++;
      } else pritin++;
      continue;
    }
    marre++;
    try {
      const plote = ploteso(s, await shf.merr(s.linku));
      if (plote) rez.shpalljet.push(plote);
    } catch (e) {
      rez.gabime.push(`${s.portali} ${s.id_e_jashtme}: ${(e as Error).message}`);
    }
  }
  if (pritin) rez.gabime.push(`${rez.portali}: u arrit kufiri ${op.maksDetaje} faqe; ${pritin} shpallje presin ekzekutimin tjetër`);
}

// ---------------------------------------------------------------- KosovaJob

export async function kosovajob(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("kosovajob");
  const html = await shf.merr("https://kosovajob.com/");
  const kandidatet: ShpalljaBruto[] = [];
  const pare = new Set<string>();
  for (const k of kartat(html)) {
    const id = k.match(/jobID="(\d+)"/)?.[1];
    // Dy forma linku: /<kompania>/<titulli> dhe (kartat e promovuara) /jobs?id=N.
    const linku = k.match(/class="kj-jc__hit" href="(https:\/\/kosovajob\.com\/(?:[a-z0-9-]+\/[a-z0-9-]+|jobs\?id=\d+))"/)?.[1];
    const titulli = kap(k, /class="[^"]*kj-jc__title"[^>]*>([^<]+)</);
    if (!id || !linku || !titulli || pare.has(id)) continue;
    pare.add(id);
    rez.neListe++;
    rez.teParaIds.push(`kosovajob-${id}`);
    if (!eKandidat(op, titulli)) continue;
    kandidatet.push({
      portali: "kosovajob",
      id_e_jashtme: id,
      linku,
      titulli,
      kompania: kompaniaNgaKarta(k, linku),
      qyteti: kap(k, /jobListCity[\s\S]*?<span>([^<]*)<\/span>/),
      afati: k.match(/kj-jc__title"[^>]*date="(\d{4}-\d{2}-\d{2})/)?.[1] ?? k.match(/date="(\d{4}-\d{2}-\d{2})/)?.[1] ?? null,
      kategoria: null,
      orari: null,
      teksti: null,
      trupi: null,
    });
  }
  rez.kandidate = kandidatet.length;
  await meDetaje(shf, op, rez, kandidatet, (s, faqja) => {
    const f = faktetEKosovajob(faqja);
    if (!eKandidat(op, s.titulli, f.kategoria)) return null;
    // Pa kompani në faqe (faqe e ndryshuar) s'e quajmë "me detaje": mbetet për plotësim.
    return { ...s, ...f, titulli: s.titulli, kompania: f.kompania ?? s.kompania, qyteti: f.qyteti ?? s.qyteti, afati: s.afati ?? f.afati, meDetaje: f.kompania !== null };
  });
  return rez;
}

/**
 * Kompania nga karta e listës, kur karta e tregon (atributi i logos ose teksti i kartës); përndryshe nga slug-u i linkut
 * ("agrokor" → "Agrokor", i përafërt: rreshti mbetet `detaje_me = null` dhe plotësohet nga faqja). Kartat /jobs?id=N
 * s'kanë as slug: null, pret faqen e shpalljes.
 */
export function kompaniaNgaKarta(karta: string, linku: string): string | null {
  const ngaKarta =
    kap(karta, /class="[^"]*kj-jc__logo"[^>]*aria-label="([^"]+)"/) ?? kap(karta, /class="[^"]*kj-jc__comp[^"]*"[^>]*>([^<]+)</);
  if (ngaKarta) return ngaKarta;
  const slug = linku.match(/^https:\/\/kosovajob\.com\/([a-z0-9-]+)\/[a-z0-9-]+$/)?.[1];
  return slug ? slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : null;
}

const MUAJT: Record<string, string> = {
  janar: "01", shkurt: "02", mars: "03", prill: "04", maj: "05", qershor: "06",
  korrik: "07", gusht: "08", shtator: "09", tetor: "10", nentor: "11", nëntor: "11", dhjetor: "12",
};

/** "Skadon më 12 dhjetor 2026" → "2026-12-12". */
export function dataNgaTekstiShqip(t: string | null): string | null {
  const m = t?.toLowerCase().match(/(\d{1,2})\s+([a-zë]+)\s+(\d{4})/);
  const muaji = m ? MUAJT[m[2]] : undefined;
  return m && muaji ? `${m[3]}-${muaji}-${m[1].padStart(2, "0")}` : null;
}

/** Faktet e faqes së një shpalljeje te KosovaJob (edhe për "Sill linkun tënd", pa AI). Mungesa = null. */
export function faktetEKosovajob(faqja: string) {
  return {
    titulli: kap(faqja, /<meta[^>]+property="og:title"[^>]+content="([^"]*)"/i),
    // Dy variante: <b class="...TitleComp"> dhe <span class="...TitleComp ...TitleCompT"> (me link te kompania).
    kompania: kap(faqja, /class="containerLeftAreaTopAreaRightTitleComp[^"]*">([^<]+)</),
    qyteti: kap(faqja, /class="inbJobCityName"[^>]*>([^<]+)</),
    kategoria: kap(faqja, /id="mobile_industry">([^<]+)</),
    orari: kap(faqja, /id="mobile_orar">([^<]+)</),
    afati: dataNgaTekstiShqip(kap(faqja, /id="mobile_exp">([^<]+)</)),
    teksti: metaPershkrimi(faqja),
    trupi: trupiNgaFaqja("kosovajob", faqja),
  };
}

// ---------------------------------------------------------------- JobPosting (schema.org): PortalPune dhe Telegrafi

type JobPosting = {
  "@type"?: string;
  title?: string;
  description?: string;
  validThrough?: string;
  employmentType?: string | string[];
  identifier?: { value?: string };
  hiringOrganization?: { name?: string };
  jobLocation?: { address?: { addressLocality?: string } } | { address?: { addressLocality?: string } }[];
};

/** Faktet e një JobPosting-u (titulli, kompania, qyteti, afati, orari, përshkrimi i shkurtër). */
function ngaJobPosting(s: ShpalljaBruto, jp: JobPosting, trupi: string | null): ShpalljaBruto | null {
  if (!jp.title) return null;
  const vendi = Array.isArray(jp.jobLocation) ? jp.jobLocation[0] : jp.jobLocation;
  const lloji = Array.isArray(jp.employmentType) ? jp.employmentType[0] : jp.employmentType;
  return {
    ...s,
    titulli: dekodo(jp.title).trim(),
    kompania: jp.hiringOrganization?.name ? dekodo(jp.hiringOrganization.name).trim() : s.kompania,
    qyteti: vendi?.address?.addressLocality ?? s.qyteti,
    afati: dataNeKosove(jp.validThrough) ?? s.afati,
    orari: lloji ? lloji.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : null,
    teksti: jp.description ? tekstNgaHtml(jp.description).slice(0, 600) : null,
    trupi,
    meDetaje: Boolean(jp.hiringOrganization?.name),
  };
}

/** "2026-12-12T22:59:59+00:00" → data në Kosovë ("2026-12-12"); "2026-12-12" mbetet. */
export function dataNeKosove(iso: string | null | undefined): string | null {
  if (!iso) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Belgrade" }).format(d);
}

/**
 * Telegrafi Jobs (Next.js) s'e ka JSON-LD-në si <script>, por brenda të dhënave `self.__next_f.push([1,"..."])`.
 * Copat bashkohen dhe objekti JobPosting lexohet me kllapat e balancuara. Pa të = null.
 */
export function jobPostingNgaNext(html: string): JobPosting | null {
  let rrjedha = "";
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) {
    try {
      rrjedha += JSON.parse(m[1]) as string;
    } catch {
      // copë e prishur: e kapërcejmë
    }
  }
  // Forma e dytë (shpallje të shkurtra): JSON-LD si tekst brenda RSC: {"id":"job-schema",...,"__html":"{\"@context\"...}"}.
  for (const m of rrjedha.matchAll(/"__html":("(?:[^"\\]|\\.)*")/g)) {
    try {
      const brenda = JSON.parse(m[1]) as string;
      if (!brenda.includes('"@type":"JobPosting"')) continue;
      const j = JSON.parse(brenda) as JobPosting;
      if (j["@type"] === "JobPosting") return j;
    } catch {
      // jo JSON: vazhdojmë
    }
  }
  // Forma e parë (shpallje të gjata): JSON-i i papërpunuar si copë teksti më vete.
  const fillimi = rrjedha.search(/\{"@context":"https?:\/\/schema\.org\/?","@type":"JobPosting"/);
  if (fillimi < 0) return null;
  let thellesia = 0;
  let neTekst = false;
  let ikje = false;
  for (let i = fillimi; i < rrjedha.length; i++) {
    const c = rrjedha[i];
    if (neTekst) {
      if (ikje) ikje = false;
      else if (c === "\\") ikje = true;
      else if (c === '"') neTekst = false;
      continue;
    }
    if (c === '"') neTekst = true;
    else if (c === "{") thellesia++;
    else if (c === "}" && --thellesia === 0) {
      try {
        return JSON.parse(rrjedha.slice(fillimi, i + 1)) as JobPosting;
      } catch {
        return null;
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------- PortalPune (sitemap + JSON-LD)
// S'është te RADHA: kushtet kërkojnë pëlqim me shkrim dhe serveri ia kthen 403 Supabase-it. S'e anashkalojmë.

export async function portalpune(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("portalpune");
  const indeksi = await shf.merr("https://portalpune.com/sitemap.xml");
  const sitemapet = [...indeksi.matchAll(/<loc>([^<]*active_jobs_sitemap_\d+\.xml)<\/loc>/g)].map((m) => m[1]);
  const kandidatet: ShpalljaBruto[] = [];
  for (const sm of sitemapet) {
    const xml = await shf.merr(sm);
    for (const m of xml.matchAll(/<loc>(https:\/\/portalpune\.com\/jobs\/(\d+)-([a-z0-9-]+))<\/loc>/g)) {
      rez.neListe++;
      const [, linku, id, slug] = m;
      rez.teParaIds.push(`portalpune-${id}`);
      // Sitemap-i s'ka titull me shkronja shqipe; slug-u mjafton për filtrin e parë.
      if (!eKandidat(op, titullNgaSlug(slug))) continue;
      kandidatet.push({
        portali: "portalpune",
        id_e_jashtme: id,
        linku,
        titulli: titullNgaSlug(slug),
        kompania: null,
        qyteti: null,
        afati: null,
        kategoria: null,
        orari: null,
        teksti: null,
        trupi: null,
      });
    }
  }
  rez.kandidate = kandidatet.length;
  await meDetaje(shf, op, rez, kandidatet, (s, faqja) => {
    let jp: JobPosting | null = null;
    for (const m of faqja.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const j = JSON.parse(m[1]) as JobPosting;
        if (j["@type"] === "JobPosting") jp = j;
      } catch {
        // JSON-LD i prishur: provojmë bllokun tjetër
      }
    }
    return jp ? ngaJobPosting(s, jp, trupiNgaFaqja("portalpune", faqja)) : null;
  });
  return rez;
}

// ---------------------------------------------------------------- Telegrafi Jobs (sitemap + JobPosting)

/** Linku i shpalljes: /companies/<kompania>/jobs/<titulli>-<32 shenja hex>. */
const LINKU_TELEGRAFI = /<loc>(https:\/\/jobs\.telegrafi\.com\/companies\/([a-z0-9-]+)\/jobs\/([a-z0-9-]+)-([0-9a-f]{32}))<\/loc>/g;

export async function telegrafi(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("telegrafi");
  const xml = await shf.merr("https://jobs.telegrafi.com/sitemap.xml");
  const kandidatet: ShpalljaBruto[] = [];
  const pare = new Set<string>();
  for (const m of xml.matchAll(LINKU_TELEGRAFI)) {
    const [, linku, , slug, id] = m;
    if (pare.has(id)) continue;
    pare.add(id);
    rez.neListe++;
    rez.teParaIds.push(`telegrafi-${id}`);
    // Titulli i saktë (me ë/ç) vjen nga faqja; slug-u mjafton për filtrin e parë.
    if (!eKandidat(op, titullNgaSlug(slug))) continue;
    kandidatet.push({
      portali: "telegrafi",
      id_e_jashtme: id,
      linku,
      titulli: titullNgaSlug(slug),
      kompania: null, // vetëm nga faqja: slug-u i kompanisë s'është emri i saj
      qyteti: null,
      afati: null,
      kategoria: null,
      orari: null,
      teksti: null,
      trupi: null,
    });
  }
  rez.kandidate = kandidatet.length;
  await meDetaje(shf, op, rez, kandidatet, (s, faqja) => {
    const jp = jobPostingNgaNext(faqja);
    if (!jp) return null;
    const plote = ngaJobPosting(s, jp, trupiNgaFaqja("telegrafi", faqja));
    return plote && eKandidat(op, plote.titulli) ? plote : null;
  });
  return rez;
}

// ---------------------------------------------------------------- APRK (Agjencia e Punësimit e Republikës së Kosovës)

type VendIAPRK = {
  ID?: number;
  Title?: string | null;
  Company?: string | null;
  Place?: string | null;
  Profession?: string | null;
  VacancyType?: string | null;
  DateTo?: string | null;
  AbroadEmployment?: boolean | null;
};
type FaqjaEAPRK = { Results?: VendIAPRK[]; totalPages?: number; currentPage?: number };

const APRK = "https://aprk.rks-gov.net";
const APRK_MAKS_FAQE = 5;

/** "/Date(1795993200000)/" (ASP.NET) → data në Kosovë. */
export function dataNgaAspNet(d: string | null | undefined): string | null {
  const m = d?.match(/\/Date\((-?\d+)\)\//);
  if (!m || Number(m[1]) <= 0) return null;
  return dataNeKosove(new Date(Number(m[1])).toISOString());
}

/** Lista e APRK-së ka gjithçka (titulli, kompania, qyteti, afati): s'hapet asnjë faqe detajesh dhe s'thirret AI. */
export async function aprk(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("aprk");
  const kandidatet: ShpalljaBruto[] = [];
  let faqet = 1;
  for (let faqja = 1; faqja <= Math.min(faqet, APRK_MAKS_FAQE); faqja++) {
    const p = (await shf.merrJSON(`${APRK}/JobSeeker/Vacancies?page=${faqja}`)) as FaqjaEAPRK;
    if (!p || !Array.isArray(p.Results)) throw new Error("APRK: përgjigjja s'ka 'Results'");
    faqet = typeof p.totalPages === "number" ? p.totalPages : 1;
    for (const v of p.Results) {
      if (typeof v.ID !== "number" || !v.Title) continue;
      rez.neListe++;
      rez.teParaIds.push(`aprk-${v.ID}`);
      if (v.AbroadEmployment) continue; // HARTA: moduli "jashtë vendit" pret pas Demo Day-t
      const titulli = dekodo(v.Title).trim();
      if (!eKandidat(op, titulli, v.Profession ?? null)) continue;
      kandidatet.push({
        portali: "aprk",
        id_e_jashtme: String(v.ID),
        linku: `${APRK}/JobSeeker/VacancyDetailsOpen/${v.ID}`,
        titulli,
        kompania: v.Company ? dekodo(v.Company).trim() : null,
        qyteti: v.Place ?? null,
        afati: dataNgaAspNet(v.DateTo),
        kategoria: v.Profession ?? null,
        orari: v.VacancyType ?? null,
        meDetaje: Boolean(v.Company),
        teksti: null,
        trupi: null,
      });
    }
  }
  if (faqet > APRK_MAKS_FAQE) {
    rez.gabime.push(`aprk: ${faqet} faqe, u lexuan ${APRK_MAKS_FAQE}`);
    rez.listaEPjesshme = true; // faqet e palexuara s'janë "mungesa": ato punë s'duhen mbyllur
  }
  rez.kandidate = kandidatet.length;
  for (const s of kandidatet) {
    const id = `aprk-${s.id_e_jashtme}`;
    if (!op.eshteERe("aprk", s.id_e_jashtme)) rez.teNjohura.push({ id, afati: s.afati });
    else if (s.kompania && op.eshteDublikate?.(s.titulli, s.kompania)) rez.dublikataNgaLista.push(id);
    else rez.shpalljet.push(s);
  }
  return rez;
}

// ---------------------------------------------------------------- OfertaPune

function dataNgaPikat(d: string | null): string | null {
  const m = d?.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

export async function ofertapune(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("ofertapune");
  const html = await shf.merr("https://ofertapune.net/");
  const kandidatet: ShpalljaBruto[] = [];
  const pare = new Set<string>();
  for (const k of kartat(html)) {
    const linku = k.match(/href="(https:\/\/ofertapune\.net\/jobs\/[a-z0-9-]+)"/)?.[1];
    const id = k.match(/class="saveToFavBtn" ids="(\d+)"/)?.[1];
    const titulli = kap(k, /class="jobListTitle"[^>]*>([^<]+)</);
    if (!id || !linku || !titulli || pare.has(id)) continue;
    pare.add(id);
    rez.neListe++;
    rez.teParaIds.push(`ofertapune-${id}`);
    if (!eKandidat(op, titulli)) continue;
    kandidatet.push({
      portali: "ofertapune",
      id_e_jashtme: id,
      linku,
      titulli,
      kompania: kap(k, /class="jobListTitleComp"\s*>([^<]+)</),
      qyteti: kap(k, /class="jobListCity">([^<]+)</),
      afati: dataNgaPikat(kap(k, /class="jobListExpires">([^<]+)</)),
      kategoria: null,
      orari: null,
      teksti: null,
      trupi: null,
    });
  }
  rez.kandidate = kandidatet.length;
  await meDetaje(shf, op, rez, kandidatet, (s, faqja) => {
    const kategoria = kap(faqja, /href="https:\/\/ofertapune\.net\/kategori-pune\/[^"]+"[^>]*>([^<]+)</);
    if (!eKandidat(op, s.titulli, kategoria)) return null;
    return { ...s, kategoria, teksti: metaPershkrimi(faqja), trupi: null, meDetaje: s.kompania !== null };
  });
  return rez;
}

export const BURIMET: Record<Portali, (shf: Lexuesi, op: OpsionetEBurimit) => Promise<RezultatiIBurimit>> = {
  kosovajob,
  portalpune,
  ofertapune,
  telegrafi,
  aprk,
  ats,
  osce,
  jobicy,
  himalayas,
  bundesagentur,
  konkursi,
  reliefweb,
};
/**
 * Portalet që lexohen, me radhë (për dublikatat mbahet shpallja e portalit të parë).
 * S'janë këtu: OfertaPune (403 edhe te robots.txt), PortalPune (kushtet kërkojnë pëlqim me shkrim; 403 nga serveri).
 * I respektojmë dhe s'provojmë t'i anashkalojmë (pa User-Agent të rremë). Parserët mbeten vetëm nëse na lejojnë me shkrim.
 */
export const RADHA: Portali[] = ["kosovajob", "telegrafi", "aprk", "konkursi", "osce", "ats", "jobicy", "himalayas", "bundesagentur", "reliefweb"];

/**
 * Lexon portalet me radhë. Një portal që hedh gabim (robots, HTTP, faqe e ndryshuar) shkon te `teDeshtuara`
 * dhe s'i ndal të tjerët. `opsionet` merr rezultatet e deritanishme (për dublikatat mes portaleve).
 */
export async function lexoBurimet(
  portalet: Portali[],
  shf: Lexuesi,
  opsionet: (deTani: RezultatiIBurimit[], portali: Portali) => OpsionetEBurimit,
  burimet: Partial<Record<Portali, (shf: Lexuesi, op: OpsionetEBurimit) => Promise<RezultatiIBurimit>>> = BURIMET,
): Promise<{ rezultatet: RezultatiIBurimit[]; teDeshtuara: { portali: Portali; gabimi: string }[] }> {
  const rezultatet: RezultatiIBurimit[] = [];
  const teDeshtuara: { portali: Portali; gabimi: string }[] = [];
  for (const portali of portalet) {
    const lexo = burimet[portali];
    if (!lexo) {
      teDeshtuara.push({ portali, gabimi: "burim i panjohur" });
      continue;
    }
    try {
      rezultatet.push(await lexo(shf, opsionet(rezultatet, portali)));
    } catch (e) {
      teDeshtuara.push({ portali, gabimi: (e instanceof Error ? e.message : String(e)).slice(0, 300) });
    }
  }
  return { rezultatet, teDeshtuara };
}

/**
 * Faktet e faqes së një shpalljeje të njohur (për plotësimin e rreshtave të vjetër): kompania e vërtetë, qyteti,
 * orari dhe teksti i plotë (i përkohshëm). null = faqja s'ka strukturën e pritur (s'ndryshohet asgjë).
 */
export function faktetNgaFaqja(
  portali: Portali,
  html: string,
): { kompania: string | null; qyteti: string | null; orari: string | null; trupi: string | null } | null {
  if (portali === "kosovajob") {
    const f = faktetEKosovajob(html);
    return f.kompania || f.trupi ? { kompania: f.kompania, qyteti: f.qyteti, orari: f.orari, trupi: f.trupi } : null;
  }
  if (portali === "telegrafi") {
    const jp = jobPostingNgaNext(html);
    if (!jp) return null;
    const vendi = Array.isArray(jp.jobLocation) ? jp.jobLocation[0] : jp.jobLocation;
    return {
      kompania: jp.hiringOrganization?.name ? dekodo(jp.hiringOrganization.name).trim() : null,
      qyteti: vendi?.address?.addressLocality ?? null,
      orari: null,
      trupi: trupiNgaFaqja("telegrafi", html),
    };
  }
  return null;
}

/** Vlera pas një etikete te faqja e APRK-së: <h3>…Kompania </h3><p>MiniMarket</p>. */
function etiketaEAPRK(html: string, etiketa: string): string | null {
  return kap(html, new RegExp(`<h3[^>]*>(?:\\s*<i[^>]*></i>)?\\s*${etiketa}\\s*</h3>\\s*<p[^>]*>([^<]*)</p>`, "i"));
}

/** Faktet e faqes së një vendi pune te APRK (/JobSeeker/VacancyDetailsOpen/N), edhe për "Sill linkun tënd". */
export function faktetEAPRK(html: string): { titulli: string | null; kompania: string | null; qyteti: string | null; teksti: string } {
  // Pas titullit të fundit "Detajet e vendit të lirë" (i pari është te <title>).
  const copat = html.split(/Detajet e vendit t(?:ë|&#235;) lir(?:ë|&#235;)/i);
  const pjesa = copat.length > 1 ? copat[copat.length - 1] : "";
  const titulli = kap(pjesa, /<h3[^>]*>([^<]+)<\/h3>/i);
  const rreshta = ["Aftësitë", "Niveli i edukimit", "Përvoja e punës", "Kohëzgjatja e punësimit", "Paga"]
    .map((e) => {
      const v = etiketaEAPRK(pjesa, e.replace(/ë/g, "(?:ë|&#235;)"));
      return v ? `${e}: ${v}` : null;
    })
    .filter(Boolean);
  return {
    titulli,
    kompania: etiketaEAPRK(pjesa, "Kompania"),
    qyteti: etiketaEAPRK(pjesa, "Lokacioni"),
    teksti: rreshta.join("\n"),
  };
}
