// KONTRATA E CV-SË · pronar: Edoniku (ekranet, AI, tabelat cvs/cv_reviews, Storage, ky fajll).
// Ekranet e CV-së thërrasin VETËM funksionet e këtij fajlli.
//
// Ku jetojnë të dhënat (supabase/migrations/20261111000000_cv.sql):
//   PDF-ja       Storage, bucket privat "cv", dosja {user_id}/
//   CV-të        tabela cvs (RLS: vetëm të miat; versioni dhe pronari i vendos serveri)
//   analizat     tabela cv_reviews (i shkruan vetëm Edge Function cv-review; app-i vetëm lexon)
//   AI-ja        Edge Functions cv-review dhe cv-create (çelësi i AI-së s'del kurrë në telefon)
// Pa filtër për përdoruesin në kod: RLS-i kthen vetëm rreshtat e mi.
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from "@supabase/supabase-js";
import { File } from "expo-file-system";

import { lexoMungesat, type PjesaQeMungon } from "@/lib/cv-mungesat";
import {
  lexoNdryshimet,
  normalizoShtesat,
  type GrupiAftesive,
  type LidhjetECV,
  type NdryshimiCV,
  type StatusiIProjektit,
} from "@/lib/cv-permbajtja";
import { ngarkimiNjeHere } from "@/lib/cv-ngarkimi-logjika";
import { emriPerRuajtje, gabimiIBajteve, gabimiIZgjedhjes, MESAZHET_E_SKEDARIT } from "@/lib/cv-skedari";
import { ngjarje } from "@/lib/analitika";
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { HYR_PERSERI, PA_INTERNET_SHKURT, VONON } from "@/lib/mesazhet";
import { GabimKuote, mesazhiPerEkranin } from "@/lib/kuota-ai";
import { hiqCvNgaSnapshot } from "@/lib/snapshot";
import { supabase } from "@/lib/supabase";
import { pastroZgjedhjet } from "@/lib/zgjedhjet";

// ---------- Tipet ----------

/** Seksionet e CV-së ku mund të bjerë një sugjerim (të njëjtat si `SEKSIONET_E_CV` te _shared/cv-ai.ts). */
export type SeksioniCV = "titulli" | "profili" | "pervoja" | "projektet" | "arsimi" | "aftesite" | "gjuhet";

/**
 * Një sugjerim i analizës (versioni 2): një ndryshim që kandidati e pranon me një prekje.
 * App-i e zbaton vetë te `AnalizaCV.cv`, pa AI (src/lib/rindertimi.ts).
 */
export type SugjerimCV = {
  id: string; // "s1", "s2", … (nga serveri; unik brenda një analize)
  lloji: "rishkrim" | "gabim" | "shto" | "hiq";
  seksioni: SeksioniCV;
  indeksi: number | null; // pozita në listën e seksionit; null për titullin, profilin ose një aftësi të re
  fusha: string | null; // p.sh. "pershkrimi"; null për titullin, profilin dhe aftësitë
  para: string; // teksti i saktë në CV që ndryshon ("" kur shtohet diçka)
  pas: string; // teksti i ri; faktet që mungojnë janë "[placeholder]"
  arsyeja: string; // pse ndihmon (1 fjali)
  placeholders: string[]; // "[numri i përdoruesve]", … që i plotëson kandidati
};

