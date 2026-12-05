// Ftesat, pipeline-i dhe biseda anonime për çdo ftesë (PP11 + plani 3). Ekranet thërrasin vetëm këto.
// Serveri: supabase/migrations/20261129110000_ftesat.sql. Asnjë përgjigje s'ka id-në e kërkuesit; biseda s'ka id
// të dërguesit, vetëm "ana". Kontaktet para zbulimit i refuzon serveri (kaKontakt këtu vetëm e tregon më shpejt).
import { faqjaEMesazheve, MADHESIA_E_FAQES, type CelesiIMesazhit } from "@/lib/bisedat-historia";
import { emriUnikIKanalit } from "@/lib/kanalet";
import { hidhGabimin } from "@/lib/organizata";
import { eshteFaze, type Ana, type Faza } from "@/lib/pipeline";
import type { KovaEKohes } from "@/lib/renditja";
import { lexoLlojinEFteses, type LlojiIFteses } from "@/lib/rolet-logjika";
import { supabase } from "@/lib/supabase";

export { bashkoMesazhet } from "@/lib/bisedat-historia";

// ---------- Kandidatët e një pozite (punëdhënësi) ----------

export type PermbledhjaECV = {
  nota: number;
  pervoja: number;
  projektet: number;
  gjuhet: string[];
  aftesite: string[];
};

export type KandidatIPozites = {
  puna_id: string;
  kodi: string;
  etiketa: string;
  perqindja: number;
  ke: string[];
  mungon: string[];
  burimi: "cv" | "intervista";
  llogaritur_kur: KovaEKohes;
  intervista_nota: number | null;
  intervista_nr: number;
  cv: PermbledhjaECV | null;
  certifikatat: string[];
  ftesa_id: string | null;
  faza: Faza | null;
};

const objekt = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const tekste = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const numer = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const tekstOseNull = (v: unknown): string | null => (typeof v === "string" ? v : null);

function lexoCV(v: unknown): PermbledhjaECV | null {
  if (!objekt(v) || numer(v.nota) === null) return null;
  return {
    nota: v.nota as number,
    pervoja: numer(v.pervoja) ?? 0,
    projektet: numer(v.projektet) ?? 0,
    gjuhet: tekste(v.gjuhet).slice(0, 6),
    aftesite: tekste(v.aftesite).slice(0, 8),
  };
}

function lexoKandidatin(r: unknown): KandidatIPozites | null {
  if (!objekt(r) || typeof r.kodi !== "string" || typeof r.puna_id !== "string" || typeof r.perqindja !== "number") return null;
  const kova = r.llogaritur_kur === "kete_jave" || r.llogaritur_kur === "kete_muaj" ? r.llogaritur_kur : "me_heret";
  return {
    puna_id: r.puna_id,
    kodi: r.kodi,
    etiketa: typeof r.etiketa === "string" ? r.etiketa : "Kandidati",
    perqindja: r.perqindja,
    ke: tekste(r.ke),
    mungon: tekste(r.mungon),
    burimi: r.burimi === "intervista" ? "intervista" : "cv",
    llogaritur_kur: kova,
    intervista_nota: numer(r.intervista_nota),
    intervista_nr: numer(r.intervista_nr) ?? 0,
    cv: lexoCV(r.cv),
    certifikatat: tekste(r.certifikatat),
    ftesa_id: tekstOseNull(r.ftesa_id),
    faza: eshteFaze(r.faza) ? r.faza : null,
  };
}

export async function merrKandidatetEPozites(punaId: string): Promise<KandidatIPozites[]> {
  const { data, error } = await supabase.rpc("kandidatet_e_pozites", { p_puna_id: punaId });
  if (error) hidhGabimin(error);
  return (Array.isArray(data) ? data : []).map(lexoKandidatin).filter((k): k is KandidatIPozites => k !== null);
}

export type { LlojiIFteses } from "@/lib/rolet-logjika";

