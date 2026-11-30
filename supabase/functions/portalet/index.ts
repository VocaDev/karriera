// portalet: sjell shpalljet e vërteta nga portalet e Kosovës te tabela "punet" (burimi = 'portal').
//
// Thirret nga pg_cron (një herë në ditë për çdo portal, 05:00–05:16 UTC), jo nga app-i.
// Hyrja:  POST { "portalet"?: ["kosovajob" | "telegrafi" | "aprk"], "provo"?: true, "maks_detaje"?: number,
//                "maks_ai"?: number, "rifresko_kerkesat"?: true, "fushat"?: "harta" | "te_gjitha" }
//         me header-in "x-portalet-sekreti: <PORTALET_SEKRETI>".
//         "provo": true = vetëm lexon dhe kthen raportin (me kërkesat e AI-së), s'shkruan asgjë në databazë.
//         "maks_ai": kufiri i thirrjeve te Haiku në një ekzekutim (parazgjedhja dhe maksimumi: MAKS_AI).
//         "rifresko_kerkesat": true = s'lexon listat; rihap shpalljet aktive pa "kerkesat" (max MAKS_RIFRESKIM) dhe i plotëson.
// Dalja:  raporti: sa u panë, sa hynë në HARTA, sa të reja, sa u rifreskuan, sa skaduan, dublikatat, gabimet.
//
// 1. Për çdo portal (me radhë, një kërkesë në një kohë, robots.txt i respektuar): lista → kandidatët
//    (titulli i ngjan SWE ose Asistent/PR) → faqja e shpalljes vetëm për kandidatët e rinj.
// 2. Harta (harta.ts): rregulla, pa AI (roli, qyteti, afati). Pastaj Haiku (kerkesat.ts) nxjerr kërkesat nga teksti i plotë.
//    Teksti i shpalljes s'ruhet: vetëm faktet, përmbledhja me fjalët tona, linku. Nëse AI-ja dështon, rreshti hyn pa "kerkesat".
// 3. Dublikatat: i njëjti link, ose e njëjta punë (titulli + kompania, ose titulli + qyteti + kompania e ngjashme)
//    mbahet vetëm një herë, edhe mes portaleve.
// 4. Shkrimi me çelësin sekret (RLS-i s'ia lejon app-it rreshtat "portal").
// 5. Pas leximit të çdo portali pa gabim (RPC portalet_pas_leximit): të parat marrin mungon_here = 0, të tjerat +1;
//    3 mungesa radhazi ose afati i kaluar → aktive = false. Pastaj deri në MAKS_LINQE linqe të munguara kontrollohen:
//    404/410 → aktive = false. Fshirja e të vjetrave bëhet në SQL (public.pastro_punet, 05:30 UTC).
// AI-ja (kërkesat) vetëm në modin falas (_shared/llm.ts, AI_MODE): në modin me pagesë importi s'e thërret fare.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.118.0";
import { modiAI } from "../_shared/llm.ts";
import { kategoriaEPunes, type Kategoria } from "../_shared/kategorite.ts";
import { faktetNgaFaqja, lexoBurimet, RADHA, trupiNgaFaqja } from "./burimet.ts";
import type { TabelaATS } from "./burimet-te-reja.ts";
import {
  eshteENjejta,
  gjurma,
  hiqDublikatat,
  neRresht,
  normalizoQytetin,
  permbledhja,
  prej,
  sot,
  TE_GJITHA_FUSHAT,
  type Portali,
  type Roli,
  type RreshtiPunes,
} from "./harta.ts";
import { fushatNgaKerkesat, kerkesatPaAI, nxirrKerkesat, shtoKerkesat, type RaportiAI } from "./kerkesat.ts";
import { Shfletuesi } from "./shfletuesi.ts";