/** Rezultati i Edge Function `cv-review` (AI-ja e lexon PDF-në ose CV-në e krijuar). */
export type AnalizaCV = {
  nota: number; // 0–100, vlerësim i AI-së për CV-në (jo parashikim punësimi)
  permbledhja: string; // 1 fjali, p.sh. "2 gjëra e ngrenë mbi 75"
  seksionet: {
    emri: string; // "Profili", "Përvoja", "Projektet", "Formati", "Aftësitë", "Arsimi"
    gjendja: "mire" | "permiresim";
    komenti: string; // këshillë e qartë, konkrete
    roast: string; // e njëjta pikë me humor, e ashpër por e drejtë, pa ofendime personale
  }[];
  rishkrimet: { para: string; pas: string }[]; // rreshta nga CV-ja, të rishkruar me rezultate
  pikat_e_forta: string[];
  fjalia_roast: string; // një fjali për kartën "Ndaje", pa emër dhe pa të dhëna personale
  // Versioni 2 (cv-review pas 14.11). Analizat e vjetra s'i kanë: atëherë s'ka "Shtoje në CV".
  cv?: CvStrukturuar; // CV-ja ashtu siç është, ku zbatohen sugjerimet
  sugjerimet?: SugjerimCV[];
  gjuha_e_cv?: "sq" | "en" | "de" | "tjeter";
  // Dizajni i CV-së origjinale (cv-review pas 30.11; analizat e vjetra s'e kanë). Lexohet me tolerancë te cv-dizajnet.ts.
  stili?: unknown;
  cilesia_e_dizajnit?: string;
  // Pjesët e sugjerimeve që s'u bënë këtë herë (cv-review pas 09.12); mungon kur analiza është e plotë.
  mungojne?: PjesaQeMungon[];
};

/** Një analizë e ruajtur dhe id-ja e saj (çelësi i zgjedhjeve "Shtoje në CV" në telefon). */
export type AnalizaERuajtur = { reviewId: string; analiza: AnalizaCV };

export type FormatiCV = "ks" | "europass" | "eu" | "us" | "uk" | "ats";
export type GjuhaCV = "sq" | "en";

/** CV-ja si të dhëna (rezultati i `cv-create`), që app-i e vizaton në çdo format. */
export type CvStrukturuar = {
  emri: string;
  titulli: string; // p.sh. "Student i Inxhinierisë Kompjuterike"
  qyteti: string;
  email: string;
  telefoni: string | null;
  datelindja: string | null; // vetëm për ks / europass / eu; null për us / uk / ats
  profili: string;
  arsimi: { programi: string; institucioni: string; periudha: string }[];
  // `pershkrimi` mbetet gjithmonë (një pikë për rresht); `pikat` vetëm te CV-ja e përmirësuar (10.12).
  pervoja: { roli: string; vendi: string; periudha: string; pershkrimi: string; nga_ai: boolean; pikat?: string[] }[];
  projektet: {
    titulli: string;
    pershkrimi: string;
    linku: string | null;
    nga_ai: boolean;
    pikat?: string[];
    stack?: string[];
    periudha?: string | null;
    statusi?: StatusiIProjektit | null;
  }[];
  aftesite: string[]; // gjithmonë e plotë (lista e sheshtë), edhe kur ka grupe
  gjuhet: { gjuha: string; niveli: string }[]; // niveli në CEFR (A1–C2) ose "amtare"
  aftesite_grupet?: GrupiAftesive[];
  lidhjet?: LidhjetECV;
};

/** Një CV e ruajtur (e ngarkuar ose e krijuar). */
export type CvRresht = {
  id: string;
  burimi: "ngarkuar" | "krijuar";
  emri_skedarit: string | null; // për CV-të e ngarkuara
  versioni: number; // v1, v2, …
  nota: number | null; // nota e analizës së fundit, nëse ka
  krijuar_me: string; // ISO
};

/** Skedari që kthen expo-document-picker (vetëm fushat që na duhen). */
export type SkedariPDF = { uri: string; name: string; size: number | null; mimeType: string | null };

export { MADHESIA_MAKS_CV } from "@/lib/cv-skedari";

/**
 * Skedari i zgjedhur s'mund të ngarkohet (Word, foto, shumë i madh, bosh, s'u lexua). Mesazhi thotë çka të bëhet;
 * ekrani e tregon në një kartë që mbetet, jo vetëm si njoftim që ikën.
 */
export class GabimISkedarit extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GabimISkedarit";
  }
}

// ---------- Kontrolli i përgjigjeve (AI-ja dhe JSON-i nga serveri s'merren të mirëqena) ----------

