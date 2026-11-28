// Streak-u i vërtetë (WP15): sa ditë rresht ka pasur praktikë reale (një kartë praktike e shënuar ose një intervistë
// e mbyllur). Pa pikë dhe pa numra të shpikur. Një ditë e humbur e kthen në 0.
// Dita = "YYYY-MM-DD" sipas orës së telefonit. Ky skedar s'ka importe, që ta testojmë me node (tests/streak.test.mjs).
// 

export type Dita = string;

/** Data → "YYYY-MM-DD" sipas orës lokale (jo UTC). Muaji dhe dita me dy shifra. */
export function ditaLokale(data: Date): Dita {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
}

/**
 * Sa ditë rresht, duke numëruar mbrapsht nga sot. Nëse sot s'ka praktikë, por dje ka, vargu vazhdon nga dje
 * (dita e sotme s'ka mbaruar ende). Nëse as sot as dje: 0. Dyfishet, rendi dhe tekstet e pavlefshme s'kanë rëndësi.
 */
export function llogaritStreakun(ditet: readonly Dita[], sot: Date): number {
  const set = new Set(ditet.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)));
  const todayStr = ditaLokale(sot);
  let refDate: string;
  if (set.has(todayStr)) {
    refDate = todayStr;
  } else {
    const y = new Date(sot);
    y.setDate(y.getDate() - 1);
    refDate = ditaLokale(y);
  }
  let streak = 0;
  let current = refDate;
  while (set.has(current)) {
    streak++;
    const d = new Date(current + 'T00:00:00');
    d.setDate(d.getDate() - 1);
    current = ditaLokale(d);
  }
  return streak;
}

/** A ka praktikë sot? */
export function praktikoiSot(ditet: readonly Dita[], sot: Date): boolean {
  const todayStr = ditaLokale(sot);
  return ditet.some(d => d === todayStr);
}

/** Shton një ditë pa dyfishe; kthen listë të re, më e reja e para, të shumtën `maks` ditë (60), vetëm më të rejat. S'e ndryshon hyrjen. */
export function shtoDiten(ditet: readonly Dita[], dita: Dita, maks = 60): Dita[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dita)) return [...ditet];
  const withoutDup = ditet.filter(d => d !== dita);
  const combined = [dita, ...withoutDup];
  combined.sort((a, b) => b.localeCompare(a));
  return combined.slice(0, maks);
}