/** Fton një kandidat anonim (nga kodi i listës). Kthen id-në e ftesës. */
export async function ftoKandidatin(punaId: string, kodi: string, lloji: LlojiIFteses, mesazhi: string): Promise<string> {
  const { data, error } = await supabase.rpc("fto_kandidatin", {
    p_puna_id: punaId,
    p_kodi: kodi,
    p_lloji: lloji,
    p_mesazhi: mesazhi.trim() || null,
  });
  if (error) hidhGabimin(error);
  return String(data);
}

// ---------- Listat ----------

type FushatEPerbashketa = {
  id: string;
  puna_id: string;
  titulli: string;
  pseudonimi: string;
  lloji: LlojiIFteses;
  faza: Faza;
  refuzoi: Ana | null;
  zbuluar: boolean;
  bllokuar: boolean;
  mesazhi_fundit: string | null;
  mesazhi_fundit_me: string;
  te_palexuara: boolean;
  krijuar_me: string;
};

export type FtesaEPunedhenesit = FushatEPerbashketa & { kodi: string; emri: string | null };
export type FtesaIme = FushatEPerbashketa & { kompania: string; qyteti: string; kompania_verifikuar: boolean };

function lexoFtesen(r: unknown): FushatEPerbashketa | null {
  if (!objekt(r) || typeof r.id !== "string" || !eshteFaze(r.faza)) return null;
  return {
    id: r.id,
    puna_id: String(r.puna_id ?? ""),
    titulli: String(r.titulli ?? "Pozita"),
    pseudonimi: String(r.pseudonimi ?? "Kandidati"),
    lloji: lexoLlojinEFteses(r.lloji),
    faza: r.faza,
    refuzoi: r.refuzoi === "kandidati" || r.refuzoi === "punedhenesi" ? r.refuzoi : null,
    zbuluar: r.zbuluar === true,
    bllokuar: r.bllokuar === true,
    mesazhi_fundit: tekstOseNull(r.mesazhi_fundit),
    mesazhi_fundit_me: String(r.mesazhi_fundit_me ?? r.krijuar_me ?? ""),
    te_palexuara: r.te_palexuara === true,
    krijuar_me: String(r.krijuar_me ?? ""),
  };
}

export async function ftesatEPunedhenesit(punaId?: string): Promise<FtesaEPunedhenesit[]> {
  const { data, error } = await supabase.rpc("ftesat_e_punedhenesit", punaId ? { p_puna_id: punaId } : {});
  if (error) hidhGabimin(error);
  return (Array.isArray(data) ? data : []).flatMap((r) => {
    const f = lexoFtesen(r);
    return f ? [{ ...f, kodi: String((r as Record<string, unknown>).kodi ?? ""), emri: tekstOseNull((r as Record<string, unknown>).emri) }] : [];
  });
}

export async function ftesatEMia(): Promise<FtesaIme[]> {
  const { data, error } = await supabase.rpc("ftesat_e_mia");
  if (error) hidhGabimin(error);
  return (Array.isArray(data) ? data : []).flatMap((r) => {
    const f = lexoFtesen(r);
    if (!f) return [];
    const o = r as Record<string, unknown>;
    return [{ ...f, kompania: String(o.kompania ?? ""), qyteti: String(o.qyteti ?? ""), kompania_verifikuar: o.kompania_verifikuar === true }];
  });
}

/** Sa ftesa kanë diçka të re për mua. Shenja pranon 0 si rezervë, njoftimi kërkon lexim të vlefshëm. */
export async function numriIFtesaveTeReja({ raportoGabimin = false } = {}): Promise<number> {
  const { data, error } = await supabase.rpc("numri_i_ftesave_te_reja");
  if (error) {
    if (raportoGabimin) hidhGabimin(error);
    return 0;
  }
  if (typeof data === "number" && Number.isSafeInteger(data) && data >= 0) return data;
  if (raportoGabimin) throw new Error("Numri i ftesave nuk u lexua.");
  return 0;
}

// ---------- Një ftesë ----------

export type ProfiliAnonim = { perqindja: number; ke: string[]; mungon: string[]; intervista_nota: number | null };
export type Identiteti = { emri: string | null; email: string | null; telefoni: string | null; ndare_me: string };

