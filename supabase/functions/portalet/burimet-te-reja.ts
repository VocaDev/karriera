// Burimet e 29.11 (më shumë shpallje, vetëm të ligjshme; kontrolli te docs/burimet-e-puneve.md):
//   ats            tabelat publike të punëve të firmave (Greenhouse, Lever, Workable, Personio) nga tabela burimet_ats,
//                  vetëm punët në Kosovë ose remote në Evropë
//   osce           vacancies.osce.org/latest-jobs (kërkimi u kthen 403 botëve: s'e anashkalojmë), vetëm Misioni në Kosovë
//   jobicy         API publik; kredi "Jobicy" + linku origjinal; vetëm Evropë / kudo, jo senior
//   himalayas      API publik i kërkimit (country=XK, worldwide, Entry-level); "Apliko" = applicationLink i tyre
//   bundesagentur  Jobsuche API (client-id publik); vetëm Ausbildung (fillestare) në fushat e WP7; ≤ kufiri; kill switch
//   konkursi       JSON-i publik i konkursi.rks-gov.net (HRMIS), vetëm konkurset e hapura
//   reliefweb      API me appname të miratuar (RELIEFWEB_APPNAME); pa të anashkalohet
// Çdo burim kthen të njëjtën formë si të vjetrit; JSON-i së pari, pa AI. Pa API të Deno-s.
import { kategoriaEPunes } from "../_shared/kategorite.ts";
import { dekodo, eKandidat, rezultatBosh, tekstMeRreshta, tekstNgaHtml, type Lexuesi, type OpsionetEBurimit, type RezultatiIBurimit } from "./burimet.ts";
import { normalizo, type ShpalljaBruto } from "./harta.ts";

