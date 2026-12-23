// Mëso: thirrjet e Supabase (meso_progresi, certifikatat, mungesat e kontrolleve të fundit) dhe lidhja e logjikës
// së pastër (meso-logjika.ts) me katalogun e paketuar. Migrimi: supabase/migrations/20261128233000_meso.sql.
// Pa filtër për përdoruesin në kod: RLS-i kthen dhe lejon vetëm rreshtat e mi, dhe user_id e vendos baza.
// Asgjë nga këto s'ruhet në telefon: progresi dhe certifikatat lexohen nga serveri.
import { certifikataENjejte } from "@/lib/meso-logjika";
import type { Href } from "expo-router";

import { KATALOGU } from "@/data/meso/katalogu";
import type { AftesiaQeMungon } from "@/lib/gati";
import { paEmoji } from "@/lib/emoji";
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import {
  mesoPerPunenMe,
  shenjatEJashtme,
  type CertifikataERe,
  type GjendjaEBurimit,
  type MesoPerPunen,
  type ProgresiMeso,
  type PunaESynuar,
} from "@/lib/meso-logjika";
import { supabase } from "@/lib/supabase";

/** Rrugët e Mëso-s; s'janë ende te tipet e rrugëve (typedRoutes) derisa të rigjenerohen. */
export const rrugaMeso = (rruga: string) => rruga as unknown as Href;

/** Hap formularin e certifikatës të mbushur me burimin që sapo u mbarua. */
export const rrugaCertifikatesSeRe = (params: { emri: string; leshuesi: string }) =>
  ({ pathname: "/stervitja/meso/certifikatat", params }) as unknown as Href;

/** /meso?aftesi=… (një mungesë; `puna` = konteksti) ose /meso?puna=… (të gjitha mungesat e një pune). */
export const rrugaMesoMe = (params: { aftesi?: string; puna?: string }) => ({ pathname: "/stervitja/meso", params }) as unknown as Href;

/**
 * Hapi "Mëso" i rrugës për një punë (funksion i pastër). `mungon` = gatishmeria.mungon e kontrollit të fundit.
 * `.gati` = çdo mungesë që ka burim ka të paktën një burim të mbaruar (rregulli i plotë: meso-logjika.ts).
 */
export function mesoPerPunen(mungon: readonly Pick<AftesiaQeMungon, "aftesia">[], progresi: ProgresiMeso): MesoPerPunen {
  return mesoPerPunenMe(mungon, progresi, KATALOGU, shenjatEJashtme(progresi, AFTESITE_E_ARTIKUJVE));
}

// Aftësitë e artikujve të katalogut sipas id-së: nga rreshtat e progresit dhe nga leximi i katalogut
// (meso-katalogu.ts). Janë të dhëna publike të artikullit; gjendja vjen gjithmonë nga harta e thirrësit, që
// thirrësit e `mesoPerPunen` (A jam gati?, Kreu) të mos ndryshojnë.
const AFTESITE_E_ARTIKUJVE = new Map<string, readonly string[]>();

export function mbajMendAftesite(id: string, aftesite: readonly string[]): void {
  if (aftesite.length > 0) AFTESITE_E_ARTIKUJVE.set(id, aftesite);
}

/** Tabelat s'janë ende në server (migrimi s'është aplikuar): ekrani e thotë qartë, shfletimi vazhdon. */
export class GabimMesoIMbyllur extends Error {
  constructor() {
    super("Progresi dhe certifikatat s'janë hapur ende në server. Burimet mund t'i përdorësh.");
    this.name = "GabimMesoIMbyllur";
  }
}

function gabimi(e: { code?: string; message?: string }): Error {
  if (e.code === "PGRST205" || e.code === "42P01") return new GabimMesoIMbyllur();
  return new Error(mesazhiIGabimit(e));
}

// ---------- Progresi ----------

/** Kolona meso_progresi.aftesite s'është ende në server (migrimi 20261129213000 s'është aplikuar). */
const paKolonen = (e: { code?: string }) => e.code === "42703" || e.code === "PGRST204";

export async function lexoProgresinMeso(): Promise<Map<string, GjendjaEBurimit>> {
  const mePlot = await supabase.from("meso_progresi").select("burimi_id, gjendja, aftesite");
  const { data, error } = mePlot.error && paKolonen(mePlot.error)
    ? await supabase.from("meso_progresi").select("burimi_id, gjendja")
    : mePlot;
  if (error) throw gabimi(error);
  const harta = new Map<string, GjendjaEBurimit>();
  for (const r of (data ?? []) as { burimi_id: unknown; gjendja: unknown; aftesite?: unknown }[]) {
    if (typeof r.burimi_id !== "string" || (r.gjendja !== "nisur" && r.gjendja !== "mbaruar")) continue;
    harta.set(r.burimi_id, r.gjendja);
    if (Array.isArray(r.aftesite)) {
      mbajMendAftesite(r.burimi_id, r.aftesite.filter((a): a is string => typeof a === "string"));
    }
  }
  return harta;
}

/**
 * E shënon vetë përdoruesi. `null` = hiqe shenjën (pa nisur). `aftesite` jepet vetëm për artikujt e katalogut: ruhen
 * me shenjën, që hapi "Mëso" të mbetet i saktë edhe kur artikulli del nga katalogu.
 */
