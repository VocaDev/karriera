// Leximi dhe ruajtja e "Na trego për veten" (tabela profili_detajet, migrimi 20261128235000). RLS: vetëm pronari.
// Logjika e pastër (tipet, kontrolli, hapat) është te profili-detajet-logjika.ts.
import { useCallback, useEffect, useState } from "react";

import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { HYR_PERSERI } from "@/lib/mesazhet";
import { supabase } from "@/lib/supabase";

import { gabimetEProfilit, ngaRreshti, pastroProfilin, type ProfiliDetajet } from "./profili-detajet-logjika";

export * from "./profili-detajet-logjika";

const KOLONAT =
  "fushat, niveli, universiteti, fakulteti, viti, qyteti, remote, zhvendosje, llojet, aftesite, pikat_e_forta, gjuhet, prioritetet, paga_min, paga_max, linqet";

/** Profili im; `null` kur s'është plotësuar ende (ose tabela s'është hapur ende në server). */
export async function lexoProfiliDetajet(): Promise<ProfiliDetajet | null> {
  const { data, error } = await supabase.from("profili_detajet").select(KOLONAT).maybeSingle();
  if (error) {
    // Migrimi s'është aplikuar ende: si pa profil (app-i punon njësoj, pa përputhje).
    if (error.code === "42P01" || error.code === "PGRST205") return null;
    throw new Error(mesazhiIGabimit(error));
  }
  return data ? ngaRreshti(data as Record<string, unknown>) : null;
}

/** Ruan profilin (upsert i rreshtit tim). Hedh gabim me fjali shqip kur diçka s'është në rregull. */
export async function ruajProfiliDetajet(d: ProfiliDetajet): Promise<ProfiliDetajet> {
  const pastruar = pastroProfilin(d);
  const gabimet = gabimetEProfilit(pastruar);
  const iPari = Object.values(gabimet)[0];
  if (iPari) throw new Error(iPari);
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) throw new Error(HYR_PERSERI.cfare);
  const { data, error } = await supabase
    .from("profili_detajet")
    .upsert({ user_id: uid, ...pastruar }, { onConflict: "user_id" })
    .select(KOLONAT)
    .single();
  if (error) throw new Error(mesazhiIGabimit(error));
  return ngaRreshti(data as Record<string, unknown>);
}

/** Emri te `profiles` (RLS: vetëm rreshti im, grant-i lejon `emri`). Kthen emrin e ruajtur. */
export async function ndryshoEmrin(emri: string): Promise<string> {
  const i_ri = emri.trim().replace(/\s+/g, " ");
  if (i_ri.length < 2 || i_ri.length > 80) throw new Error("Emri ka 2 deri në 80 shenja.");
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) throw new Error(HYR_PERSERI.cfare);
  const { error } = await supabase.from("profiles").update({ emri: i_ri }).eq("id", uid);
  if (error) throw new Error(mesazhiIGabimit(error));
  return i_ri;
}

// Një kopje në kujtesë për gjithë app-in (Punët, Kreu, Profili): lexohet një herë, rifreskohet pas ruajtjes.
let kopja: { uid: string; profili: ProfiliDetajet | null } | null = null;
const degjuesit = new Set<() => void>();

export function vendosProfilinNeKujtese(uid: string, profili: ProfiliDetajet | null): void {
  kopja = { uid, profili };
  degjuesit.forEach((d) => d());
}

/** Profili i detajuar i përdoruesit (null = pa plotësuar / mysafir). Lexon një herë për llogari. */
export function useProfiliDetajet(uid: string | null): { profili: ProfiliDetajet | null; gati: boolean; rilexo: () => void } {
  const [, rifresko] = useState(0);
  const [deshtoi, setDeshtoi] = useState<string | null>(null); // uid-ja për të cilën leximi dështoi
  const rilexo = useCallback(() => {
    if (!uid) return;
    lexoProfiliDetajet()
      .then((p) => vendosProfilinNeKujtese(uid, p))
      .catch(() => {
        // pa internet: filtri dhe përputhja thjesht s'personalizohen; "gati" që ekrani të mos presë
        setDeshtoi(uid);
      });
  }, [uid]);
  useEffect(() => {
    const d = () => rifresko((n) => n + 1);
    degjuesit.add(d);
    return () => {
      degjuesit.delete(d);
    };
  }, []);
  useEffect(() => {
    if (uid && kopja?.uid !== uid) rilexo();
  }, [uid, rilexo]);
  const eKesaj = !!uid && kopja?.uid === uid;
  return { profili: eKesaj ? (kopja?.profili ?? null) : null, gati: !uid || eKesaj || deshtoi === uid, rilexo };
}