const MAKS_DETAJE = 20;
// Thirrje AI në një ekzekutim. Groq falas: 30 RPM, 8K tokena/min, 1K kërkesa/ditë; me 3 portale × 8 = 24 në ditë.
const MAKS_AI = 8;
const MAKS_LINQE = 8; // linqe të munguara që kontrollohen për 404/410 në një ekzekutim (2 s mes tyre)
const COPA = 100; // id në një filtër "in" (URL-ja e PostgREST-it ka kufi)
const MAKS_RIFRESKIM = 25; // shpallje të vjetra pa kërkesa që plotësohen në një ekzekutim "rifresko_kerkesat"
const KOHA_AI_MS = 125_000; // pas kësaj s'nisim thirrje të reja AI (Edge Function ka 150 s)
const MAKS_PLOTESIM = 30; // rreshta të vjetër që rihapen në një ekzekutim (kompania nga slug-u, ose pa kërkesa)
const KOHA_PLOTESIM_MS = 112_000; // pas kësaj s'rihapet asnjë faqe (2 s pauzë + 20 s afat → brenda 150 s)
const KOHA_AI_PLOTESIM_MS = 95_000; // pas kësaj plotësimi s'nis thirrje AI
const KOHA_LINQET_MS = 100_000;// pas kësaj s'nis kontroll linku (secili deri 2 s pauzë + 20 s afat, brenda 150 s)
const HEADERS = { "Content-Type": "application/json" };

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: HEADERS });
}

// Çelësat e rinj vijnë si JSON {"default": "..."}; çelësi i vjetër (service_role) si tekst.
function celesiSekret(): string {
  const teRinjte = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (teRinjte) {
    try {
      const v = JSON.parse(teRinjte)?.default;
      if (typeof v === "string" && v) return v;
    } catch {
      // vazhdon te çelësi i vjetër
    }
  }
  const vjeter = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!vjeter) throw new Error("Mungon çelësi sekret i Supabase.");
  return vjeter;
}

function teBarabarta(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let ndryshimi = 0;
  for (let i = 0; i < ea.length; i++) ndryshimi |= ea[i] ^ eb[i];
  return ndryshimi === 0;
}

type Kerkesa = {
  portalet?: unknown;
  provo?: unknown;
  maks_detaje?: unknown;
  maks_ai?: unknown;
  rifresko_kerkesat?: unknown;
  fushat?: unknown;
};

type RreshtiIVjeter = { id: string; titulli: string; kompania: string; qyteti: string; roli: Roli; portali: Portali; linku: string; aftesite: string[] };

/**
 * Plotëson "kerkesat" për shpalljet aktive që s'i kanë (rreshta të importuar para kësaj veçorie, ose ku AI-ja dështoi).
 * Rihap faqen e shpalljes (robots.txt i njëjtë, një kërkesë në një kohë), nxjerr kërkesat, përditëson vetëm kerkesat,
 * pershkrimi dhe aftesite. Më të rejat së pari. Faqja që s'hapet ose s'ka tekst anashkalohet.
 */