const eshteTekst = (v: unknown): v is string => typeof v === "string";
const eshteObjekt = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const listeMe = (v: unknown, kontrollo: (x: unknown) => boolean) => Array.isArray(v) && v.every(kontrollo);
const tekstOseNull = (v: unknown) => v === null || eshteTekst(v);

const SEKSIONET: readonly SeksioniCV[] = ["titulli", "profili", "pervoja", "projektet", "arsimi", "aftesite", "gjuhet"];
const LLOJET: readonly SugjerimCV["lloji"][] = ["rishkrim", "gabim", "shto", "hiq"];
const GJUHET_E_CV = ["sq", "en", "de", "tjeter"] as const;

function eshteSugjerim(v: unknown): v is SugjerimCV {
  return (
    eshteObjekt(v) &&
    eshteTekst(v.id) &&
    LLOJET.includes(v.lloji as SugjerimCV["lloji"]) &&
    SEKSIONET.includes(v.seksioni as SeksioniCV) &&
    (v.indeksi === null || (typeof v.indeksi === "number" && Number.isInteger(v.indeksi) && v.indeksi >= 0)) &&
    tekstOseNull(v.fusha) &&
    eshteTekst(v.para) &&
    eshteTekst(v.pas) &&
    eshteTekst(v.arsyeja) &&
    listeMe(v.placeholders, eshteTekst)
  );
}

/** Pjesa e analizës që e kanë edhe analizat e vjetra (para "Shtoje në CV"). */
export function eshteAnalizeCV(v: unknown): v is AnalizaCV {
  if (!eshteObjekt(v)) return false;
  return (
    typeof v.nota === "number" &&
    Number.isInteger(v.nota) &&
    v.nota >= 0 &&
    v.nota <= 100 &&
    eshteTekst(v.permbledhja) &&
    eshteTekst(v.fjalia_roast) &&
    listeMe(v.pikat_e_forta, eshteTekst) &&
    listeMe(v.rishkrimet, (r) => eshteObjekt(r) && eshteTekst(r.para) && eshteTekst(r.pas)) &&
    listeMe(
      v.seksionet,
      (s) =>
        eshteObjekt(s) &&
        eshteTekst(s.emri) &&
        (s.gjendja === "mire" || s.gjendja === "permiresim") &&
        eshteTekst(s.komenti) &&
        eshteTekst(s.roast),
    )
  );
}

/**
 * Analiza nga serveri, e kontrolluar. Analizat e vjetra (pa `cv`/`sugjerimet`) kthehen siç janë.
 * Te versioni 2: një CV e dëmtuar hiqet (s'ka "Shtoje në CV"), një sugjerim i dëmtuar hiqet vetëm ai,
 * dhe id-të e përsëritura hiqen (çelësi i zgjedhjeve duhet të jetë unik).
 */
export function lexoAnalizen(v: unknown): AnalizaCV | null {
  if (!eshteAnalizeCV(v)) return null;
  const { cv, sugjerimet, gjuha_e_cv, ...baza } = v as AnalizaCV & Record<string, unknown>;
  const analiza: AnalizaCV = {
    nota: baza.nota,
    permbledhja: baza.permbledhja,
    seksionet: baza.seksionet,
    rishkrimet: baza.rishkrimet,
    pikat_e_forta: baza.pikat_e_forta,
    fjalia_roast: baza.fjalia_roast,
  };
  if (GJUHET_E_CV.includes(gjuha_e_cv as (typeof GJUHET_E_CV)[number])) analiza.gjuha_e_cv = gjuha_e_cv;
  // Stili i dizajnit (cv-review pas 30.11): kalon siç është; e lexon me tolerancë lexoStilin (cv-dizajnet.ts).
  if (baza.stili !== undefined) analiza.stili = baza.stili;
  if (typeof baza.cilesia_e_dizajnit === "string") analiza.cilesia_e_dizajnit = baza.cilesia_e_dizajnit.slice(0, 20);
  const mungojne = lexoMungesat(baza.mungojne);
  if (mungojne.length > 0) analiza.mungojne = mungojne;
  if (eshteCvStrukturuar(cv) && Array.isArray(sugjerimet)) {
    const idte = new Set<string>();
    analiza.cv = cv;
    analiza.sugjerimet = (sugjerimet as unknown[]).filter((s): s is SugjerimCV => {
      if (!eshteSugjerim(s) || idte.has(s.id)) return false;
      idte.add(s.id);
      return true;
    });
  }
  return analiza;
}

