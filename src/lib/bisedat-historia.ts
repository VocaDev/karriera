export type CelesiIMesazhit = { id: string; krijuar_me: string };
export const MADHESIA_E_FAQES = 50;

export function faqjaEMesazheve<M extends CelesiIMesazhit>(rreshtat: M[]) {
  const mesazhet = rreshtat.slice(0, MADHESIA_E_FAQES);
  return { mesazhet, para: rreshtat.length > MADHESIA_E_FAQES ? mesazhet.at(-1) ?? null : null };
}

export function bashkoMesazhet<M extends CelesiIMesazhit>(teVjetrat: readonly M[], teRejat: readonly M[]): M[] {
  const harta = new Map<string, M>();
  for (const m of [...teVjetrat, ...teRejat]) harta.set(m.id, m);
  return [...harta.values()].sort((a, b) => {
    if (a.krijuar_me !== b.krijuar_me) return a.krijuar_me < b.krijuar_me ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
