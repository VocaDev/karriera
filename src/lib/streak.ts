// Streak-u i vërtetë (WP15): sa ditë rresht ka pasur praktikë reale (një kartë praktike e shënuar ose një intervistë
// e mbyllur). Pa pikë dhe pa numra të shpikur. Një ditë e humbur e kthen në 0.
// Dita = "YYYY-MM-DD" sipas orës së telefonit. Ky skedar s'ka importe, që ta testojmë me node (tests/streak.test.mjs).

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
  const combined = [...new Set([dita, ...ditet])];
  combined.sort((a, b) => b.localeCompare(a));
  return combined.slice(0, maks);
}

// ---------- Ritmi javor (UX #4, 29.11): 3 ditë praktikë në javë, pa rivendosje ----------
// Zëvendëson serinë ditore në Kre. Përdor të njëjtat ditë të ruajtura (streak-ruajtja + historiku i intervistave), prandaj
// s'ka asgjë për të migruar: ditët e vjetra numërohen menjëherë në javët e tyre. Java nis të hënën.

export const OBJEKTIVI_JAVOR = 3;

/** E hëna e javës së një date, si "YYYY-MM-DD". */
export function eHenaEJaves(data: Date): Dita {
  const d = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  const ndryshimi = (d.getDay() + 6) % 7; // e hënë = 0 … e diel = 6
  d.setDate(d.getDate() - ndryshimi);
  return ditaLokale(d);
}

function ditetSipasJaves(ditet: readonly Dita[]): Map<Dita, Set<Dita>> {
  const m = new Map<Dita, Set<Dita>>();
  for (const d of ditet) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    const java = eHenaEJaves(new Date(`${d}T00:00:00`));
    const s = m.get(java) ?? new Set<Dita>();
    s.add(d);
    m.set(java, s);
  }
  return m;
}

export type JavaJote = {
  /** Ditë të ndryshme me praktikë këtë javë (mund të jetë mbi 3). */
  bere: number;
  /** Java u mbyll (≥ 3 ditë). */
  mbyllur: boolean;
  /** Javë rresht me ≥ 3 ditë: java e tanishme numërohet vetëm kur është mbyllur. */
  javeRresht: number;
  /** Sa ditë kanë mbetur në javë, përfshi sot (e hënë 7 … e diel 1). */
  diteTeMbetura: number;
};

export function javaJote(ditet: readonly Dita[], sot: Date): JavaJote {
  const sipasJaves = ditetSipasJaves(ditet);
  const kjoJave = eHenaEJaves(sot);
  const bere = sipasJaves.get(kjoJave)?.size ?? 0;
  const mbyllur = bere >= OBJEKTIVI_JAVOR;
  let javeRresht = 0;
  const java = new Date(`${kjoJave}T00:00:00`);
  if (!mbyllur) java.setDate(java.getDate() - 7); // java e tanishme s'ka mbaruar: s'e prish vargun
  while ((sipasJaves.get(ditaLokale(java))?.size ?? 0) >= OBJEKTIVI_JAVOR) {
    javeRresht++;
    java.setDate(java.getDate() - 7);
  }
  return { bere, mbyllur, javeRresht, diteTeMbetura: 7 - ((sot.getDay() + 6) % 7) };
}

/** Teksti i kartës "Java jote", me zërin e trajnerit: pa faj, pa nxitim; "mbetet" vetëm nga e enjtja. */
export function tekstiIJaves(j: JavaJote, sot: Date): { titulli: string; shenimi: string } {
  const titulli = `Java jote · ${Math.min(j.bere, OBJEKTIVI_JAVOR)} nga ${OBJEKTIVI_JAVOR} ditë`;
  const rresht = j.javeRresht > 1 ? ` ${j.javeRresht} javë rresht.` : "";
  if (j.mbyllur) return { titulli, shenimi: `E mbylle javën. Shihemi të hënën.${rresht}` };
  if (j.bere === 0 && j.diteTeMbetura >= 4) return { titulli, shenimi: "Fillo javën: 3 ditë praktikë, 5 minuta secila." };
  const mbeten = OBJEKTIVI_JAVOR - j.bere;
  const ditaEJaves = (sot.getDay() + 6) % 7; // 3 = e enjte
  if (ditaEJaves >= 3 && mbeten <= j.diteTeMbetura) {
    return { titulli, shenimi: `Edhe ${mbeten} ditë praktikë këtë javë. 5 minuta mjaftojnë.` };
  }
  return { titulli, shenimi: "Çdo ditë me praktikë numëron. Një ditë e humbur s'prish asgjë." };
}