export function eshteCvStrukturuar(v: unknown): v is CvStrukturuar {
  if (!eshteObjekt(v)) return false;
  return (
    eshteTekst(v.emri) &&
    eshteTekst(v.titulli) &&
    eshteTekst(v.qyteti) &&
    eshteTekst(v.email) &&
    tekstOseNull(v.telefoni) &&
    tekstOseNull(v.datelindja) &&
    eshteTekst(v.profili) &&
    listeMe(v.aftesite, eshteTekst) &&
    listeMe(v.arsimi, (a) => eshteObjekt(a) && eshteTekst(a.programi) && eshteTekst(a.institucioni) && eshteTekst(a.periudha)) &&
    listeMe(
      v.pervoja,
      (p) =>
        eshteObjekt(p) &&
        eshteTekst(p.roli) &&
        eshteTekst(p.vendi) &&
        eshteTekst(p.periudha) &&
        eshteTekst(p.pershkrimi) &&
        typeof p.nga_ai === "boolean",
    ) &&
    listeMe(
      v.projektet,
      (p) =>
        eshteObjekt(p) &&
        eshteTekst(p.titulli) &&
        eshteTekst(p.pershkrimi) &&
        tekstOseNull(p.linku) &&
        typeof p.nga_ai === "boolean",
    ) &&
    listeMe(v.gjuhet, (g) => eshteObjekt(g) && eshteTekst(g.gjuha) && eshteTekst(g.niveli))
  );
}

// Gabimi i Edge Function-it për ekranin: mesazhi i serverit (shqip) kur kthen 4xx/5xx, përndryshe një fjali e
// përgjithshme. AI-ja e zënë (429, kuota-ai.ts) bëhet GabimKuote me fjalinë tonë dhe me atë që mbetet e sigurt.
async function gabimiIFunksionit(gabimi: unknown, rezerva: string, mbetet: string): Promise<Error> {
  if (gabimi instanceof FunctionsHttpError) {
    const pergjigjja = gabimi.context as Response;
    let trupi: unknown = null;
    try {
      trupi = await pergjigjja.json();
    } catch {
      // përgjigje pa JSON
    }
    const m = mesazhiPerEkranin(pergjigjja.status, trupi, rezerva, { retryAfter: pergjigjja.headers?.get("retry-after"), mbetet });
    return m.lloji === "kuota" ? new GabimKuote(m.riprovoPas, mbetet) : new Error(m.mesazhi);
  }
  if (gabimi instanceof FunctionsFetchError) return new Error(PA_INTERNET_SHKURT);
  if (gabimi instanceof FunctionsRelayError) return new Error(VONON.pergjithshme);
  return new Error(rezerva);
}

function eshte401(gabimi: unknown): boolean {
  return gabimi instanceof FunctionsHttpError && (gabimi.context as Response).status === 401;
}