// ---------------------------------------------------------------- ndihmës

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Obj) : {});
const tekst = (v: unknown): string | null => (typeof v === "string" && v.trim() ? dekodo(v).replace(/\s+/g, " ").trim() : null);
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Id e shkurtër dhe e qëndrueshme (≤ 80 shenja, kufiri i kolonës): fillimi i lexueshëm + FNV-1a e të gjithës. */
export function idEShkurter(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  const pastër = s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${pastër.slice(0, 70)}-${h.toString(16).padStart(8, "0")}`.replace(/^-/, "");
}

/** Data në Kosovë nga ISO ose sekonda Unix. */
function dataNgaVlera(v: unknown): string | null {
  const d = typeof v === "number" ? new Date(v * 1000) : typeof v === "string" ? new Date(v) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Belgrade" }).format(d);
}

const KOSOVA = /\b(kosov\w*|prishtin\w*|pristin\w*|prizren\w*|pej\w*|gjakov\w*|mitrovic\w*|ferizaj\w*|gjilan\w*|peja|xk)\b/;
const EVROPA_REMOTE = /\b(remote|anywhere|worldwide|distance)\b/;
const EVROPA = /\b(europe|european|emea|eu|cet|anywhere|worldwide|global)\b/;

/** Vendi i një pune te një ATS: Kosova (me qytetin), remote në Evropë / kudo, ose jo (null). */
export function vendiIPunes(lokacioni: string | null, remote = false): { qyteti: string | null; remote: boolean } | null {
  const n = normalizo(lokacioni ?? "");
  if (KOSOVA.test(n)) {
    const qyteti = (lokacioni ?? "").split(/[,;|]/).map((p) => p.trim()).find((p) => KOSOVA.test(normalizo(p)) && !/^kosov/i.test(normalizo(p)));
    return { qyteti: qyteti ?? "Kosovë", remote: false };
  }
  if ((remote || EVROPA_REMOTE.test(n)) && (EVROPA.test(n) || !n || /^remote$/.test(n))) return { qyteti: null, remote: true };
  return null;
}

function bosh(portali: ShpalljaBruto["portali"], id: string, linku: string, titulli: string): ShpalljaBruto {
  return { portali, id_e_jashtme: id.slice(0, 80), linku, titulli, kompania: null, qyteti: null, afati: null, kategoria: null, orari: null, teksti: null, trupi: null, meDetaje: true };
}

/** E njohur / dublikatë / e re: e njëjta radhë si te burimet që s'kanë faqe detajesh (APRK). */
function shperndaj(rez: RezultatiIBurimit, op: OpsionetEBurimit, kandidatet: ShpalljaBruto[]) {
  rez.kandidate = kandidatet.length;
  for (const s of kandidatet) {
    const id = `${s.portali}-${s.id_e_jashtme}`;
    if (!op.eshteERe(s.portali, s.id_e_jashtme)) rez.teNjohura.push({ id, afati: s.afati });
    else if (s.kompania && op.eshteDublikate?.(s.titulli, s.kompania)) rez.dublikataNgaLista.push(id);
    else rez.shpalljet.push(s);
  }
}

const eFillestar = (t: string) => !/\b(senior|lead|principal|head|director|drejtor\w*|chief|vp|manager)\b/.test(normalizo(t));

// ---------------------------------------------------------------- ATS (Greenhouse, Lever, Workable, Personio)

export type TabelaATS = { platforma: "greenhouse" | "lever" | "workable" | "personio"; slug: string; kompania: string; rajoni?: string | null };

const EMRI_I_PLATFORMES: Record<TabelaATS["platforma"], string> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  workable: "Workable",
  personio: "Personio",
};

type PunaATS = { id: string; titulli: string; linku: string; lokacioni: string | null; remote: boolean; trupi: string | null; orari: string | null };

/** Punët e një tabele ATS, në një formë të përbashkët. Hedh gabim kur tabela s'lexohet. */
export async function lexoTabelenATS(shf: Lexuesi, t: TabelaATS): Promise<PunaATS[]> {
  if (t.platforma === "greenhouse") {
    const j = obj(await shf.merrJSON(`https://boards-api.greenhouse.io/v1/boards/${t.slug}/jobs?content=true`, { api: true }));
    return lista(j.jobs).flatMap((v) => {
      const p = obj(v);
      const titulli = tekst(p.title);
      const linku = tekst(p.absolute_url);
      if (!titulli || !linku?.startsWith("https://") || p.id === undefined) return [];
      const lokacioni = tekst(obj(p.location).name);
      const permbajtja = typeof p.content === "string" ? tekstMeRreshta(dekodo(p.content)) : null;
      return [{ id: String(p.id), titulli, linku, lokacioni, remote: /remote/i.test(lokacioni ?? ""), trupi: permbajtja, orari: null }];
    });
  }
  if (t.platforma === "lever") {
    const hosti = t.rajoni === "eu" ? "api.eu.lever.co" : "api.lever.co";
    const j = await shf.merrJSON(`https://${hosti}/v0/postings/${t.slug}?mode=json`, { api: true });
    return lista(j).flatMap((v) => {
      const p = obj(v);
      const titulli = tekst(p.text);
      const linku = tekst(p.hostedUrl);
      const k = obj(p.categories);
      if (!titulli || !linku?.startsWith("https://") || typeof p.id !== "string") return [];
      const pjeset = [tekst(p.descriptionPlain), ...lista(p.lists).map((l) => `${tekst(obj(l).text) ?? ""}:\n${tekstMeRreshta(String(obj(l).content ?? ""))}`)];
      return [{
        id: p.id,
        titulli,
        linku,
        lokacioni: tekst(k.location) ?? lista(k.allLocations).map(tekst).filter(Boolean).join(", "),
        remote: p.workplaceType === "remote",
        trupi: pjeset.filter(Boolean).join("\n") || null,
        orari: tekst(k.commitment),
      }];
    });
  }
  if (t.platforma === "workable") {
    const j = obj(await shf.merrJSON(`https://apply.workable.com/api/v1/widget/accounts/${t.slug}`, { api: true }));
    return lista(j.jobs).flatMap((v) => {
      const p = obj(v);
      const titulli = tekst(p.title);
      const linku = tekst(p.url) ?? tekst(p.shortlink);
      if (!titulli || !linku?.startsWith("https://") || !p.shortcode) return [];
      return [{
        id: String(p.shortcode),
        titulli,
        linku,
        lokacioni: [tekst(p.city), tekst(p.country)].filter(Boolean).join(", ") || null,
        remote: p.telecommuting === true,
        trupi: null,
        orari: tekst(p.employment_type),
      }];
    });
  }
  // Personio: XML publik /xml.
  const xml = await shf.merr(`https://${t.slug}.jobs.personio.de/xml`);
  return [...xml.matchAll(/<position>([\s\S]*?)<\/position>/g)].flatMap(([, p]) => {
    const fusha = (emri: string) => tekst(p.match(new RegExp(`<${emri}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${emri}>`))?.[1] ?? null);
    const id = fusha("id");
    const titulli = fusha("name");
    if (!id || !titulli) return [];
    const pershkrimi = [...p.matchAll(/<value>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/value>/g)].map((m) => tekstMeRreshta(dekodo(m[1]))).join("\n");
    return [{
      id,
      titulli,
      linku: `https://${t.slug}.jobs.personio.de/job/${id}`,
      lokacioni: fusha("office"),
      remote: /remote/i.test(fusha("office") ?? ""),
      trupi: pershkrimi || null,
      orari: fusha("schedule"),
    }];
  });
}

