// "Raporto" për tekstin e AI-së (Google Play): dërgimi te raportimet_ai (RLS: vetëm të miat, pa update/delete)
// dhe kujtesa e teksteve të raportuara në këtë seancë, që lidhja të bëhet "U raportua".
import { useSyncExternalStore } from "react";

import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import {
  celesiIRaportit,
  kontrolloRaportin,
  mesazhiIRaportimit,
  type ArsyejaERaportit,
  type ObjektiIRaportit,
} from "@/lib/raportimet-logjika";
import { supabase } from "@/lib/supabase";

export { ARSYET, celesiIRaportit, type ArsyejaERaportit, type BurimiIRaportit, type ObjektiIRaportit } from "@/lib/raportimet-logjika";

const teRaportuara = new Set<string>();
const degjuesit = new Set<() => void>();
const degjo = (f: () => void) => {
  degjuesit.add(f);
  return () => {
    degjuesit.delete(f);
  };
};

/** A u raportua ky tekst që kur u hap app-i (vetëm në telefon; raportet e vjetra s'lexohen nga serveri). */
export function useURaportua(celesi: string): boolean {
  return useSyncExternalStore(
    degjo,
    () => teRaportuara.has(celesi),
    () => teRaportuara.has(celesi),
  );
}

/** Dërgon raportin. Hedh Error me mesazh në shqip (pa internet, kufiri ditor, sesioni, të dhëna që mungojnë). */
export async function dergoRaportin(objekti: ObjektiIRaportit, arsyeja: ArsyejaERaportit | null, shenimi: string): Promise<void> {
  const kontrolli = kontrolloRaportin(objekti, arsyeja, shenimi);
  if (!kontrolli.ok) throw new Error(kontrolli.gabimi);
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Hyr përsëri për ta dërguar raportin.");
  // Pa .select(): insert-i s'ka nevojë ta lexojë rreshtin mbrapsht.
  const { error } = await supabase.from("raportimet_ai").insert(kontrolli.rreshti);
  if (error) throw new Error(mesazhiIRaportimit(error) ?? mesazhiIGabimit(error));
  teRaportuara.add(celesiIRaportit(objekti));
  degjuesit.forEach((f) => f());
}
