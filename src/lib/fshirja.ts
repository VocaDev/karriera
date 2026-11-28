// Fshirja e llogarisë nga app-i (Edge Function `fshi-llogarine`). Serveri e merr id-në vetëm nga sesioni.
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from "@supabase/supabase-js";

import { pastroTeDhenatELokale } from "@/lib/hyrja";
import { PA_INTERNET_SHKURT } from "@/lib/mesazhet";
import { shenoDaljenVullnetare } from "@/lib/sesioni-skaduar";
import { supabase } from "@/lib/supabase";

const DESHTOI = "Llogaria s'u fshi. Provo përsëri.";
const JO_GATI = "Fshirja e llogarisë s'është e gatshme ende. Provo më vonë.";

async function mesazhiIFshirjes(error: unknown): Promise<string> {
  if (error instanceof FunctionsFetchError) return PA_INTERNET_SHKURT;
  if (error instanceof FunctionsRelayError) return DESHTOI;
  if (error instanceof FunctionsHttpError) {
    const pergjigja = error.context as Response;
    if (pergjigja.status === 404) return JO_GATI; // funksioni s'është vendosur ende te serveri
    const trupi: unknown = await pergjigja.json().catch(() => null);
    const teksti = trupi && typeof trupi === "object" ? (trupi as { error?: unknown }).error : null;
    if (typeof teksti === "string" && teksti) return teksti;
  }
  return DESHTOI;
}

/** Fshin llogarinë time përgjithmonë dhe pastron gjithçka në këtë telefon. Hedh Error me një fjali në shqip. */
export async function fshiLlogarine(): Promise<void> {
  const { data, error } = await supabase.functions.invoke("fshi-llogarine", { body: { konfirmo: "FSHIJE" } });
  if (error) throw new Error(await mesazhiIFshirjes(error));
  if (!(data && typeof data === "object" && (data as { fshire?: unknown }).fshire === true)) throw new Error(DESHTOI);

  // Llogaria s'ekziston më te serveri: dalja bëhet vetëm në këtë telefon, dhe s'është "sesion i mbaruar".
  shenoDaljenVullnetare();
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  await pastroTeDhenatELokale();
}
