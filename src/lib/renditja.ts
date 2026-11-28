// Renditja e kandidatëve anonimë për një pozitë (PP11 / bordi 61–62). Serveri i kthen tashmë të renditur; këtu renditja
// rillogaritet pas filtrave në ekran, me të njëjtat rregulla, dhe shpjegohet. Pa importe: testohet me node
// (tests/renditja.test.mjs).
//
// Rregullat, me radhë (një numër pa kontekst s'mjafton, AGENTS.md):
//   1. gatishmëria për këtë pozitë (%), më e larta lart;
//   2. nota e intervistës praktike për këtë pozitë (pa intervistë = poshtë atyre që kanë);
//   3. sa i freskët është kontrolli (këtë javë > këtë muaj > më herët);
//   4. kodi, që renditja të jetë e qëndrueshme mes rifreskimeve.

export type KovaEKohes = "kete_jave" | "kete_muaj" | "me_heret";

export type KandidatPerRenditje = {
  kodi: string;
  perqindja: number;
  intervista_nota: number | null;
  llogaritur_kur: KovaEKohes;
};

const FRESKIA: Record<KovaEKohes, number> = { kete_jave: 0, kete_muaj: 1, me_heret: 2 };

export function krahasoKandidatet(a: KandidatPerRenditje, b: KandidatPerRenditje): number {
  if (a.perqindja !== b.perqindja) return b.perqindja - a.perqindja;
  const na = a.intervista_nota ?? -1;
  const nb = b.intervista_nota ?? -1;
  if (na !== nb) return nb - na;
  const fa = FRESKIA[a.llogaritur_kur] ?? 3;
  const fb = FRESKIA[b.llogaritur_kur] ?? 3;
  if (fa !== fb) return fa - fb;
  return a.kodi < b.kodi ? -1 : a.kodi > b.kodi ? 1 : 0;
}

export type FiltratEKandidateve = {
  /** Gatishmëria minimale (0–100). */
  minPerqindja?: number;
  /** Vetëm ata me intervistë praktike për këtë pozitë. */
  meIntervisten?: boolean;
  /** Vetëm ata që s'janë ftuar ende. */
  paFtese?: boolean;
};

/** Filtron dhe rendit; s'e ndryshon listën hyrëse. */
export function renditKandidatet<K extends KandidatPerRenditje & { ftesa_id?: string | null }>(
  lista: readonly K[],
  filtrat: FiltratEKandidateve = {},
): K[] {
  return lista
    .filter((k) => (filtrat.minPerqindja === undefined ? true : k.perqindja >= filtrat.minPerqindja))
    .filter((k) => (filtrat.meIntervisten ? k.intervista_nota !== null : true))
    .filter((k) => (filtrat.paFtese ? !k.ftesa_id : true))
    .slice()
    .sort(krahasoKandidatet);
}

/** Pse ky kandidat është këtu, në një fjali (për lexuesin e ekranit dhe për kartën). */
export function arsyejaERenditjes(k: KandidatPerRenditje): string {
  const pjeset = [`${k.perqindja}% gati për këtë pozitë`];
  pjeset.push(k.intervista_nota !== null ? `intervista praktike ${k.intervista_nota}/100` : "pa intervistë praktike ende");
  pjeset.push(k.llogaritur_kur === "kete_jave" ? "kontrolli këtë javë" : k.llogaritur_kur === "kete_muaj" ? "kontrolli këtë muaj" : "kontroll më i vjetër");
  return pjeset.join(" · ");
}
