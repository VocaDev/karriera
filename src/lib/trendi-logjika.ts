// Trendi i gatishmërisë për një punë (UX #13, 29.11): titulli "Nga 48 % në 62 % në 3 javë" dhe pikat e grafikut.
// I pastër (testet e node-it). Të dhënat: kontrollet e vërteta të "A jam gati?" dhe intervistat (tabela gatishmeria).

export type PikaETrendit = { perqindja: number; krijuar_me: string };

/** Me radhë kohore (e vjetra e para), pa data të palexueshme dhe pa përqindje jashtë 0–100. */
export function renditKohore(xs: readonly PikaETrendit[]): PikaETrendit[] {
  return xs
    .filter((p) => Number.isFinite(p.perqindja) && p.perqindja >= 0 && p.perqindja <= 100 && !Number.isNaN(Date.parse(p.krijuar_me)))
    .sort((a, b) => Date.parse(a.krijuar_me) - Date.parse(b.krijuar_me));
}

/** "sot", "në 1 ditë", "në 5 ditë", "në 1 javë", "në 3 javë", "në 2 muaj". */
export function kohezgjatja(nga: string, deri: string): string {
  const dite = Math.round((Date.parse(deri) - Date.parse(nga)) / 86_400_000);
  if (dite <= 0) return "sot";
  if (dite < 7) return dite === 1 ? "në 1 ditë" : `në ${dite} ditë`;
  if (dite < 60) {
    const java = Math.round(dite / 7);
    return java === 1 ? "në 1 javë" : `në ${java} javë`;
  }
  return `në ${Math.round(dite / 30)} muaj`;
}

/** Titulli mbi grafik, nga e para te e fundit. null kur ka më pak se 2 pika (s'ka trend për të treguar). */
export function titulliITrendit(xs: readonly PikaETrendit[]): string | null {
  const r = renditKohore(xs);
  if (r.length < 2) return null;
  const a = r[0];
  const b = r[r.length - 1];
  if (a.perqindja === b.perqindja) return `E njëjtë: ${b.perqindja} % ${kohezgjatja(a.krijuar_me, b.krijuar_me)}`;
  return `Nga ${a.perqindja} % në ${b.perqindja} % ${kohezgjatja(a.krijuar_me, b.krijuar_me)}`;
}

/**
 * Pikat në ekran (x, y) për një grafik me gjerësi `w` dhe lartësi `h`, me hapësirë `p` anash. Boshti y: nga minimumi
 * te maksimumi me 10 pikë hapësirë, brenda 0–100, që një ndryshim i vogël të duket pa e zmadhuar në mënyrë mashtruese
 * (së paku 20 pikë lartësi). Boshti x sipas kohës; kur të gjitha janë në të njëjtin çast, sipas radhës.
 */
export function piketEGrafikut(xs: readonly PikaETrendit[], w: number, h: number, p = 8): { x: number; y: number; perqindja: number }[] {
  const r = renditKohore(xs);
  if (r.length === 0 || w <= 2 * p || h <= 2 * p) return [];
  const vlerat = r.map((x) => x.perqindja);
  let poshte = Math.max(0, Math.min(...vlerat) - 10);
  let lart = Math.min(100, Math.max(...vlerat) + 10);
  if (lart - poshte < 20) {
    const mes = (lart + poshte) / 2;
    poshte = Math.max(0, mes - 10);
    lart = Math.min(100, poshte + 20);
  }
  const t0 = Date.parse(r[0].krijuar_me);
  const t1 = Date.parse(r[r.length - 1].krijuar_me);
  const sipasKohes = t1 > t0;
  return r.map((x, i) => {
    const fx = r.length === 1 ? 1 : sipasKohes ? (Date.parse(x.krijuar_me) - t0) / (t1 - t0) : i / (r.length - 1);
    const fy = (x.perqindja - poshte) / (lart - poshte);
    return { x: p + fx * (w - 2 * p), y: h - p - fy * (h - 2 * p), perqindja: x.perqindja };
  });
}

const dyShifra = (n: number) => String(n).padStart(2, "0");

/**
 * Datat nën vijën e trendit: e para, e fundit dhe (me tri pika a më shumë) ajo e mesit, si "21.10", në orën e telefonit.
 * `index` është vendi i pikës te `renditKohore(xs)`, që etiketa të ulet nën pikën e vet.
 */
export function etiketatEDatave(xs: readonly PikaETrendit[]): { index: number; etiketa: string }[] {
  const r = renditKohore(xs);
  if (r.length === 0) return [];
  const dita = (iso: string) => {
    const d = new Date(iso);
    return `${dyShifra(d.getDate())}.${dyShifra(d.getMonth() + 1)}`;
  };
  const indekset = r.length === 1 ? [0] : r.length === 2 ? [0, 1] : [0, Math.floor((r.length - 1) / 2), r.length - 1];
  return indekset.map((index) => ({ index, etiketa: dita(r[index].krijuar_me) }));
}