export type FtesaEDetajuar = {
  id: string;
  ana: Ana;
  puna_id: string;
  titulli: string;
  kompania: string;
  qyteti: string;
  kompania_verifikuar: boolean;
  pozita_aktive: boolean;
  pseudonimi: string;
  kodi: string | null;
  lloji: LlojiIFteses;
  faza: Faza;
  refuzoi: Ana | null;
  zbuluar: boolean;
  bllokuar: boolean;
  kalimet: Faza[];
  profili: ProfiliAnonim | null;
  identiteti: Identiteti | null;
};

export async function ftesaEDetajuar(id: string): Promise<FtesaEDetajuar> {
  const { data, error } = await supabase.rpc("ftesa_e_detajuar", { p_id: id });
  if (error) hidhGabimin(error);
  const r = objekt(data) ? data : {};
  const p = objekt(r.profili) ? r.profili : null;
  const i = objekt(r.identiteti) ? r.identiteti : null;
  return {
    id: String(r.id ?? id),
    ana: r.ana === "punedhenesi" ? "punedhenesi" : "kandidati",
    puna_id: String(r.puna_id ?? ""),
    titulli: String(r.titulli ?? "Pozita"),
    kompania: String(r.kompania ?? ""),
    qyteti: String(r.qyteti ?? ""),
    kompania_verifikuar: r.kompania_verifikuar === true,
    pozita_aktive: r.pozita_aktive !== false,
    pseudonimi: String(r.pseudonimi ?? "Kandidati"),
    kodi: tekstOseNull(r.kodi),
    lloji: lexoLlojinEFteses(r.lloji),
    faza: eshteFaze(r.faza) ? r.faza : "ftuar",
    refuzoi: r.refuzoi === "kandidati" || r.refuzoi === "punedhenesi" ? r.refuzoi : null,
    zbuluar: r.zbuluar === true,
    bllokuar: r.bllokuar === true,
    kalimet: tekste(r.kalimet).filter(eshteFaze),
    profili: p && typeof p.perqindja === "number"
      ? { perqindja: p.perqindja, ke: tekste(p.ke), mungon: tekste(p.mungon), intervista_nota: numer(p.intervista_nota) }
      : null,
    identiteti: i
      ? { emri: tekstOseNull(i.emri), email: tekstOseNull(i.email), telefoni: tekstOseNull(i.telefoni), ndare_me: String(i.ndare_me ?? "") }
      : null,
  };
}

export async function ndryshoFazen(id: string, faza: Faza): Promise<Faza> {
  const { data, error } = await supabase.rpc("ndrysho_fazen", { p_id: id, p_faza: faza });
  if (error) hidhGabimin(error);
  return eshteFaze(data) ? data : faza;
}

export async function zbuloIdentitetin(id: string, zgjedhjet: { emri: boolean; email: boolean; telefoni: string }): Promise<void> {
  const { error } = await supabase.rpc("zbulo_identitetin", {
    p_id: id,
    p_emri: zgjedhjet.emri,
    p_email: zgjedhjet.email,
    p_telefoni: zgjedhjet.telefoni.trim() || null,
  });
  if (error) hidhGabimin(error);
}

export async function shenojeLexuar(id: string): Promise<void> {
  await supabase.rpc("shenoje_lexuar", { p_id: id });
}

export const ARSYET_E_RAPORTIMIT = [
  ["ngacmim", "Ngacmim ose fyerje"],
  ["kontakt_para_zbulimit", "Kërkon kontakt para zbulimit"],
  ["diskriminim", "Pyetje diskriminuese (mosha, gjinia, feja…)"],
  ["mashtrim", "Mashtrim ose ofertë e rreme"],
  ["spam", "Spam"],
  ["tjeter", "Tjetër"],
] as const;
export type ArsyejaERaportimit = (typeof ARSYET_E_RAPORTIMIT)[number][0];

export async function raportoFtesen(id: string, arsyeja: ArsyejaERaportimit, shenimi: string): Promise<void> {
  const { error } = await supabase.rpc("raporto_ftesen", { p_id: id, p_arsyeja: arsyeja, p_shenimi: shenimi.trim() || null });
  if (error) hidhGabimin(error);
}