// Thërret një Edge Function me tokenin e sesionit (supabase-js e vendos vetë, e rifreskon kur skadon).
// 401 = serveri s'e njeh më sesionin, edhe pse tokeni në telefon duket ende i vlefshëm
// (p.sh. dikush doli nga llogaria në një pajisje tjetër me "global sign-out", ose sesioni u fshi).
// Atëherë: një rifreskim; nëse edhe ai dështon, dalim nga llogaria këtu, që roja të hapë hyrjen.
async function thirrFunksionin(
  emri: "cv-review" | "cv-create",
  body: object,
  rezerva: string,
  mbetet: string,
): Promise<unknown> {
  let { data, error } = await supabase.functions.invoke(emri, { body });

  if (error && eshte401(error)) {
    const { error: gabimiRifreskimit } = await supabase.auth.refreshSession();
    if (gabimiRifreskimit) {
      await supabase.auth.signOut({ scope: "local" });
      throw new Error(HYR_PERSERI.cfare); // dalja nga llogaria e çon përdoruesin te hyrja, ku del karta "Hyr përsëri"
    }
    ({ data, error } = await supabase.functions.invoke(emri, { body }));
  }

  if (error) throw await gabimiIFunksionit(error, rezerva, mbetet);
  return data;
}

const FUSHAT_CV = "id, burimi, emri_skedarit, versioni, krijuar_me";
type RreshtiCV = Omit<CvRresht, "nota">;

// ---------- Funksionet ----------

/**
 * Fshin një version të CV-së: PDF-në, rreshtin (analizat e tij zhduken me "on delete cascade") dhe kopjet në telefon.
 * "A jam gati?" dhe intervistat mbeten (cv_id bëhet null). RLS: vetëm pronari (cvs_fshi_own, cv_storage_fshi_own).
 */
export async function fshiCV(cvId: string): Promise<void> {
  const { data: rreshti, error: gabimiLeximit } = await supabase
    .from("cvs")
    .select("storage_path")
    .eq("id", cvId)
    .maybeSingle();
  if (gabimiLeximit) throw new Error(mesazhiIGabimit(gabimiLeximit));
  if (!rreshti) return; // e fshirë tashmë (p.sh. nga një telefon tjetër)
  const { data: analizat } = await supabase.from("cv_reviews").select("id").eq("cv_id", cvId);

  // PDF-ja e para: nëse dështon, rreshti mbetet dhe prova tjetër e gjen. E kundërta do të linte PDF pa rresht.
  const rruga = (rreshti as { storage_path: string | null }).storage_path;
  if (rruga) {
    const { error } = await supabase.storage.from("cv").remove([rruga]);
    if (error) throw new Error(mesazhiIGabimit(error));
  }
  const { data, error } = await supabase.from("cvs").delete().eq("id", cvId).select("id");
  if (error) throw new Error(mesazhiIGabimit(error));
  if (!data || data.length === 0) throw new Error("Kjo CV s'mund të fshihet nga llogaria jote.");

  await Promise.all([pastroZgjedhjet((analizat ?? []).map((a: { id: string }) => a.id)), hiqCvNgaSnapshot()]);
}

const ngarkimet = new Map<string, Promise<CvRresht>>();

/** Ruan PDF-në në Storage (privat) dhe krijon rreshtin. Hedh Error me mesazh në shqip nëse dështon. */
export async function ngarkoCV(skedari: SkedariPDF, perpjekja: string): Promise<CvRresht> {
  const gabimi = gabimiIZgjedhjes(skedari);
  if (gabimi) throw new GabimISkedarit(gabimi);

  const { data: sesioni } = await supabase.auth.getSession();
  const uid = sesioni.session?.user.id;
  if (!uid) throw new Error("Hyr në llogari për ta ngarkuar CV-në.");

  const rruga = [uid, perpjekja + ".pdf"].join("/");
  return ngarkimiNjeHere(ngarkimet, rruga, () => ruajPdf(skedari, rruga));
}

/**
 * Bajtet e skedarit nga cache-i i zgjedhësit. Me expo-file-system (SDK 58: `File` lexon edhe `file://` edhe
 * `content://` në Android), jo me `fetch(uri)`, që në Android kalon nga një dataURL base64 i gjithë skedarit.
 * `fetch` mbetet vetëm si rrugë e dytë.
 */
async function lexoBajtet(uri: string): Promise<ArrayBuffer> {
  try {
    return await new File(uri).arrayBuffer();
  } catch {
    try {
      return await fetch(uri).then((r) => r.arrayBuffer());
    } catch {
      throw new GabimISkedarit(MESAZHET_E_SKEDARIT.paLexuar);
    }
  }
}

