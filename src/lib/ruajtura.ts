// Punët e ruajtura (punet_e_ruajtura). Gjendja e yjeve mbahet për llogari dhe RLS-i mbron rreshtat.
import { useSyncExternalStore } from "react";

import { ngjarje } from "@/lib/analitika";
import { paEmoji } from "@/lib/emoji";
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { gjePunen } from "@/lib/punet";
import { krijoRadheSipasCelesit } from "@/lib/radha-sipas-celesit";
import { krijoGjendjenERuajtjes } from "@/lib/ruajtura-logjika";
import { renditSipasAfatit } from "@/lib/ruajtura-renditja";
import { supabase } from "@/lib/supabase";

const gjendjet = new Map<string, ReturnType<typeof krijoGjendjenERuajtjes>>();
function gjendjaPer(uid: string) {
  const ekziston = gjendjet.get(uid);
  if (ekziston) return ekziston;
  const g = krijoGjendjenERuajtjes();
  gjendjet.set(uid, g);
  return g;
}

const paLlogari = krijoGjendjenERuajtjes();
export function useYjet(uid: string | null) {
  const g = uid ? gjendjaPer(uid) : paLlogari;
  return useSyncExternalStore(g.degjo, g.gjendja, g.gjendja);
}

const uidAktual = async () => (await supabase.auth.getSession()).data.session?.user.id ?? null;

/** Id-të e punëve që kam ruajtur. */
export async function listoTeRuajturat(uid?: string): Promise<Set<string>> {
  const pronari = uid ?? await uidAktual();
  if (!pronari) return new Set();
  const g = gjendjaPer(pronari);
  const leximi = g.filloLeximin();
  const { data, error } = await supabase.from("punet_e_ruajtura").select("puna_id").eq("pronari_id", pronari);
  if (error) throw new Error(mesazhiIGabimit(error));
  return g.mbaroLeximin(leximi, new Set((data ?? []).map((r: { puna_id: string }) => r.puna_id)));
}

const neRadhe = krijoRadheSipasCelesit();

export async function ndryshoYllin(uid: string, punaId: string, ruaje: boolean): Promise<boolean> {
  const g = gjendjaPer(uid);
  const versioni = g.filloShkrimin(punaId, ruaje);
  return neRadhe(uid + ":" + punaId, async () => {
    try {
      if (await uidAktual() !== uid) throw new Error("Hyr përsëri për ta ruajtur punën.");
      const tabela = supabase.from("punet_e_ruajtura");
      if (ruaje) {
        const { error } = await tabela.insert({ puna_id: punaId, pronari_id: uid });
        if (error && error.code !== "23505") throw new Error(mesazhiIGabimit(error));
        if (!error) ngjarje("puna_ruajtur");
      } else {
        const { error } = await tabela.delete().eq("pronari_id", uid).eq("puna_id", punaId);
        if (error) throw new Error(mesazhiIGabimit(error));
      }
      return g.mbaroShkrimin(punaId, versioni, ruaje, true);
    } catch (e) {
      if (g.mbaroShkrimin(punaId, versioni, ruaje, false)) throw e;
      return false;
    }
  });
}

export async function ruajPunen(punaId: string): Promise<void> {
  const uid = await uidAktual();
  if (!uid) throw new Error("Hyr përsëri për ta ruajtur punën.");
  await ndryshoYllin(uid, punaId, true);
}

export type PunaERuajtur = {
  puna_id: string;
  ruajtur_me: string;
  titulli: string;
  kompania: string;
  qyteti: string;
  afati: string | null; // YYYY-MM-DD
  aktive: boolean; // false = shpallja s'është më aktive te portali (shfaqet si e mbyllur, jo e fshehur)
};

/** Të ruajturat e mia me punën (ekrani "Punët e ruajtura", numri te Profili). RLS-i kthen vetëm yjet e mi. */
export async function listoTeRuajturatMePune(pronari?: string): Promise<PunaERuajtur[]> {
  const uid = pronari ?? await uidAktual();
  if (!uid) return [];
  const g = gjendjaPer(uid);
  const leximi = g.filloLeximin();
  const { data, error } = await supabase
    .from("punet_e_ruajtura")
    .select("puna_id, ruajtur_me, punet(titulli, kompania, qyteti, afati, aktive)")
    .eq("pronari_id", uid)
    .order("ruajtur_me", { ascending: false });
  if (error) throw new Error(mesazhiIGabimit(error));
  type Rreshti = { puna_id: string; ruajtur_me: string; punet: { titulli: string; kompania: string; qyteti: string; afati: string | null; aktive: boolean } | null };
  const rreshtat = (data ?? []) as unknown as Rreshti[];
  const ids = g.mbaroLeximin(leximi, new Set(rreshtat.map((r) => r.puna_id)));
  const ngaServeri = new Set(rreshtat.map((r) => r.puna_id));
  const shtuar = await Promise.all([...ids].filter((id) => !ngaServeri.has(id)).map(async (id) => {
    const puna = await gjePunen(id).catch(() => null);
    return puna ? { puna_id: id, ruajtur_me: new Date().toISOString(), titulli: puna.titulli, kompania: puna.kompania, qyteti: puna.qyteti, afati: puna.afati, aktive: puna.aktive } : null;
  }));
  const aktuale = g.gjendja().ids;
  const lista = [...shtuar.filter((r) => r !== null), ...rreshtat
    .filter((r) => r.punet !== null)
    .map((r) => ({ puna_id: r.puna_id, ruajtur_me: r.ruajtur_me, ...r.punet!, titulli: paEmoji(r.punet!.titulli) }))]
    .filter((r) => aktuale.has(r.puna_id));
  return renditSipasAfatit(lista, new Date());
}
