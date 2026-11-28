// "Punët e mia" për gatishmërinë: të ruajturat + ato që kanë tashmë një rezultat "A jam gati?" (Genti, 28.11).
// E përbashkët për /gati dhe ndërruesin e kartës së rrugës te Kreu. I pastër: s'thërret serverin.

export type PunaEMia = {
  puna_id: string;
  titulli: string;
  kompania: string;
  perqindja: number | null;
  ruajtur: boolean;
};

type ERuajtur = { puna_id: string; titulli: string; kompania: string };
type MeRezultat = { puna_id: string; titulli: string; kompania: string; perqindja: number };

/**
 * Bashkon të ruajturat dhe punët me rezultat, pa dyfishe. Renditja: me rezultat (më e reja e para, si vjen), pastaj të
 * ruajturat pa kontroll (më e ruajtura së fundi e para).
 */
export function bashkoPunetEMia(
  ruajtura: readonly ERuajtur[],
  perqindjet: ReadonlyMap<string, number>,
  meRezultat: readonly MeRezultat[] = [],
): PunaEMia[] {
  const teRuajtura = new Set(ruajtura.map((r) => r.puna_id));
  const dalur = new Set<string>();
  const lista: PunaEMia[] = [];
  for (const k of meRezultat) {
    if (dalur.has(k.puna_id)) continue;
    dalur.add(k.puna_id);
    lista.push({ puna_id: k.puna_id, titulli: k.titulli, kompania: k.kompania, perqindja: k.perqindja, ruajtur: teRuajtura.has(k.puna_id) });
  }
  const meKontroll = ruajtura.filter((r) => perqindjet.has(r.puna_id) && !dalur.has(r.puna_id));
  const paKontroll = ruajtura.filter((r) => !perqindjet.has(r.puna_id) && !dalur.has(r.puna_id));
  for (const r of [...meKontroll, ...paKontroll]) {
    dalur.add(r.puna_id);
    lista.push({ puna_id: r.puna_id, titulli: r.titulli, kompania: r.kompania, perqindja: perqindjet.get(r.puna_id) ?? null, ruajtur: true });
  }
  return lista;
}