async function ruajPdf(skedari: SkedariPDF, rruga: string): Promise<CvRresht> {
  // Skedari lexohet dhe kontrollohet para çdo thirrjeje në rrjet: Word, foto ose skedar i palexueshëm dalin menjëherë.
  const bajtet = await lexoBajtet(skedari.uri);
  const gabimi = gabimiIBajteve(new Uint8Array(bajtet));
  if (gabimi) throw new GabimISkedarit(gabimi);

  const kerkoRreshtin = () => supabase.from("cvs").select(FUSHAT_CV).eq("storage_path", rruga).limit(1).maybeSingle();
  const ekzistues = await kerkoRreshtin();
  if (ekzistues.error) throw new Error(mesazhiIGabimit(ekzistues.error));
  if (ekzistues.data) return { ...(ekzistues.data as RreshtiCV), nota: null };

  const bucket = supabase.storage.from("cv");
  const { error: gabimiNgarkimit } = await bucket.upload(rruga, bajtet, { contentType: "application/pdf", upsert: false });
  if (gabimiNgarkimit) {
    const { data: ekziston } = await bucket.exists(rruga);
    if (!ekziston) throw new Error(mesazhiIGabimit(gabimiNgarkimit));
  }

  const { data, error } = await supabase
    .from("cvs")
    .insert({ burimi: "ngarkuar", emri_skedarit: emriPerRuajtje(skedari.name), storage_path: rruga })
    .select(FUSHAT_CV)
    .single();
  if (error) {
    const pajtuar = await kerkoRreshtin();
    if (pajtuar.data) return { ...(pajtuar.data as RreshtiCV), nota: null };
    throw new Error(mesazhiIGabimit(error));
  }
  ngjarje("cv_ngarkuar");
  return { ...(data as RreshtiCV), nota: null };
}

/**
 * Thërret `cv-review` (AI-ja lexon CV-në dhe e ruan analizën). Zakonisht 10–30 sekonda; me riprovime deri ~2 minuta
 * (ekrani pret KOHA_E_ANALIZES_CV).
 * Vlen edhe për një CV të krijuar/rindërtuar, pasi të dalë versioni i ri i funksionit
 * (versioni i vjetër kthen "Analizohen vetëm CV-të e ngarkuara si PDF.").
 */
export async function analizoCV(cvId: string): Promise<AnalizaERuajtur> {
  const data = await thirrFunksionin(
    "cv-review",
    { cv_id: cvId },
    "Analiza e CV-së dështoi. Provo përsëri.",
    "CV-ja jote është ruajtur.",
  );
  const analiza = lexoAnalizen(eshteObjekt(data) ? data.analiza : null);
  const reviewId = eshteObjekt(data) && eshteTekst(data.review_id) ? data.review_id : null;
  if (!analiza || !reviewId) throw new Error("AI-ja ktheu një përgjigje të paplotë. Provo përsëri.");
  return { reviewId, analiza };
}