async function rifreskoKerkesat(
  admin: SupabaseClient,
  shf: Shfletuesi,
  provo: boolean,
  maksAI: number,
  afati: number,
) {
  const { data, error } = await admin
    .from("punet")
    .select("id, titulli, kompania, qyteti, roli, portali, linku, aftesite")
    .eq("burimi", "portal")
    .eq("aktive", true)
    .is("kerkesat", null)
    .order("krijuar_me", { ascending: false })
    .limit(MAKS_RIFRESKIM);
  if (error) throw new Error(`Leximi i rreshtave pa kërkesa: ${error.message}`);
  const rreshtat = (data ?? []) as RreshtiIVjeter[];

  const raporti: RaportiAI & { te_gjetura: number; plotesuar: number; pa_faqe: string[] } = {
    kufiri: maksAI, thirrje: 0, sukses: 0, deshtuan: 0, pa_trup: 0, pa_koha: 0, arsyet: [],
    te_gjetura: rreshtat.length, plotesuar: 0, pa_faqe: [],
  };
  const pergjigjet: { id: string; kerkesat: unknown }[] = [];
  const ne_fluks: Promise<void>[] = [];
  for (const r of rreshtat) {
    if (raporti.thirrje >= maksAI || Date.now() > afati) {
      raporti.pa_koha++;
      continue;
    }
    let trupi: string | null = null;
    try {
      trupi = trupiNgaFaqja(r.portali, await shf.merr(r.linku));
    } catch (e) {
      raporti.pa_faqe.push(`${r.id}: ${(e as Error).message}`.slice(0, 160));
      continue;
    }
    if (!trupi) {
      raporti.pa_trup++;
      continue;
    }
    raporti.thirrje++;
    // Faqja e radhës merret ndërsa AI-ja i përgjigjet kësaj (kërkesat HTTP mbeten një nga një).
    ne_fluks.push(
      (async () => {
        const p = await nxirrKerkesat({ titulli: r.titulli, kompania: r.kompania, qyteti: r.qyteti, portali: r.portali }, trupi);
        if (!p.kerkesat) {
          raporti.deshtuan++;
          if (raporti.arsyet.length < 5) raporti.arsyet.push(`${r.id}: ${p.arsyeja}`);
          return;
        }
        raporti.sukses++;
        const fushat = fushatNgaKerkesat(r.roli, r.aftesite, p.kerkesat);
        pergjigjet.push({ id: r.id, kerkesat: fushat.kerkesat });
        if (provo) return;
        const { error: gabim } = await admin.from("punet").update(fushat).eq("id", r.id);
        if (gabim) raporti.arsyet.push(`${r.id}: shkrimi ${gabim.message}`.slice(0, 160));
        else raporti.plotesuar++;
      })(),
    );
  }
  await Promise.all(ne_fluks);
  console.log(
    `[portalet] rifresko_kerkesat: ${raporti.te_gjetura} pa kërkesa, ${raporti.thirrje} thirrje AI (kufiri ${maksAI}), ${raporti.sukses} me sukses, ${raporti.plotesuar} të shkruara`,
  );
  return { raporti, pergjigjet: provo ? pergjigjet : undefined };
}

function copat<T>(lista: T[], madhesia = COPA): T[][] {
  const dalja: T[][] = [];
  for (let i = 0; i < lista.length; i += madhesia) dalja.push(lista.slice(i, i + madhesia));
  return dalja;
}

type RreshtiEkzistues = { id: string; gjurma: string; qyteti: string; aktive: boolean; linku: string };

/** Të gjithë rreshtat "portal" (PostgREST kthen më së shumti 1000 në një kërkesë: lexojmë me faqe). */
async function rreshtatEPortaleve(admin: SupabaseClient): Promise<RreshtiEkzistues[]> {
  const te_gjithe: RreshtiEkzistues[] = [];
  for (let nga = 0; ; nga += 1000) {
    const { data, error } = await admin
      .from("punet")
      .select("id, gjurma, qyteti, aktive, linku")
      .eq("burimi", "portal")
      .order("id")
      .range(nga, nga + 999);
    if (error) throw new Error(`Leximi i punet: ${error.message}`);
    te_gjithe.push(...((data ?? []) as RreshtiEkzistues[]));
    if (!data || data.length < 1000) return te_gjithe;
  }
}

type PasLeximit = { rifreskuar: number; munguan: number; mbyllur: number; mbrojtur: boolean };

/**
 * Linqet e shpalljeve që munguan te lista e sotme: 404 ose 410 = shpallja u hoq → aktive = false.
 * Të kufizuara (MAKS_LINQE, më të pakontrolluarat së pari) dhe me të njëjtin shfletues të sjellshëm.
 * Disa faqe (Telegrafi, APRK) kthejnë 200 edhe për shpallje që s'ekzistojnë: aty vepron numëruesi i mungesave.
 */
