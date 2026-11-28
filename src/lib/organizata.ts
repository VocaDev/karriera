// Organizata ime (kompania ose qendra), verifikimi dhe pozitat (PP04). Ekranet e organizatës thërrasin vetëm këto.
// Serveri: supabase/migrations/20261129100000_organizatat.sql. "verifikuar" s'ka rrugë shkrimi nga app-i:
// e vendos vetëm ekipi (supabase/sql/verifikimi.sql).
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { supabase } from "@/lib/supabase";

export type Organizata = {
  id: string;
  lloji: "kompani" | "qender";
  emri: string;
  numri_biznesit: string | null;
  domeni: string | null;
  qyteti: string;
  universiteti: string | null;
  verifikuar: boolean;
  verifikuar_me: string | null;
  shenimi_ekipit: string | null;
  krijuar_me: string;
};

// ---------- Gabimet e serverit ----------

/** Migrimi s'është aplikuar ende: ekrani e thotë hapur, pa sajuar të dhëna. */
export class GabimPaAktivizim extends Error {
  constructor() {
    super("Kjo pjesë s'është aktivizuar ende në server.");
    this.name = "GabimPaAktivizim";
  }
}

/** Organizata ende s'është verifikuar nga ekipi (KRV01): gjendje, jo gabim. */
export class GabimVerifikimi extends Error {
  constructor(mesazhi: string) {
    super(mesazhi);
    this.name = "GabimVerifikimi";
  }
}

type GabimIPostgrest = { code?: string; message?: string };

// Kodet tona (KR…) dhe disa kode standarde vijnë me një fjali shqip të shkruar te migrimi: e tregojmë ashtu siç është.
const KODET_ME_TEKST_TONE = new Set(["KRV01", "KRV02", "KRK01", "KRL01", "KRP01", "KRB01", "23505", "42501", "22023", "22004", "P0002"]);

export function tekstiIGabimit(error: unknown): string {
  const g = (error ?? {}) as GabimIPostgrest;
  if (g.code && KODET_ME_TEKST_TONE.has(g.code) && g.message && !/permission denied|violates|duplicate key/i.test(g.message)) {
    return g.message;
  }
  if (g.code === "42501") return "Kjo s'lejohet nga llogaria jote.";
  return mesazhiIGabimit(error);
}

export function hidhGabimin(error: GabimIPostgrest): never {
  if (error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || error.code === "42883") {
    throw new GabimPaAktivizim();
  }
  if (error.code === "KRV01") throw new GabimVerifikimi(error.message ?? "Në verifikim");
  throw new Error(tekstiIGabimit(error));
}

// ---------- Organizata ----------

/** Rreshti im (RLS: vetëm i imi). null = ende pa profil organizate. */
export async function merrOrganizatenTime(): Promise<Organizata | null> {
  const { data, error } = await supabase.from("organizatat").select("*").maybeSingle();
  if (error) hidhGabimin(error);
  return (data as Organizata | null) ?? null;
}

export type TeDhenatEOrganizates = {
  emri: string;
  numri_biznesit: string;
  domeni: string;
  qyteti: string;
  universiteti?: string;
};

/** Regjistro ose përditëso. Lloji vjen nga llogaria; pas verifikimit ndryshon vetëm qyteti. */
export async function regjistroOrganizaten(d: TeDhenatEOrganizates): Promise<Organizata> {
  const { data, error } = await supabase.rpc("regjistro_organizaten", {
    p_emri: d.emri,
    p_numri_biznesit: d.numri_biznesit || null,
    p_domeni: d.domeni || null,
    p_qyteti: d.qyteti,
    p_universiteti: d.universiteti || null,
  });
  if (error) hidhGabimin(error);
  return data as Organizata;
}

/** Kontrollet e formularit, të njëjtat si te check-et e tabelës. */
export function kontrolloOrganizaten(d: TeDhenatEOrganizates, lloji: Organizata["lloji"]) {
  const nrb = d.numri_biznesit.replace(/[^0-9]/g, "");
  const domeni = d.domeni.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?@?/, "").replace(/\/.*$/, "");
  return {
    emri: d.emri.trim().length < 2,
    numri_biznesit: lloji === "kompani" ? !/^[0-9]{8,10}$/.test(nrb) : nrb !== "" && !/^[0-9]{8,10}$/.test(nrb),
    domeni: domeni !== "" && !/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,63}$/.test(domeni),
    qyteti: d.qyteti.trim().length < 2,
    universiteti: lloji === "qender" && (d.universiteti ?? "").trim().length < 2,
  };
}

// ---------- Pozitat e mia ----------

export type KerkesatEPozites = {
  kerkesat: string[];
  perparesi: string[];
  gjuhet: string[];
  pervoja: string | null;
  paga: string | null;
};

export type PozitaERuajtur = {
  titulli: string;
  qyteti: string;
  roli: "SWE" | "Asistent/PR" | "Tjetër";
  pershkrimi: string;
  aftesite: string[];
  kerkesat: KerkesatEPozites;
};

/** Ndryshon një pozitë timen me kërkesat (serveri hedh çdo fushë tjetër). */
export async function ruajPoziten(id: string, p: PozitaERuajtur): Promise<void> {
  const { error } = await supabase.rpc("ruaj_poziten", {
    p_id: id,
    p_titulli: p.titulli,
    p_qyteti: p.qyteti,
    p_roli: p.roli,
    p_pershkrimi: p.pershkrimi,
    p_aftesite: p.aftesite,
    p_kerkesat: p.kerkesat,
  });
  if (error) hidhGabimin(error);
}

/** Mbyll (true) ose rihap (false). Kthen a është aktive tani. */
export async function mbyllPoziten(id: string, mbyll: boolean): Promise<boolean> {
  const { data, error } = await supabase.rpc("mbyll_poziten", { p_id: id, p_mbyll: mbyll });
  if (error) hidhGabimin(error);
  return data === true;
}

/** "a, b, c" ose një për rresht → listë e pastër (pa bosh, pa dyfishime), me kufijtë e serverit. */
export function listaNgaTeksti(teksti: string, maks: number, gjatesia: number): string[] {
  const pare = new Set<string>();
  const lista: string[] = [];
  for (const pjesa of teksti.split(/[\n,;]+/)) {
    const v = pjesa.trim().replace(/\s+/g, " ").slice(0, gjatesia);
    const celesi = v.toLowerCase();
    if (!v || pare.has(celesi)) continue;
    pare.add(celesi);
    lista.push(v);
    if (lista.length >= maks) break;
  }
  return lista;
}

// ---------- Partneritetet (kompania) ----------

export type FtesaEPartneritetit = {
  qendra_id: string;
  emri: string;
  universiteti: string | null;
  gjendja: "ftuar" | "pranuar" | "refuzuar";
  krijuar_me: string;
};

export async function partneritetetEMia(): Promise<FtesaEPartneritetit[]> {
  const { data, error } = await supabase.rpc("partneritetet_e_mia");
  if (error) hidhGabimin(error);
  return (Array.isArray(data) ? data : []) as FtesaEPartneritetit[];
}

export async function pergjigjuPartneritetit(qendraId: string, pranon: boolean): Promise<void> {
  const { error } = await supabase.rpc("pergjigju_partneritetit", { p_qendra_id: qendraId, p_pranon: pranon });
  if (error) hidhGabimin(error);
}