/** Analiza e fundit e kësaj CV-je, ose null nëse s'është analizuar ende (pa thirrur AI-në). */
export async function analizaPerCV(cvId: string): Promise<AnalizaERuajtur | null> {
  const { data, error } = await supabase
    .from("cv_reviews")
    .select("id, analiza")
    .eq("cv_id", cvId)
    .order("krijuar_me", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(mesazhiIGabimit(error));
  if (!data) return null;
  const r = data as { id: string; analiza: unknown };
  const analiza = lexoAnalizen(r.analiza);
  return analiza ? { reviewId: r.id, analiza } : null;
}

/** Analiza e fundit e përdoruesit, ose null nëse s'ka ende. */
export async function analizaEFundit(): Promise<{ cv: CvRresht; analiza: AnalizaCV } | null> {
  const { data: review, error } = await supabase
    .from("cv_reviews")
    .select("cv_id, nota, analiza")
    .order("krijuar_me", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(mesazhiIGabimit(error));
  if (!review) return null;

  const r = review as { cv_id: string; nota: number; analiza: unknown };
  const analiza = lexoAnalizen(r.analiza);
  if (!analiza) return null;

  const { data: cv, error: gabimiCV } = await supabase.from("cvs").select(FUSHAT_CV).eq("id", r.cv_id).maybeSingle();
  if (gabimiCV) throw new Error(mesazhiIGabimit(gabimiCV));
  if (!cv) return null;

  return { cv: { ...(cv as RreshtiCV), nota: r.nota }, analiza };
}

/** Të gjitha versionet e CV-së, më e reja e para, me notën e analizës së fundit të secilës. */
export async function listoVersionet(): Promise<CvRresht[]> {
  const [cvs, reviews] = await Promise.all([
    supabase.from("cvs").select(FUSHAT_CV).order("versioni", { ascending: false }),
    supabase.from("cv_reviews").select("cv_id, nota").order("krijuar_me", { ascending: false }),
  ]);
  if (cvs.error) throw new Error(mesazhiIGabimit(cvs.error));
  if (reviews.error) throw new Error(mesazhiIGabimit(reviews.error));

  const notat = new Map<string, number>();
  for (const r of (reviews.data ?? []) as { cv_id: string; nota: number }[]) {
    if (!notat.has(r.cv_id)) notat.set(r.cv_id, r.nota); // e para = më e reja
  }
  return ((cvs.data ?? []) as RreshtiCV[]).map((cv) => ({ ...cv, nota: notat.get(cv.id) ?? null }));
}

// ---------- Ndërtuesi i CV-së (del tani, vendimi i Gentit 11.11) ----------
// Formatet e tjera dhe rishkrimi në anglisht mbeten pas Demo Day-t (CV_PAS_DEMO_DAY_HAPUR).
// Funksionet s'kthejnë kurrë të dhëna shembull si CV të përdoruesit.

/** Një CV e krijuar me AI (versioni `cvId`, ose i fundit nëse s'jepet), ose null nëse s'ka. */
export async function merrCVTeFundit(
  cvId?: string,
): Promise<{ id: string; versioni: number; cv: CvStrukturuar; formati: FormatiCV; gjuha: GjuhaCV } | null> {
  let pyetja = supabase.from("cvs").select("id, versioni, permbajtja, formati, gjuha").eq("burimi", "krijuar");
  if (cvId) pyetja = pyetja.eq("id", cvId);
  const { data, error } = await pyetja.order("versioni", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error(mesazhiIGabimit(error));
  if (!data) return null;
  const r = data as { id: string; versioni: number; permbajtja: unknown; formati: FormatiCV; gjuha: GjuhaCV };
  return eshteCvStrukturuar(r.permbajtja)
    ? { id: r.id, versioni: r.versioni, cv: normalizoShtesat(r.permbajtja), formati: r.formati, gjuha: r.gjuha }
    : null;
}

/** Puna për të cilën përshtatet CV-ja (opsionale; pa të CV-ja mbetet e përgjithshme). */
export type PunaPerCV = { titulli: string; kompania: string; aftesite: string[]; pershkrimi: string };

/**
 * "Përmirësoje" (cv-create, 10.12): AI-ja e rishkruan CV-në (pika me folje, vend për numra, aftësi në grupe, projekte
 * me detaje), serveri e kontrollon që s'ka shpikur asgjë dhe kthen listën "çka ndryshoi". S'ruhet: kandidati e sheh,
 * plotëson numrat që mungojnë dhe e ruan vetë.
 */
export async function permiresoCV(
  cv: CvStrukturuar,
  gjuha: GjuhaCV,
  puna: PunaPerCV | null = null,
): Promise<{ cv: CvStrukturuar; ndryshimet: NdryshimiCV[] }> {
  const data = await thirrFunksionin(
    "cv-create",
    { burimi: { permireso: { cv, ...(puna ? { puna } : {}) } }, formati: "ks", gjuha },
    "Përmirësimi i CV-së dështoi. Provo përsëri.",
    "CV-ja jote s'ndryshoi.",
  );
  const d = eshteObjekt(data) ? data : {};
  if (!eshteCvStrukturuar(d.cv)) throw new Error("AI-ja ktheu një CV të paplotë. Provo përsëri.");
  return { cv: normalizoShtesat(d.cv), ndryshimet: lexoNdryshimet(d.ndryshimet) };
}

/** Thërret `cv-create`: nga 5 përgjigjet, ose rishkruan një CV ekzistuese për një format/gjuhë tjetër. */
export async function krijoCV(
  burimi: { pergjigjet: string[] } | { cv: CvStrukturuar },
  formati: FormatiCV,
  gjuha: GjuhaCV,
): Promise<CvStrukturuar> {
  const data = await thirrFunksionin(
    "cv-create",
    { burimi, formati, gjuha },
    "Krijimi i CV-së dështoi. Provo përsëri.",
    "Përgjigjet e tua mbeten aty.",
  );
  if (!eshteCvStrukturuar(data)) throw new Error("AI-ja ktheu një CV të paplotë. Provo përsëri.");
  return data;
}

// Çelësat në rend alfabetik: jsonb i Postgres-it i ndryshon çelësat, prandaj krahasojmë forma të qëndrueshme.
const stabil = (v: unknown): string =>
  JSON.stringify(v, (_k, x: unknown) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)))
      : x,
  );

