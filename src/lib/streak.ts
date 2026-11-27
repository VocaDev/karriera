// Streak-u i vërtetë (WP15): sa ditë rresht ka pasur praktikë reale (një kartë praktike e shënuar ose një intervistë
// e mbyllur). Pa pikë dhe pa numra të shpikur. Një ditë e humbur e kthen në 0.
// Dita = "YYYY-MM-DD" sipas orës së telefonit. Ky skedar s'ka importe, që ta testojmë me node (tests/streak.test.mjs).
// TODO(S-01): plotëso katër funksionet sipas komenteve dhe testeve.

export type Dita = string;

/** Data → "YYYY-MM-DD" sipas orës lokale (jo UTC). Muaji dhe dita me dy shifra. */
export function ditaLokale(data: Date): Dita {
  throw new Error(`TODO(S-01) ${data.getTime()}`);
}

/**
 * Sa ditë rresht, duke numëruar mbrapsht nga sot. Nëse sot s'ka praktikë, por dje ka, vargu vazhdon nga dje
 * (dita e sotme s'ka mbaruar ende). Nëse as sot as dje: 0. Dyfishet, rendi dhe tekstet e pavlefshme s'kanë rëndësi.
 */
export function llogaritStreakun(ditet: readonly Dita[], sot: Date): number {
  throw new Error(`TODO(S-01) ${ditet.length} ${sot.getTime()}`);
}

/** A ka praktikë sot? */
export function praktikoiSot(ditet: readonly Dita[], sot: Date): boolean {
  throw new Error(`TODO(S-01) ${ditet.length} ${sot.getTime()}`);
}

/** Shton një ditë pa dyfishe; kthen listë të re, më e reja e para, të shumtën `maks` ditë (60), vetëm më të rejat. S'e ndryshon hyrjen. */
export function shtoDiten(ditet: readonly Dita[], dita: Dita, maks = 60): Dita[] {
  throw new Error(`TODO(S-01) ${ditet.length} ${dita} ${maks}`);
}