async function kontrolloLinqet(admin: SupabaseClient, shf: Shfletuesi, portali: Portali, afati: number) {
  const raporti = { kontrolluar: 0, mbyllur: 0, gabime: [] as string[] };
  const { data, error } = await admin
    .from("punet")
    .select("id, linku")
    .eq("burimi", "portal")
    .eq("portali", portali)
    .eq("aktive", true)
    .gt("mungon_here", 0)
    .order("linku_kontrolluar_me", { ascending: true, nullsFirst: true })
    .limit(MAKS_LINQE);
  if (error) {
    raporti.gabime.push(`leximi: ${error.message}`);
    return raporti;
  }
  for (const r of (data ?? []) as { id: string; linku: string }[]) {
    if (Date.now() > afati) break; // funksioni ka 150 s: pjesa tjetër pret nesër
    let statusi: number;
    try {
      statusi = await shf.statusi(r.linku);
    } catch (e) {
      raporti.gabime.push(`${r.id}: ${(e as Error).message}`.slice(0, 160));
      continue;
    }
    raporti.kontrolluar++;
    const mbyllet = statusi === 404 || statusi === 410;
    const { error: gabim } = await admin
      .from("punet")
      .update(mbyllet ? { aktive: false, linku_kontrolluar_me: new Date().toISOString() } : { linku_kontrolluar_me: new Date().toISOString() })
      .eq("id", r.id)
      .eq("burimi", "portal");
    if (gabim) raporti.gabime.push(`${r.id}: ${gabim.message}`.slice(0, 160));
    else if (mbyllet) raporti.mbyllur++;
  }
  return raporti;
}

type RreshtiPerPlotesim = {
  id: string;
  titulli: string;
  kompania: string;
  qyteti: string;
  roli: Roli;
  portali: Portali;
  linku: string;
  aftesite: string[];
  afati: string | null;
  kerkesat: unknown;
  detaje_me: string | null;
};

type RaportiIPlotesimit = {
  te_gjetura: number;
  hapur: number;
  kompani: number; // kompania u zëvendësua me atë të faqes
  kerkesa_pa_ai: number;
  kerkesa_me_ai: number;
  mbyllur: number; // 404/410
  pa_kohe: number;
  gabime: string[];
};

/**
 * Rihap faqet e rreshtave aktivë që s'u lexuan kurrë me detaje (`detaje_me` null: kompania nga slug-u i listës, ose
 * karta /jobs?id=N) dhe pastaj të atyre pa `kerkesat` (më të vjetrit së pari). Deri në MAKS_PLOTESIM, me të njëjtin
 * shfletues të sjellshëm, brenda kohës. Kërkesat: së pari pa AI (struktura e shpalljes), AI-ja vetëm me buxhetin e mbetur.
 * Çdo rresht i hapur merr `detaje_me = tani`, që radha të ecë edhe kur një faqe s'ka tekst.
 */
