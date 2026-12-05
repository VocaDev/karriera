// Qendra e karrierës (PP15): paneli i grumbulluar, rekomandimet, partnerët; dhe ana e studentit (bashkohu, largohu,
// rekomandimet për mua). Serveri: supabase/migrations/20261129120000_qendra.sql dhe 20261205100000_rolet_0512.sql
// (rruga e kohortës, rekomando një punë). Asnjë funksion s'kthen një student.
import { hidhGabimin } from "@/lib/organizata";
import { eshteFushe, lexoPanelin, type Fusha, type Paneli } from "@/lib/raporti-qendres";
import { lexoRrugen, type RrugaEKohortes } from "@/lib/rolet-logjika";
import { supabase } from "@/lib/supabase";

const objekt = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const rreshtat = (data: unknown): Record<string, unknown>[] => (Array.isArray(data) ? data.filter(objekt) : []);
const tekstOseNull = (v: unknown): string | null => (typeof v === "string" ? v : null);

// ---------- Qendra ----------

export async function merrPanelin(fusha: Fusha | null, viti: number | null): Promise<Paneli> {
  const { data, error } = await supabase.rpc("paneli_i_qendres", { p_fusha: fusha, p_viti: viti });
  if (error) hidhGabimin(error);
  return lexoPanelin(data);
}

/** Bordi 97b · sa studentë të kohortës kanë kaluar secilin hap (vetëm agregate, k ≥ 5). */
export async function merrRrugen(fusha: Fusha | null, viti: number | null): Promise<RrugaEKohortes> {
  const { data, error } = await supabase.rpc("rruga_e_kohortes", { p_fusha: fusha, p_viti: viti });
  if (error) hidhGabimin(error);
  return lexoRrugen(data);
}

export type PunaPerRekomandim = { id: string; titulli: string; kompania: string; qyteti: string; afati: string | null; e_imja: boolean };

/** Bordi 99b · pozitat aktive të partnerëve (partneriteti i pranuar) dhe thirrjet e qendrës. */
export async function punetPerRekomandim(): Promise<PunaPerRekomandim[]> {
  const { data, error } = await supabase.rpc("punet_per_rekomandim");
  if (error) hidhGabimin(error);
  return rreshtat(data)
    .filter((r) => typeof r.id === "string")
    .map((r) => ({
      id: String(r.id),
      titulli: String(r.titulli ?? ""),
      kompania: String(r.kompania ?? ""),
      qyteti: String(r.qyteti ?? ""),
      afati: tekstOseNull(r.afati),
      e_imja: r.e_imja === true,
    }));
}

export async function rekomandoPunen(r: { fusha: Fusha | null; viti: number | null; punaId: string; teksti: string }): Promise<string> {
  const { data, error } = await supabase.rpc("rekomando_punen", {
    p_fusha: r.fusha,
    p_viti: r.viti,
    p_puna_id: r.punaId,
    p_teksti: r.teksti.trim() || null,
  });
  if (error) hidhGabimin(error);
  return String(data);
}

export type Rekomandimi = {
  id: string;
  fusha: Fusha | null;
  viti: number | null;
  titulli: string;
  teksti: string | null;
  aftesia: string | null;
  kategoria: Fusha | null;
  puna_id: string | null;
  krijuar_me: string;
};

function lexoRekomandimin(r: Record<string, unknown>): Rekomandimi {
  return {
    id: String(r.id),
    fusha: eshteFushe(r.fusha) ? r.fusha : null,
    viti: typeof r.viti === "number" ? r.viti : null,
    titulli: String(r.titulli ?? ""),
    teksti: tekstOseNull(r.teksti),
    aftesia: tekstOseNull(r.aftesia),
    kategoria: eshteFushe(r.kategoria) ? r.kategoria : null,
    puna_id: tekstOseNull(r.puna_id),
    krijuar_me: String(r.krijuar_me ?? ""),
  };
}

