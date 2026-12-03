// Fjalitë e momenteve të gatishmërisë (UX #2, #3, #12; 29.11): kur numri rritet, kur mbetet, kur bie, dhe numri i parë.
// Gjithmonë nga të dhënat e vërteta (delta, çka mungon); asnjë lavdërim i shpikur. I pastër: testet e node-it
// (tests/gati-momentet.test.mjs), pa importe vlerash.

const FJALET = ["", "Një", "Dy", "Tri", "Katër", "Pesë", "Gjashtë", "Shtatë", "Tetë", "Nëntë", "Dhjetë"];

const celes = (s: string) => s.trim().toLowerCase();

/**
 * Fjalia nën numër kur ka një kontroll të mëparshëm. Rritja: "+8 nga kjo intervistë. Je më afër." E njëjta: e thotë
 * dhe tregon ku humbën pikët. Rënia: kurrë një "−5" i zhveshur; emëron aftësinë që mungon (një e re kur e dimë
 * kontrollin e mëparshëm, përndryshe e para që mungon) dhe ku s'u gjet. null = s'ka me çka të krahasohet.
 */
export function fjaliaENdryshimit(p: {
  delta: number | null;
  burimi: "cv" | "intervista";
  /** true te Rezultatet e intervistës: rritja vjen nga kjo intervistë. */
  ngaIntervista?: boolean;
  mungon: readonly string[];
  /** Çka mungonte te kontrolli i mëparshëm, kur e dimë (p.sh. pas "Kontrollo përsëri"). */
  mungonMeParë?: readonly string[] | null;
  arsyeja?: string | null;
}): string | null {
  const { delta, mungon } = p;
  if (delta === null || !Number.isFinite(delta)) return null;
  if (delta > 0) return `+${delta} nga ${p.ngaIntervista ? "kjo intervistë" : "herë e kaluar"}. Je më afër.`;
  if (delta === 0) return mungon.length > 0 ? "E njëjta si herën e kaluar. Ja ku të humbën pikët." : "E njëjta si herën e kaluar.";
  const n = Math.abs(delta);
  const teVjetrat = p.mungonMeParë ? new Set(p.mungonMeParë.map(celes)) : null;
  const eRe = teVjetrat ? mungon.find((m) => !teVjetrat.has(celes(m))) : undefined;
  const aftesia = (eRe ?? mungon[0])?.trim();
  if (aftesia) {
    const ku = p.burimi === "intervista" ? "që s'u duk në intervistë" : "që s'e gjetëm te CV-ja";
    return `Ra ${n} pikë: kjo shpallje kërkon ${aftesia}, ${ku}.`;
  }
  const arsyeja = p.arsyeja?.trim();
  return arsyeja ? `Ra ${n} pikë nga herë e kaluar. ${arsyeja}` : `Ra ${n} pikë nga herë e kaluar.`;
}

/** "Numri yt i parë" (UX #3): "54 % gati për Recepsioniste. Ke 5 nga 8 kërkesa. Tri të tjerat mbyllen, dhe të tregojmë si." */
export function fjaliaENumritTePare(p: { perqindja: number; titulli: string; ke: number; mungon: number }): string {
  const gjithsej = p.ke + p.mungon;
  const koka = `${p.perqindja} % gati për ${p.titulli.trim()}.`;
  const sa = gjithsej > 0 ? ` Ke ${p.ke} nga ${gjithsej} kërkesa.` : "";
  if (p.mungon <= 0) return `${koka}${sa} S'të mungon asgjë thelbësore.`;
  const tjerat =
    p.mungon === 1 ? "Një tjetër mbyllet" : `${FJALET[p.mungon] ?? String(p.mungon)} të tjerat mbyllen`;
  return `${koka}${sa} ${tjerat}, dhe të tregojmë si.`;
}

/** A shfaqet "Numri yt i parë": rezultat i sapollogaritur, asnjë kontroll tjetër në llogari, dhe flamuri s'është vënë. */
export function eshteNumriIPare(p: { iRi: boolean; punetMeRezultat: number; historiaEPunes: number; shfaqurMeParë: boolean }): boolean {
  return p.iRi && !p.shfaqurMeParë && p.punetMeRezultat <= 1 && p.historiaEPunes <= 1;
}

export type VeprimiKryesor =
  | { lloji: "cv"; teksti: string }
  | { lloji: "gati"; teksti: string }
  | { lloji: "intervista"; teksti: string }
  | { lloji: "meso"; teksti: string; aftesia: string }
  | { lloji: "apliko"; teksti: string };

/**
 * Butoni i zi i detajeve të punës = hapi tjetër i rrugës (CV → A jam gati? → Intervista → Mëso → Gati), i njëjti rregull
 * si te Kreu: 0 pa CV, 1 pa kontroll për këtë punë, 2 pa intervistë, 3 intervistë me mungesa pa mbuluar, 4 gati.
 * `aftesiaEPare` = mungesa e parë e rezultatit; pa të, hapi 3 bie te intervista.
 */
export function veprimiKryesorIPunes(p: { hapi: 0 | 1 | 2 | 3 | 4; aftesiaEPare: string | null }): VeprimiKryesor {
  switch (p.hapi) {
    case 0:
      return { lloji: "cv", teksti: "Ngarko CV-në" };
    case 1:
      return { lloji: "gati", teksti: "A jam gati për këtë?" };
    case 3: {
      const aftesia = p.aftesiaEPare?.trim();
      return aftesia ? { lloji: "meso", teksti: `Mëso: ${aftesia}`, aftesia } : { lloji: "intervista", teksti: "Praktiko intervistën" };
    }
    case 4:
      return { lloji: "apliko", teksti: "Apliko" };
    default:
      return { lloji: "intervista", teksti: "Praktiko intervistën" };
  }
}
