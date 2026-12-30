// Njoftimet në app (zilja): leximi, numri i të palexuarave dhe "shëno si të lexuar". Tabela `njoftimet` (RLS: vetëm
// të miat), RPC `shenjo_te_lexuara(ids)` dhe `numri_i_njoftimeve()` vijnë nga dega e serverit claude/push-2911
// (migrimi 20261129140000_njoftimet.sql). Pa migrimin e aplikuar:
// lista bosh, numri 0, asnjë gabim në ekran.
import { eshtePaInternet } from "@/lib/gabimet-rrjeti";
import { PA_INTERNET_SHKURT } from "@/lib/mesazhet";
import { supabase } from "@/lib/supabase";

import { ngaRreshti, type Njoftimi } from "./njoftimet-logjika";

export * from "./njoftimet-logjika";

const FUSHAT = "id, lloji, titulli, teksti, lidhja, lexuar_me, krijuar_me";
const SA = 60;

/** Tabela ose funksioni s'janë ende në server (migrimi s'është aplikuar). */
const paServer = (code: string | undefined) => code === "42P01" || code === "PGRST205" || code === "42883" || code === "PGRST202";

/** Njoftimet e mia, më të rejat lart (deri në 60). */
export async function listoNjoftimet(vetemPaLexuar = false): Promise<Njoftimi[]> {
  const kerkesa = supabase.from("njoftimet").select(FUSHAT);
  if (vetemPaLexuar) kerkesa.is("lexuar_me", null);
  const { data, error } = await kerkesa.order("krijuar_me", { ascending: false }).limit(SA);
  if (error) {
    if (paServer(error.code)) return [];
    throw new Error(eshtePaInternet(error) ? PA_INTERNET_SHKURT : "S'u lexuan njoftimet. Provo përsëri pas pak.");
  }
  return (data ?? []).flatMap((r) => {
    const n = ngaRreshti(r as Record<string, unknown>);
    return n ? [n] : [];
  });
}

/** Sa njoftime s'i kam lexuar ende (për shenjën te zilja). */
export async function numriIPalexuarave(): Promise<number> {
  const { data, error } = await supabase.rpc("numri_i_njoftimeve");
  if (error) {
    if (paServer(error.code)) return 0;
    throw new Error("S'u lexua numri i njoftimeve.");
  }
  return typeof data === "number" && Number.isFinite(data) && data > 0 ? Math.floor(data) : 0;
}

/** Shënon si të lexuara: disa id, ose të gjitha kur `ids` mungon. */
export async function shenjoTeLexuara(ids?: readonly string[]): Promise<void> {
  const { error } = await supabase.rpc("shenjo_te_lexuara", ids ? { ids: [...ids] } : {});
  if (error && !paServer(error.code)) throw new Error("S'u shënuan si të lexuara. Provo sërish.");
}