export async function bllokoFtesen(id: string): Promise<void> {
  const { error } = await supabase.rpc("blloko_ftesen", { p_id: id });
  if (error) hidhGabimin(error);
}

// ---------- Mesazhet ----------

export type Mesazhi = {
  id: string;
  ftesa_id: string;
  ana: Ana | "sistemi";
  teksti: string;
  klienti_id: string | null;
  krijuar_me: string;
};

function lexoMesazhin(r: unknown): Mesazhi | null {
  if (!objekt(r) || typeof r.id !== "string" || typeof r.teksti !== "string") return null;
  const ana = r.ana === "kandidati" || r.ana === "punedhenesi" ? r.ana : "sistemi";
  return { id: r.id, ftesa_id: String(r.ftesa_id ?? ""), ana, teksti: r.teksti, klienti_id: tekstOseNull(r.klienti_id), krijuar_me: String(r.krijuar_me ?? "") };
}

/** Faqja më e re, ose mesazhet para një çelësi të përbërë nga data dhe ID-ja. */
export async function mesazhetEFteses(id: string, para?: CelesiIMesazhit) {
  const kerkesa = supabase.from("ftesa_mesazhet")
    .select("id, ftesa_id, ana, teksti, klienti_id, krijuar_me")
    .eq("ftesa_id", id);
  if (para) {
    const { id: mesazhi, krijuar_me: data } = para;
    if (!/^[0-9a-f-]{36}$/i.test(mesazhi) || !/^[0-9T:.+Z-]+$/.test(data) || !Number.isFinite(Date.parse(data))) {
      throw new Error("S’u lexua faqja e mëparshme e bisedës.");
    }
    kerkesa.or("krijuar_me.lt." + data + ",and(krijuar_me.eq." + data + ",id.lt." + mesazhi + ")");
  }
  const { data, error } = await kerkesa
    .order("krijuar_me", { ascending: false })
    .order("id", { ascending: false })
    .limit(MADHESIA_E_FAQES + 1);
  if (error) hidhGabimin(error);
  return faqjaEMesazheve((data ?? []).map(lexoMesazhin).filter((m): m is Mesazhi => m !== null));
}

export type GabimiIDergimit = "kontakt" | "pauze" | "kufiri" | "pret" | "mbyllur";
export type RezultatiIDergimit = { ok: true; mesazhi: Mesazhi } | { ok: false; gabimi: GabimiIDergimit };

export const TEKSTET_E_DERGIMIT: Record<Exclude<GabimiIDergimit, "kontakt">, string> = {
  pauze: "Shumë përpjekje me kontakte. Prit 10 minuta para se të dërgosh sërish.",
  kufiri: "Ke dërguar shumë mesazhe njëherësh. Prit pak dhe provo përsëri.",
  pret: "Biseda hapet pasi kandidati ta pranojë ftesën.",
  mbyllur: "Kjo bisedë është mbyllur.",
};

export async function dergoMesazhin(id: string, teksti: string, klientiId: string): Promise<RezultatiIDergimit> {
  const { data, error } = await supabase.rpc("dergo_mesazhin", { p_id: id, p_teksti: teksti, p_klienti_id: klientiId });
  if (error) hidhGabimin(error);
  const r = objekt(data) ? data : {};
  if (r.ok === true) {
    const m = lexoMesazhin(r.mesazhi);
    if (m) return { ok: true, mesazhi: m };
  }
  const g = r.gabimi;
  return { ok: false, gabimi: g === "kontakt" || g === "pauze" || g === "kufiri" || g === "pret" ? g : "mbyllur" };
}

/** Mesazhet e reja në kohë reale (RLS: vetëm të dy anët). Kthen funksionin për t'u shkëputur. Vetëm INSERT. */
export function degjoMesazhet(id: string, kurVjen: (m: Mesazhi) => void): () => void {
  const kanali = supabase
    .channel(emriUnikIKanalit("ftesa:" + id))
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "ftesa_mesazhet", filter: `ftesa_id=eq.${id}` }, (ngjarja) => {
      const m = lexoMesazhin(ngjarja.new);
      if (m) kurVjen(m);
    })
    .subscribe();
  return () => {
    supabase.removeChannel(kanali);
  };
}