export async function ats(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("ats");
  const kandidatet: ShpalljaBruto[] = [];
  for (const t of op.ats ?? []) {
    let punet: PunaATS[];
    try {
      punet = await lexoTabelenATS(shf, t);
    } catch (e) {
      // Një tabelë e rënë: lista s'është e plotë, asgjë s'mbyllet sot për mungesë.
      rez.gabime.push(`ats ${t.platforma}/${t.slug}: ${(e as Error).message}`.slice(0, 200));
      rez.listaEPjesshme = true;
      continue;
    }
    for (const p of punet) {
      const vendi = vendiIPunes(p.lokacioni, p.remote);
      if (!vendi) continue;
      const id = idEShkurter(`${t.platforma.slice(0, 2)}-${t.slug}-${p.id}`);
      rez.neListe++;
      rez.teParaIds.push(`ats-${id}`);
      if (!eKandidat(op, p.titulli)) continue;
      kandidatet.push({
        ...bosh("ats", id, p.linku, p.titulli),
        kompania: t.kompania,
        qyteti: vendi.qyteti,
        remote: vendi.remote,
        orari: p.orari,
        trupi: p.trupi,
        teksti: p.trupi?.slice(0, 600) ?? null,
        burimiUrl: p.linku,
        atribuimi: `${t.kompania} · ${EMRI_I_PLATFORMES[t.platforma]}`,
      });
    }
  }
  shperndaj(rez, op, kandidatet);
  return rez;
}

// ---------------------------------------------------------------- OSCE (Misioni në Kosovë)

const MUAJT_EN: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

/** "Closing Date: Dec 17, 2026" → "2026-12-17". */
export function afatiIOSCE(html: string): string | null {
  const m = html.match(/Closing Date:\s*([A-Z][a-z]{2})[a-z]*\.? (\d{1,2}), (\d{4})/);
  const muaji = m ? MUAJT_EN[m[1].toLowerCase()] : undefined;
  return m && muaji ? `${m[3]}-${muaji}-${m[2].padStart(2, "0")}` : null;
}