const FINESTRA_E_DUBLIKATIT_MS = 5 * 60 * 1000;

/**
 * Nëse versioni i fundit i krijuar është saktësisht ky (e njëjta CV, format, gjuhë, emër) dhe u ruajt para pak
 * minutash, ruajtja e mëparshme kishte mbërritur edhe pse s'pamë përgjigje (s'mbaroi në kohë): e kthejmë, s'bëjmë kopje.
 */
async function versioniIRuajturTashme(
  cv: CvStrukturuar,
  formati: FormatiCV,
  gjuha: GjuhaCV,
  emri: string | undefined,
): Promise<CvRresht | null> {
  const { data, error } = await supabase
    .from("cvs")
    .select(`${FUSHAT_CV}, permbajtja, formati, gjuha`)
    .eq("burimi", "krijuar")
    .order("versioni", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null; // s'e dimë: ruajtja e zakonshme vazhdon
  const r = data as RreshtiCV & { permbajtja: unknown; formati: string; gjuha: string };
  const eFreskët = Date.now() - new Date(r.krijuar_me).getTime() < FINESTRA_E_DUBLIKATIT_MS;
  const njejte =
    r.formati === formati &&
    r.gjuha === gjuha &&
    (r.emri_skedarit ?? null) === (emri ? emri.slice(0, 150) : null) &&
    stabil(r.permbajtja) === stabil(cv);
  return eFreskët && njejte
    ? { id: r.id, burimi: r.burimi, emri_skedarit: r.emri_skedarit, versioni: r.versioni, krijuar_me: r.krijuar_me, nota: null }
    : null;
}

/** Ruan një CV të krijuar si version i ri. `emri`: si shfaqet te versionet (p.sh. "Rindërtuar nga cv.pdf"). */
export async function ruajCV(
  cv: CvStrukturuar,
  formati: FormatiCV,
  gjuha: GjuhaCV = "sq",
  emri?: string,
): Promise<CvRresht> {
  const tashme = await versioniIRuajturTashme(cv, formati, gjuha, emri);
  if (tashme) return tashme;
  const { data, error } = await supabase
    .from("cvs")
    .insert({
      burimi: "krijuar",
      permbajtja: cv,
      formati,
      gjuha,
      ...(emri ? { emri_skedarit: emri.slice(0, 150) } : {}),
    })
    .select(FUSHAT_CV)
    .single();
  if (error) throw new Error(mesazhiIGabimit(error));
  return { ...(data as RreshtiCV), nota: null };
}