export async function ruajGjendjenEBurimit(
  burimiId: string,
  gjendja: GjendjaEBurimit | null,
  aftesite: readonly string[] = [],
): Promise<void> {
  if (gjendja === null) {
    // .eq zgjedh CILIN burim; RLS-i lejon të fshihet vetëm rreshti im.
    const { error } = await supabase.from("meso_progresi").delete().eq("burimi_id", burimiId);
    if (error) throw gabimi(error);
    return;
  }
  const rreshti = { burimi_id: burimiId, gjendja, ...(aftesite.length > 0 ? { aftesite: aftesite.slice(0, 8) } : {}) };
  const { error } = await supabase.from("meso_progresi").upsert(rreshti, { onConflict: "user_id,burimi_id" });
  if (error) throw gabimi(error);
}

// ---------- Punët e synuara (kontrollet e fundit "A jam gati?") ----------

const FUSHAT_E_KONTROLLIT = "puna_id, perqindja, mungon, krijuar_me";

/**
 * Kontrolli më i ri i secilës punë (deri në `sa` punët e fundit), me mungesat; pa tekstet e CV-së.
 * `edhe`: puna e rrugës /meso?puna=…, e shtuar edhe kur s'është mes të fundit.
 */
export async function punetESynuara(sa = 5, edhe?: string): Promise<PunaESynuar[]> {
  const kontrollet = () =>
    supabase.from("gatishmeria").select(FUSHAT_E_KONTROLLIT).order("krijuar_me", { ascending: false });
  const teReja = await kontrollet().limit(60);
  if (teReja.error) throw new Error(mesazhiIGabimit(teReja.error));
  const data: unknown[] = teReja.data ?? [];
  if (edhe && !data.some((r) => (r as { puna_id?: unknown }).puna_id === edhe)) {
    const eVjetra = await kontrollet().eq("puna_id", edhe).limit(1);
    if (eVjetra.error) throw new Error(mesazhiIGabimit(eVjetra.error));
    data.push(...(eVjetra.data ?? []));
  }

  const teFundit = new Map<string, { perqindja: number; mungon: { aftesia: string; pse: string }[] }>();
  for (const r of (data ?? []) as { puna_id: unknown; perqindja: unknown; mungon: unknown }[]) {
    if (typeof r.puna_id !== "string" || typeof r.perqindja !== "number" || teFundit.has(r.puna_id)) continue;
    const mungon = (Array.isArray(r.mungon) ? (r.mungon as unknown[]) : []).flatMap((m) => {
      const v = m as { aftesia?: unknown; pse?: unknown } | null;
      return typeof v?.aftesia === "string" ? [{ aftesia: v.aftesia, pse: typeof v.pse === "string" ? v.pse : "" }] : [];
    });
    teFundit.set(r.puna_id, { perqindja: r.perqindja, mungon });
  }
  const idte = [...teFundit.keys()].slice(0, sa);
  if (edhe && teFundit.has(edhe) && !idte.includes(edhe)) idte.push(edhe);
  if (idte.length === 0) return [];

  const punet = await supabase.from("punet").select("id, titulli").in("id", idte);
  if (punet.error) throw new Error(mesazhiIGabimit(punet.error));
  const titujt = new Map(((punet.data ?? []) as { id: string; titulli: string }[]).map((p) => [p.id, paEmoji(p.titulli)]));

  return idte.flatMap((id) => {
    const titulli = titujt.get(id);
    const k = teFundit.get(id);
    return titulli && k ? [{ puna_id: id, titulli, ...k }] : [];
  });
}

// ---------- Certifikatat ----------

export type Certifikata = CertifikataERe & { id: string };

const FUSHAT_E_CERTIFIKATES = "id, emri, leshuesi, data_leshimit, url";

export async function listoCertifikatat(): Promise<Certifikata[]> {
  const { data, error } = await supabase
    .from("certifikatat")
    .select(FUSHAT_E_CERTIFIKATES)
    .order("data_leshimit", { ascending: false })
    .order("krijuar_me", { ascending: false });
  if (error) throw gabimi(error);
  return (data ?? []) as Certifikata[];
}

/** `id` e krijon app-i (uuidIRi) një herë për formular: një provë e dytë pas "s'mbaroi në kohë" s'krijon kopje. */
export async function shtoCertifikaten(id: string, c: CertifikataERe): Promise<"ruajtur" | "perplasje"> {
  const { error } = await supabase.from("certifikatat").insert({ id, ...c });
  if (!error) return "ruajtur";
  if (error.code !== "23505") throw gabimi(error);

  const { data, error: leximi } = await supabase.from("certifikatat")
    .select(FUSHAT_E_CERTIFIKATES).eq("id", id).maybeSingle();
  if (leximi) throw gabimi(leximi);
  if (!data) throw gabimi(error);
  return certifikataENjejte(data as Certifikata, c) ? "ruajtur" : "perplasje";
}

export async function ndryshoCertifikaten(id: string, c: CertifikataERe): Promise<void> {
  const { data, error } = await supabase.from("certifikatat").update(c).eq("id", id).select("id").maybeSingle();
  if (error) throw gabimi(error);
  if (!data) throw new Error("Certifikata nuk u gjet. Hape listën dhe provo përsëri.");
}

export async function fshiCertifikaten(id: string): Promise<void> {
  const { error } = await supabase.from("certifikatat").delete().eq("id", id);
  if (error) throw gabimi(error);
}
