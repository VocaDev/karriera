// ⭐ Punët e ruajtura. RLS-i kufizon të dhënat te përdoruesi i kyçur.
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { supabase } from "@/lib/supabase";

/** Id-të e punëve që kam ruajtur. */
export async function listoTeRuajturat(): Promise<Set<string>> {
  const { data, error } = await supabase.from("punet_e_ruajtura").select("puna_id");
  if (error) throw new Error(mesazhiIGabimit(error));
  return new Set((data ?? []).map((r: { puna_id: string }) => r.puna_id));
}

export async function ruajPunen(punaId: string): Promise<void> {
  const { error } = await supabase.from("punet_e_ruajtura").insert({ puna_id: punaId });
  if (error && error.code !== "23505") throw new Error(mesazhiIGabimit(error));
}

export async function hiqeNgaTeRuajturat(punaId: string): Promise<void> {
  const { error } = await supabase.from("punet_e_ruajtura").delete().eq("puna_id", punaId);
  if (error) throw new Error(mesazhiIGabimit(error));
}

export type PunaERuajtur = {
  puna_id: string;
  ruajtur_me: string;
  titulli: string;
  kompania: string;
  qyteti: string;
  afati: string | null;
};

/** Të ruajturat e mia me të dhënat e punës. Përfshin edhe punët me afat të kaluar. */
export async function listoTeRuajturatMePune(): Promise<PunaERuajtur[]> {
  const { data, error } = await supabase
    .from("punet_e_ruajtura")
    .select("puna_id, ruajtur_me, punet(titulli, kompania, qyteti, afati)")
    .order("ruajtur_me", { ascending: false });

  if (error) throw new Error(mesazhiIGabimit(error));

  type Rreshti = {
    puna_id: string;
    ruajtur_me: string;
    punet: {
      titulli: string;
      kompania: string;
      qyteti: string;
      afati: string | null;
    } | null;
  };

  const lista = ((data ?? []) as unknown as Rreshti[])
    .filter((r) => r.punet !== null)
    .map((r) => ({
      puna_id: r.puna_id,
      ruajtur_me: r.ruajtur_me,
      ...r.punet!,
    }));

  // Afati më i afërt lart; punët pa afat në fund.
  return lista.sort((a, b) => {
    if (a.afati === null) return b.afati === null ? 0 : 1;
    if (b.afati === null) return -1;
    return a.afati.localeCompare(b.afati);
  });
}