export async function rekomandoKohortes(r: {
  fusha: Fusha | null;
  viti: number | null;
  titulli: string;
  teksti: string;
  aftesia: string | null;
  kategoria: Fusha | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc("rekomando_kohortes", {
    p_fusha: r.fusha,
    p_viti: r.viti,
    p_titulli: r.titulli,
    p_teksti: r.teksti,
    p_aftesia: r.aftesia,
    p_kategoria: r.kategoria,
  });
  if (error) hidhGabimin(error);
  return String(data);
}

export async function rekomandimetEQendres(): Promise<Rekomandimi[]> {
  const { data, error } = await supabase.rpc("rekomandimet_e_qendres");
  if (error) hidhGabimin(error);
  return rreshtat(data).map(lexoRekomandimin);
}

export async function fshiRekomandimin(id: string): Promise<void> {
  const { error } = await supabase.rpc("fshi_rekomandimin", { p_id: id });
  if (error) hidhGabimin(error);
}

export type KompaniPartnere = {
  id: string;
  emri: string;
  qyteti: string;
  pozita_te_hapura: number;
  gjendja: "ftuar" | "pranuar" | "refuzuar" | null;
};

export async function kompanitePerQendren(): Promise<KompaniPartnere[]> {
  const { data, error } = await supabase.rpc("kompanite_per_qendren");
  if (error) hidhGabimin(error);
  return rreshtat(data).map((r) => ({
    id: String(r.id),
    emri: String(r.emri ?? ""),
    qyteti: String(r.qyteti ?? ""),
    pozita_te_hapura: typeof r.pozita_te_hapura === "number" ? r.pozita_te_hapura : 0,
    gjendja: r.gjendja === "ftuar" || r.gjendja === "pranuar" || r.gjendja === "refuzuar" ? r.gjendja : null,
  }));
}

export async function ftoPartnerin(organizataId: string): Promise<void> {
  const { error } = await supabase.rpc("fto_partnerin", { p_organizata_id: organizataId });
  if (error) hidhGabimin(error);
}

// ---------- Studenti ----------

export type QendraEVerifikuar = { id: string; emri: string; universiteti: string | null; qyteti: string };
export type AnetaresiaIme = { qendra_id: string; emri: string; universiteti: string | null; fusha: Fusha; viti: number | null; ndare_me: string };

export async function qendratEVerifikuara(): Promise<QendraEVerifikuar[]> {
  const { data, error } = await supabase.rpc("qendrat_e_verifikuara");
  if (error) hidhGabimin(error);
  return rreshtat(data).map((r) => ({
    id: String(r.id),
    emri: String(r.emri ?? ""),
    universiteti: tekstOseNull(r.universiteti),
    qyteti: String(r.qyteti ?? ""),
  }));
}

export async function qendraIme(): Promise<AnetaresiaIme | null> {
  const { data, error } = await supabase.rpc("qendra_ime");
  if (error) hidhGabimin(error);
  const r = rreshtat(data)[0];
  if (!r || !eshteFushe(r.fusha)) return null;
  return {
    qendra_id: String(r.qendra_id),
    emri: String(r.emri ?? ""),
    universiteti: tekstOseNull(r.universiteti),
    fusha: r.fusha,
    viti: typeof r.viti === "number" ? r.viti : null,
    ndare_me: String(r.ndare_me ?? ""),
  };
}

export async function bashkohuMeQendren(qendraId: string, fusha: Fusha, viti: number | null): Promise<void> {
  const { error } = await supabase.rpc("bashkohu_me_qendren", { p_qendra_id: qendraId, p_fusha: fusha, p_viti: viti });
  if (error) hidhGabimin(error);
}

export async function largohuNgaQendra(): Promise<void> {
  const { error } = await supabase.rpc("largohu_nga_qendra");
  if (error) hidhGabimin(error);
}

export type RekomandimPerMua = {
  id: string;
  qendra: string;
  titulli: string;
  teksti: string | null;
  aftesia: string | null;
  kategoria: Fusha | null;
  krijuar_me: string;
  /** Rekomandim pune (bordi 102b): vetëm kur pozita është ende aktive dhe publike. */
  puna: { id: string; kompania: string; afati: string | null } | null;
};

export async function rekomandimetPerMua(): Promise<RekomandimPerMua[]> {
  const { data, error } = await supabase.rpc("rekomandimet_per_mua");
  if (error) hidhGabimin(error);
  return rreshtat(data).map((r) => ({
    id: String(r.id),
    qendra: String(r.qendra ?? ""),
    titulli: String(r.titulli ?? ""),
    teksti: tekstOseNull(r.teksti),
    aftesia: tekstOseNull(r.aftesia),
    kategoria: eshteFushe(r.kategoria) ? r.kategoria : null,
    krijuar_me: String(r.krijuar_me ?? ""),
    puna: typeof r.puna_id === "string" ? { id: r.puna_id, kompania: String(r.kompania ?? ""), afati: tekstOseNull(r.afati) } : null,
  }));
}