export async function osce(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("osce");
  // Vetëm 10 më të rejat: punët e vjetra s'janë "mungesa" (mbyllen nga afati).
  rez.listaEPjesshme = true;
  const html = await shf.merr("https://vacancies.osce.org/latest-jobs");
  const kandidatet: ShpalljaBruto[] = [];
  for (const karta of html.split(/<div id="job_list_/).slice(1)) {
    const id = karta.match(/^(\d+)"/)?.[1];
    const linku = karta.match(/href="(https:\/\/vacancies\.osce\.org\/jobs\/[a-z0-9-]+-\d+)" class="job_link/)?.[1];
    const titulli = tekst(karta.match(/class="job_link[^"]*">([^<]+)</)?.[1]);
    const lokacioni = tekst(karta.match(/class="location">(?:<span[^>]*>[^<]*<\/span>)?([^<]+)</)?.[1]);
    if (!id || !linku || !titulli) continue;
    rez.neListe++;
    rez.teParaIds.push(`osce-${id}`);
    if (!/Mission in Kosovo/i.test(lokacioni ?? "") || !eKandidat(op, titulli)) continue;
    const qyteti = lokacioni?.split(",").slice(1).join(",").trim() || "Prishtinë";
    kandidatet.push({
      ...bosh("osce", id, linku, titulli),
      kompania: "OSCE Mission in Kosovo",
      qyteti,
      teksti: tekst(karta.match(/class="jlr_description">([^<]+)</)?.[1]),
      burimiUrl: linku,
      atribuimi: "OSCE",
    });
  }
  // Afati vjen nga faqja e shpalljes (10 s mes faqeve), vetëm për të rejat e Kosovës.
  for (const s of kandidatet) {
    if (!op.eshteERe("osce", s.id_e_jashtme)) continue;
    try {
      s.afati = afatiIOSCE(await shf.merr(s.linku));
    } catch (e) {
      rez.gabime.push(`osce ${s.id_e_jashtme}: ${(e as Error).message}`.slice(0, 160));
    }
  }
  shperndaj(rez, op, kandidatet);
  return rez;
}

// ---------------------------------------------------------------- Jobicy (remote)

/** jobGeo e hapur për Kosovën: Evropë, kudo. Shtetet e veçanta (UK, Poland…) jo. */
const GEO_E_HAPUR = /\b(europe|emea|anywhere|worldwide|global)\b/;

export async function jobicy(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("jobicy");
  const sa = Math.min(op.kufiri ?? 100, 100);
  const j = obj(await shf.merrJSON(`https://jobicy.com/api/v2/remote-jobs?count=${sa}&geo=europe`, { api: true }));
  if (!Array.isArray(j.jobs)) throw new Error("Jobicy: përgjigjja s'ka 'jobs'");
  if (j.hasMore === true) rez.listaEPjesshme = true;
  const kandidatet: ShpalljaBruto[] = [];
  for (const v of j.jobs) {
    const p = obj(v);
    const titulli = tekst(p.jobTitle);
    const linku = tekst(p.url);
    if (typeof p.id !== "number" || !titulli || !linku?.startsWith("https://")) continue;
    rez.neListe++;
    rez.teParaIds.push(`jobicy-${p.id}`);
    const niveli = normalizo(tekst(p.jobLevel) ?? "");
    if (!GEO_E_HAPUR.test(normalizo(tekst(p.jobGeo) ?? "")) || /senior|lead|director|manager|executive/.test(niveli)) continue;
    if (!eFillestar(titulli) || !eKandidat(op, titulli) || kategoriaEPunes(titulli) === "tjeter") continue;
    const trupi = typeof p.jobDescription === "string" ? tekstMeRreshta(p.jobDescription) : null;
    kandidatet.push({
      ...bosh("jobicy", String(p.id), linku, titulli),
      kompania: tekst(p.companyName),
      remote: true,
      orari: tekst(lista(p.jobType)[0]),
      teksti: tekst(p.jobExcerpt),
      trupi,
      burimiUrl: linku,
      atribuimi: "Jobicy",
    });
  }
  shperndaj(rez, op, kandidatet);
  return rez;
}

// ---------------------------------------------------------------- Himalayas (remote, të hapura për Kosovën)

export async function himalayas(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("himalayas");
  const maksFaqe = Math.max(1, Math.ceil(Math.min(op.kufiri ?? 200, 400) / 20));
  const kandidatet: ShpalljaBruto[] = [];
  let gjithsej = 0;
  let marre = 0;
  for (let faqja = 1; faqja <= maksFaqe; faqja++) {
    const j = obj(
      await shf.merrJSON(
        `https://himalayas.app/jobs/api/search?country=XK&worldwide=true&seniority=Entry-level&sort=recent&page=${faqja}`,
        { api: true },
      ),
    );
    if (!Array.isArray(j.jobs)) throw new Error("Himalayas: përgjigjja s'ka 'jobs'");
    gjithsej = typeof j.totalCount === "number" ? j.totalCount : gjithsej;
    for (const v of j.jobs) {
      const p = obj(v);
      marre++;
      const titulli = tekst(p.title);
      const apliko = tekst(p.applicationLink);
      const guid = tekst(p.guid);
      if (!titulli || !apliko?.startsWith("https://") || !guid?.startsWith("https://")) continue;
      const id = idEShkurter(guid.replace(/^https:\/\/himalayas\.app\/companies\//, ""));
      rez.neListe++;
      rez.teParaIds.push(`himalayas-${id}`);
      if (!eKandidat(op, titulli) || kategoriaEPunes(titulli) === "tjeter") continue;
      kandidatet.push({
        ...bosh("himalayas", id, apliko, titulli), // "Apliko" duhet të çojë te applicationLink i Himalayas
        kompania: tekst(p.companyName),
        remote: true,
        afati: dataNgaVlera(p.expiryDate),
        orari: tekst(p.employmentType),
        teksti: tekst(p.excerpt),
        trupi: typeof p.description === "string" ? tekstMeRreshta(p.description) : null,
        burimiUrl: guid,
        atribuimi: "Himalayas",
      });
    }
    if (j.jobs.length < 20) break;
  }
  if (gjithsej > marre) rez.listaEPjesshme = true;
  shperndaj(rez, op, kandidatet);
  return rez;
}

// ---------------------------------------------------------------- Bundesagentur für Arbeit (Gjermani, fillestare)

const BA = "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs";
/** Client-id publik i aplikacionit Jobsuche (s'është sekret). */
const BA_KOKA = { "X-API-Key": "jobboerse-jobsuche" };

export async function bundesagentur(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("bundesagentur");
  // Nga mijëra shpallje lexojmë vetëm më të rejat: mungesa s'do të thotë mbyllje (mbyllen pas 21 ditësh, pastro_punet).
  rez.listaEPjesshme = true;
  const kufiri = Math.min(op.kufiri ?? 200, 500);
  const kandidatet: ShpalljaBruto[] = [];
  for (let faqja = 1; faqja <= Math.ceil(kufiri / 100) && rez.neListe < kufiri; faqja++) {
    // angebotsart=4: Ausbildung / duales Studium (vende fillestare); e publikuar në 7 ditët e fundit.
    const j = obj(await shf.merrJSON(`${BA}?angebotsart=4&veroeffentlichtseit=7&size=100&page=${faqja}`, { api: true, koka: BA_KOKA }));
    const l = lista(j.ergebnisliste);
    for (const v of l) {
      if (rez.neListe >= kufiri) break;
      const p = obj(v);
      const titulli = tekst(p.stellenangebotsTitel) ?? tekst(p.titel);
      const refnr = tekst(p.referenznummer) ?? tekst(p.refnr);
      const adresa = obj(obj(lista(p.stellenlokationen)[0]).adresse);
      if (!titulli || !refnr || tekst(adresa.land) !== "DEUTSCHLAND") continue;
      const id = refnr.replace(/[^A-Za-z0-9-]/g, "").slice(0, 80);
      rez.neListe++;
      rez.teParaIds.push(`bundesagentur-${id}`);
      if (kategoriaEPunes(titulli) === "tjeter" || !eKandidat(op, titulli)) continue;
      kandidatet.push({
        ...bosh("bundesagentur", id, `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(refnr)}`, titulli),
        kompania: tekst(p.firma) ?? tekst(p.arbeitgeber),
        qyteti: tekst(adresa.ort),
        orari: "Ausbildung",
        vendi: "Gjermani",
        burimiUrl: `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(refnr)}`,
        atribuimi: "Bundesagentur für Arbeit",
      });
    }
    if (l.length < 100) break;
  }
  shperndaj(rez, op, kandidatet);
  return rez;
}

// ---------------------------------------------------------------- konkursi.rks-gov.net (administrata qendrore)

const KONKURSI = "https://konkursi.rks-gov.net";

/** "Komuna Prizren" → "Prizren"; institucionet qendrore → "Kosovë" (selia s'jepet te të dhënat). */
export function qytetiIInstitucionit(emri: string | null): string {
  const m = emri?.match(/^Komuna\s+(?:e\s+)?(.+?)\s*$/i);
  return m ? m[1] : "Kosovë";
}

export async function konkursi(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const sot = op.dita ?? dataNgaVlera(new Date().toISOString()) ?? "";
  const rez = rezultatBosh("konkursi");
  const faqet = Math.max(1, Math.ceil(Math.min(op.kufiri ?? 300, 500) / 100));
  const kandidatet: ShpalljaBruto[] = [];
  let teHapuraNeFaqenEFundit = 0;
  for (let i = 0; i < faqet; i++) {
    const j = obj(await shf.merrJSON(`${KONKURSI}/api/job/getJobPostings/sq`, { trupi: { first: i * 100, rows: 100, items: [], sorts: [] }, kohaMs: 60_000 }));
    const l = lista(obj(obj(j.data).returnObject).data);
    if (!l.length && i === 0) throw new Error("konkursi: përgjigjja s'ka të dhëna");
    teHapuraNeFaqenEFundit = 0;
    for (const v of l) {
      const p = obj(v);
      const shpallja = obj(lista(p.advertisments)[0]);
      const ref = tekst(shpallja.referenceNumber);
      const afati = dataNgaVlera(shpallja.closeDate);
      // status 2 = "open" (enum-i i faqes); afati i kaluar = i mbyllur edhe kur statusi s'është rifreskuar.
      if (p.status !== 2 || !ref || typeof p.id !== "number" || (afati && afati < sot)) continue;
      teHapuraNeFaqenEFundit++;
      const titulli = tekst(obj(p.translate).al);
      if (!titulli) continue;
      rez.neListe++;
      rez.teParaIds.push(`konkursi-${p.id}`);
      if (!eKandidat(op, titulli)) continue;
      const institucioni = tekst(obj(p.organisation).al);
      kandidatet.push({
        ...bosh("konkursi", String(p.id), `${KONKURSI}/advertisement/details?refNumber=${encodeURIComponent(ref)}`, titulli),
        kompania: institucioni,
        qyteti: qytetiIInstitucionit(institucioni),
        afati,
        burimiUrl: `${KONKURSI}/advertisement/details?refNumber=${encodeURIComponent(ref)}`,
        atribuimi: "konkursi.rks-gov.net",
      });
    }
    if (l.length < 100) {
      teHapuraNeFaqenEFundit = 0;
      break;
    }
  }
  // Konkurse të hapura edhe te faqja e fundit e lexuar: ka të tjera pas saj, lista s'është e plotë.
  if (teHapuraNeFaqenEFundit > 0) rez.listaEPjesshme = true;
  shperndaj(rez, op, kandidatet);
  return rez;
}

// ---------------------------------------------------------------- ReliefWeb (OKB / OJQ në Kosovë)

export async function reliefweb(shf: Lexuesi, op: OpsionetEBurimit): Promise<RezultatiIBurimit> {
  const rez = rezultatBosh("reliefweb");
  const appname = op.reliefwebAppname?.trim();
  if (!appname) {
    rez.gabime.push("reliefweb: mungon RELIEFWEB_APPNAME (kërkohet me email te ReliefWeb); u anashkalua");
    return rez; // neListe = 0: asgjë s'mbyllet
  }
  const sa = Math.min(op.kufiri ?? 100, 1000);
  const j = obj(
    await shf.merrJSON(
      `https://api.reliefweb.int/v2/jobs?appname=${encodeURIComponent(appname)}&profile=full&limit=${sa}` +
        "&filter[field]=country.name&filter[value]=Kosovo&sort[]=date.created:desc",
      { api: true },
    ),
  );
  if (!Array.isArray(j.data)) throw new Error("ReliefWeb: përgjigjja s'ka 'data'");
  if (typeof j.totalCount === "number" && j.totalCount > j.data.length) rez.listaEPjesshme = true;
  const kandidatet: ShpalljaBruto[] = [];
  for (const v of j.data) {
    const p = obj(v);
    const f = obj(p.fields);
    const titulli = tekst(f.title);
    const linku = tekst(f.url) ?? tekst(f.url_alias);
    if (!titulli || !linku?.startsWith("https://") || p.id === undefined) continue;
    rez.neListe++;
    rez.teParaIds.push(`reliefweb-${p.id}`);
    if (!eKandidat(op, titulli)) continue;
    kandidatet.push({
      ...bosh("reliefweb", String(p.id), linku, titulli),
      kompania: tekst(obj(lista(f.source)[0]).name),
      qyteti: tekst(obj(lista(f.city)[0]).name),
      afati: dataNgaVlera(obj(f.date).closing),
      trupi: typeof f.body === "string" ? f.body : null,
      teksti: typeof f.body === "string" ? tekstNgaHtml(f.body).slice(0, 600) : null,
      burimiUrl: linku,
      atribuimi: "ReliefWeb",
    });
  }
  shperndaj(rez, op, kandidatet);
  return rez;
}