async function plotesoDetajet(
  admin: SupabaseClient,
  shf: Shfletuesi,
  portalet: Portali[],
  op: { afati: number; afatiIAI: number; maksAI: number; dita: string },
): Promise<RaportiIPlotesimit> {
  const raporti: RaportiIPlotesimit = {
    te_gjetura: 0, hapur: 0, kompani: 0, kerkesa_pa_ai: 0, kerkesa_me_ai: 0, mbyllur: 0, pa_kohe: 0, gabime: [],
  };
  if (!portalet.length || Date.now() > op.afati) return raporti;
  const { data, error } = await admin
    .from("punet")
    .select("id, titulli, kompania, qyteti, roli, portali, linku, aftesite, afati, kerkesat, detaje_me")
    .eq("burimi", "portal")
    .eq("aktive", true)
    .in("portali", portalet)
    .or("detaje_me.is.null,kerkesat.is.null")
    .order("detaje_me", { ascending: true, nullsFirst: true })
    .order("krijuar_me", { ascending: true })
    .limit(MAKS_PLOTESIM);
  if (error) {
    raporti.gabime.push(`leximi: ${error.message}`);
    return raporti;
  }
  const rreshtat = (data ?? []) as RreshtiPerPlotesim[];
  raporti.te_gjetura = rreshtat.length;
  let thirrjeAI = 0;
  for (const r of rreshtat) {
    if (Date.now() > op.afati) {
      raporti.pa_kohe++;
      continue;
    }
    let html: string;
    try {
      html = await shf.merr(r.linku);
    } catch (e) {
      const m = (e as Error).message;
      if (/^HTTP (404|410):/.test(m)) {
        await admin.from("punet").update({ aktive: false }).eq("id", r.id).eq("burimi", "portal");
        raporti.mbyllur++;
      } else if (raporti.gabime.length < 5) raporti.gabime.push(`${r.id}: ${m}`.slice(0, 160));
      continue;
    }
    raporti.hapur++;
    const f = faktetNgaFaqja(r.portali, html);
    const ndryshimet: Record<string, unknown> = { detaje_me: new Date().toISOString() };
    let kompania = r.kompania;
    let qyteti = r.qyteti;
    if (f?.kompania) {
      kompania = prej(f.kompania, 2, 80, r.kompania);
      if (f.qyteti) qyteti = normalizoQytetin(f.qyteti);
      if (kompania !== r.kompania) raporti.kompani++;
      ndryshimet.kompania = kompania;
      ndryshimet.qyteti = qyteti;
      ndryshimet.gjurma = gjurma(r.titulli, kompania);
      ndryshimet.pershkrimi = permbledhja(r.roli, kompania, qyteti, {
        portali: r.portali, id_e_jashtme: "", linku: r.linku, titulli: r.titulli, kompania, qyteti, afati: r.afati,
        kategoria: null, orari: f.orari, teksti: null, trupi: null,
      });
    }
    if (!r.kerkesat && f?.trupi) {
      let k = kerkesatPaAI({ titulli: r.titulli, kompania, qyteti, orari: f.orari }, f.trupi);
      if (k) raporti.kerkesa_pa_ai++;
      else if (thirrjeAI < op.maksAI && Date.now() < op.afatiIAI) {
        thirrjeAI++;
        const p = await nxirrKerkesat({ titulli: r.titulli, kompania, qyteti, portali: r.portali }, f.trupi);
        k = p.kerkesat;
        if (k) raporti.kerkesa_me_ai++;
      }
      if (k) Object.assign(ndryshimet, fushatNgaKerkesat(r.roli, r.aftesite, k));
    }
    const { error: gabim } = await admin.from("punet").update(ndryshimet).eq("id", r.id).eq("burimi", "portal");
    if (gabim && raporti.gabime.length < 5) raporti.gabime.push(`${r.id}: ${gabim.message}`.slice(0, 160));
  }
  console.log(`[portalet] plotësimi: ${JSON.stringify({ ...raporti, gabime: raporti.gabime.length })}`);
  return raporti;
}

type Konfigurimi = { burimet: Map<string, { aktive: boolean; kufiri: number | null }>; ats: TabelaATS[] };

/**
 * Tabelat burimet dhe burimet_ats (migrimi 20261129210000). Pa to (para migrimit) kthehet bosh: të gjitha burimet
 * aktive me kufijtë e parazgjedhur, pa tabela ATS.
 */
async function lexoKonfigurimin(admin: SupabaseClient): Promise<Konfigurimi> {
  const k: Konfigurimi = { burimet: new Map(), ats: [] };
  const b = await admin.from("burimet").select("emri, aktive, kufiri");
  if (b.error) console.warn(`[portalet] tabela burimet: ${b.error.message}`);
  for (const r of (b.data ?? []) as { emri: string; aktive: boolean; kufiri: number | null }[]) k.burimet.set(r.emri, r);
  const a = await admin.from("burimet_ats").select("platforma, slug, kompania, rajoni").eq("aktive", true);
  if (a.error) console.warn(`[portalet] tabela burimet_ats: ${a.error.message}`);
  k.ats = (a.data ?? []) as TabelaATS[];
  return k;
}

/** Rreshtat "portal" pa `kategoria` (të importuar para kolonës) e marrin nga titulli. Vetëm shkrime, pa HTTP. */
async function plotesoKategorite(admin: SupabaseClient): Promise<number> {
  const { data, error } = await admin.from("punet").select("id, titulli, roli").eq("burimi", "portal").is("kategoria", null).limit(1000);
  if (error || !data?.length) return 0;
  const sipasFushes = new Map<Kategoria, string[]>();
  for (const r of data as { id: string; titulli: string; roli: string }[]) {
    const k = kategoriaEPunes(r.titulli, r.roli);
    sipasFushes.set(k, [...(sipasFushes.get(k) ?? []), r.id]);
  }
  let shkruar = 0;
  for (const [k, ids] of sipasFushes) {
    for (const copa of copat(ids)) {
      const { error: gabim } = await admin.from("punet").update({ kategoria: k }).in("id", copa).eq("burimi", "portal");
      if (!gabim) shkruar += copa.length;
    }
  }
  return shkruar;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Vetëm POST." }, 405);

  const sekreti = Deno.env.get("PORTALET_SEKRETI");
  if (!sekreti) return json({ error: "Mungon PORTALET_SEKRETI." }, 500);
  if (!teBarabarta(req.headers.get("x-portalet-sekreti") ?? "", sekreti)) return json({ error: "Jo i autorizuar." }, 401);

  let trupi: Kerkesa = {};
  try {
    trupi = (await req.json()) as Kerkesa;
  } catch {
    // trup bosh = të gjitha portalet
  }
  const teKerkuara = Array.isArray(trupi.portalet) ? trupi.portalet.filter((p): p is Portali => RADHA.includes(p as Portali)) : RADHA;
  const portalet = RADHA.filter((p) => teKerkuara.includes(p));
  const provo = trupi.provo === true;
  const teGjitha = trupi.fushat === "harta" ? false : trupi.fushat === "te_gjitha" ? true : TE_GJITHA_FUSHAT;
  const maksDetaje = typeof trupi.maks_detaje === "number" ? Math.max(0, Math.min(60, Math.floor(trupi.maks_detaje))) : MAKS_DETAJE;
  // AI_MODE=haiku (parazgjedhja) dhe falas: deri në MAKS_AI shpallje për portal lexohen me AI (Haiku me buxhet, ose
  // falas). AI_MODE=pagese: importi s'thërret AI (rreshtat hyjnë pa "kerkesat"), si më parë.
  const kufiriAI = modiAI() === "pagese" ? 0 : MAKS_AI;
  const maksAI = typeof trupi.maks_ai === "number" ? Math.max(0, Math.min(kufiriAI, Math.floor(trupi.maks_ai))) : kufiriAI;
  const nisja = Date.now();
  const afatiIAI = nisja + KOHA_AI_MS;

  const url = Deno.env.get("SUPABASE_URL");
  if (!url) return json({ error: "Mungon SUPABASE_URL." }, 500);
  const admin = createClient(url, celesiSekret(), { auth: { persistSession: false } });

  // Rifreskimi i kërkesave: pa lexuar listat e portaleve (shpejt, brenda 150 s). Thirret me dorë, jo nga pg_cron.
  if (trupi.rifresko_kerkesat === true) {
    try {
      const { raporti, pergjigjet } = await rifreskoKerkesat(
        admin,
        new Shfletuesi((m) => console.log(`[portalet] ${m}`)),
        provo,
        maksAI,
        afatiIAI,
      );
      return json({ provo, rifresko_kerkesat: true, ai: raporti, kerkesat: pergjigjet });
    } catch (e) {
      return json({ error: (e as Error).message }, 500);
    }
  }

  // Çka kemi tashmë: id-të (për të mos e hapur sërish faqen), gjurmët dhe linqet (dublikatat mes portaleve).
  let ekzistuese: RreshtiEkzistues[];
  try {
    ekzistuese = await rreshtatEPortaleve(admin);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
  const idTeNjohura = new Set(ekzistuese.map((r) => r.id));
  const aktivet = ekzistuese.filter((r) => r.aktive);
  const gjurmetAktive = new Set(aktivet.map((r) => r.gjurma));
  const linqetAktive = new Map(aktivet.map((r) => [r.linku, r.id]));

  // Konfigurimi pa deploy: kill switch dhe kufiri (tabela burimet), tabelat ATS (burimet_ats).
  const konfigurimi = await lexoKonfigurimin(admin);
  const fikur = portalet.filter((p) => konfigurimi.burimet.get(p)?.aktive === false);
  if (fikur.length) console.log(`[portalet] të fikura te tabela burimet: ${fikur.join(", ")}`);
  const teLejuara = portalet.filter((p) => !fikur.includes(p));

  const fillimi = new Date().toISOString();
  const shf = new Shfletuesi((m) => console.log(`[portalet] ${m}`));
  // Një portal i rënë (robots, HTTP, faqe e ndryshuar) s'i ndal të tjerët: gabimi shkon te raporti.
  const { rezultatet, teDeshtuara } = await lexoBurimet(teLejuara, shf, (deTani, portali) => ({
    teGjitha,
    ats: konfigurimi.ats,
    kufiri: konfigurimi.burimet.get(portali)?.kufiri ?? null,
    reliefwebAppname: Deno.env.get("RELIEFWEB_APPNAME") ?? null,
    dita: sot(),
    eshteERe: (p, id) => !idTeNjohura.has(`${p}-${id}`),
    eshteDublikate: (titulli, kompania) => {
      const g = gjurma(titulli, kompania);
      return gjurmetAktive.has(g) || deTani.some((r) => r.shpalljet.some((s) => s.kompania && gjurma(s.titulli, s.kompania) === g));
    },
    maksDetaje,
    log: (m) => console.log(`[portalet] ${m}`),
  }));

  const dita = sot();
  const teReja: RreshtiPunes[] = rezultatet
    .flatMap((r) => r.shpalljet)
    .map((s) => neRresht(s, fillimi, dita, teGjitha))
    .filter((r): r is RreshtiPunes => r !== null);
  const { unike, dublikata } = hiqDublikatat(teReja);
  // E njëjta punë (ose i njëjti link) është tashmë në databazë nga një portal tjetër.
  const perTeShkruar = unike.filter((r) => {
    const meLink = linqetAktive.get(r.linku);
    const tjetri = meLink && meLink !== r.id ? { id: meLink } : aktivet.find((e) => e.id !== r.id && eshteENjejta(e, r));
    if (tjetri) {
      dublikata.push({ mbajtur: tjetri.id, hequr: r.id });
      return false;
    }
    return true;
  });

  // Kërkesat nga AI-ja vetëm për rreshtat që do të shkruhen (jo për dublikatat). Teksti i shpalljes lexohet këtu dhe harrohet.
  const trupat = new Map(
    rezultatet.flatMap((r) => r.shpalljet).flatMap((s) => (s.trupi ? [[`${s.portali}-${s.id_e_jashtme}`, s.trupi] as const] : [])),
  );
  const ai = await shtoKerkesat(perTeShkruar, trupat, { maksAI, afati: afatiIAI, log: (m) => console.log(`[portalet] ${m}`) });
  trupat.clear();

  const raporti = {
    provo,
    dita,
    fushat: teGjitha ? "te_gjitha" : "harta",
    kerkesa_http: shf.kerkesat,
    portalet: rezultatet.map((r) => ({
      portali: r.portali,
      ne_liste: r.neListe,
      kandidate: r.kandidate,
      te_reja: perTeShkruar.filter((x) => x.portali === r.portali).length,
      pa_detaje: r.paDetaje,
      te_njohura: r.teNjohura.length,
      dublikata_nga_lista: r.dublikataNgaLista.length,
      gabime: r.gabime.slice(0, 10),
    })),
    te_deshtuara: teDeshtuara,
    te_fikura: fikur,
    dublikata: dublikata.slice(0, 50),
    ai,
    shkruar: 0,
    pas_leximit: {} as Partial<Record<Portali, PasLeximit>>,
    linqet: {} as Partial<Record<Portali, Awaited<ReturnType<typeof kontrolloLinqet>>>>,
    plotesuar: null as RaportiIPlotesimit | null,
    kategorite: 0,
  };
  if (provo) return json({ ...raporti, rreshtat: perTeShkruar });

  if (perTeShkruar.length) {
    // id = "<portali>-<id_e_jashtme>": e njëjta shpallje përditësohet, s'dyfishohet. krijuar_me s'dërgohet (mbetet e para).
    // Një id portali e zënë nga një rresht jo-portal (p.sh. i shtuar nga app-i) s'mbishkruhet: ai rresht ka pronar.
    const zene = new Set<string>();
    for (const copa of copat(perTeShkruar.map((r) => r.id))) {
      const { data, error } = await admin.from("punet").select("id").in("id", copa).neq("burimi", "portal");
      if (error) return json({ ...raporti, error: `Kontrolli i id-ve: ${error.message}` }, 500);
      for (const r of data ?? []) zene.add(r.id as string);
    }
    if (zene.size) console.warn(`[portalet] ${zene.size} id portali të zëna nga rreshta jo-portal, u anashkaluan`);
    const perUpsert = perTeShkruar.filter((r) => !zene.has(r.id));
    for (const copa of copat(perUpsert, 200)) {
      const { error } = await admin.from("punet").upsert(copa, { onConflict: "id" });
      if (error) return json({ ...raporti, error: `Shkrimi: ${error.message}` }, 500);
      raporti.shkruar += copa.length;
    }
  }

  // Pas çdo portali që u lexua pa gabim: të parat rifreskohen, të munguarat numërohen, 3 mungesa ose afati → mbyllur.
  // Një portal që dështoi ose ktheu listë bosh s'prek asgjë (një faqe e rënë s'i fshin shpalljet e veta).
  // As lista e lexuar pjesërisht (listaEPjesshme): punët te faqet e palexuara s'janë "mungesa".
  for (const r of rezultatet.filter((x) => x.neListe > 0 && !x.listaEPjesshme)) {
    const { data, error } = await admin.rpc("portalet_pas_leximit", { p_portali: r.portali, p_te_para: r.teParaIds, p_dita: dita });
    if (error) {
      console.error(`[portalet] pas leximit ${r.portali}: ${error.message}`);
      teDeshtuara.push({ portali: r.portali, gabimi: `pas leximit: ${error.message}`.slice(0, 300) });
      continue;
    }
    raporti.pas_leximit[r.portali] = data as PasLeximit;
    raporti.linqet[r.portali] = await kontrolloLinqet(admin, shf, r.portali, nisja + KOHA_LINQET_MS);
  }

  // Plotësimi: rreshta të vjetër pa kompaninë e vërtetë (nga slug-u) ose pa kërkesa, pak nga pak (kohë + AI e mbetur).
  const teLexuarat = rezultatet.map((r) => r.portali).filter((p) => p === "kosovajob" || p === "telegrafi");
  raporti.plotesuar = await plotesoDetajet(admin, shf, teLexuarat, {
    afati: nisja + KOHA_PLOTESIM_MS,
    afatiIAI: nisja + KOHA_AI_PLOTESIM_MS,
    maksAI: Math.max(0, maksAI - ai.thirrje),
    dita,
  });
  raporti.kategorite = await plotesoKategorite(admin);

  console.log(
    `[portalet] ${dita}: ${raporti.shkruar} të reja, ${JSON.stringify(raporti.pas_leximit)}, ${teDeshtuara.length} gabime portali`,
  );
  return json(raporti, teLejuara.length > 0 && teDeshtuara.length >= teLejuara.length ? 502 : 200);
});
