// Vendimi pas ndalimit të mikrofonit (bug-u i iPhone-it, 30.11: asnjë përgjigje s'u dërgua, gjithmonë "Shumë shkurt").
// Në iOS `stopFileRecordingAsync().duration` = kuadrot e shkruara / shkalla; kur konvertuesi 48→16 kHz s'shkruan kuadro
// (ose shkruan me vonesë), del 0 edhe pse kandidati foli. Prandaj kohëzgjatja merret nga disa burime dhe regjistrimi
// bllokohet vetëm kur është provueshëm bosh ose një prekje aksidentale. Heshtjen e vërtetë e kap serveri (`pa_ze`).
// I pastër, pa importe: testet e node-it e lexojnë drejtpërdrejt (tests/intervista-regjistrimi.test.mjs).

/** Nën këtë kohë (sekonda), me të gjitha matjet dakord, prekja ishte aksidentale. */
export const MIN_SEKONDA_ZERI = 0.5;

/** Koka e skedarit WAV (RIFF + fmt + data) që shkruan expo-audio. */
export const KOKA_WAV = 44;

/** Çka kthen `stopFileRecordingAsync()` (fushat mund të mungojnë ose të jenë 0 në disa pajisje). */
export type RezultatiISkedarit = {
  duration?: number | null;
  size?: number | null;
  sampleRate?: number | null;
  channels?: number | null;
  encoding?: string | null;
};

const numerIVlefshem = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

/** Sekondat nga madhësia e skedarit: (madhësia − koka WAV) / (shkalla × kanalet × bajtet për mostër). null = s'dihet. */
export function sekondatNgaMadhesia(r: RezultatiISkedarit | null | undefined): number | null {
  if (!r || !numerIVlefshem(r.size) || !numerIVlefshem(r.sampleRate)) return null;
  const kanalet = numerIVlefshem(r.channels) ? r.channels : 1;
  const bajte = r.encoding === "float32" ? 4 : 2;
  const te_dhena = r.size - KOKA_WAV;
  if (te_dhena <= 0) return 0;
  return te_dhena / (r.sampleRate * kanalet * bajte);
}

/**
 * Kohëzgjatja më e mirë e njohur: skedari (madhësia), pastaj `duration` e stream-it, pastaj ora e app-it.
 * Merret maksimumi i matjeve të vlefshme: një burim që thotë 0 s'e mohon zërin që e mati një tjetër.
 */
export function kohezgjatja(sekondatNgaOra: number, r: RezultatiISkedarit | null | undefined): number {
  const matjet = [sekondatNgaMadhesia(r), r?.duration ?? null, sekondatNgaOra].filter(numerIVlefshem);
  return matjet.length ? Math.max(...matjet) : 0;
}

/** A është skedari provueshëm bosh: madhësia dihet dhe s'ka asnjë bajt audio pas kokës WAV. */
export function eshteSkedarBosh(r: RezultatiISkedarit | null | undefined): boolean {
  return !!r && typeof r.size === "number" && Number.isFinite(r.size) && r.size <= KOKA_WAV;
}

export type VendimiIRegjistrimit =
  | { lloji: "dergo"; sekonda: number }
  | { lloji: "shume_shkurt" }
  | { lloji: "bosh" };

/**
 * Dërgo, përveç kur: (a) skedari s'ka asnjë bajt audio (provueshëm bosh), ose (b) çdo matje thotë nën 0,5 s
 * (prekje aksidentale). Një `duration` 0 nga iOS me orën 3 s → dërgohet.
 */
export function vendimiPasNdalimit(sekondatNgaOra: number, r: RezultatiISkedarit | null | undefined): VendimiIRegjistrimit {
  if (eshteSkedarBosh(r)) return { lloji: "bosh" };
  const sekonda = kohezgjatja(sekondatNgaOra, r);
  if (sekonda < MIN_SEKONDA_ZERI) return { lloji: "shume_shkurt" };
  return { lloji: "dergo", sekonda };
}

/**
 * Maja e zërit për paralajmërimin "s'të dëgjova": null (= e panjohur, s'paralajmërojmë) kur s'erdhi asnjë bufer ose
 * vlera s'është numër 0–1. Kurrë "heshtje" nga një matje që mungon.
 */
export function majaEMatur(maja: number, bufera: number): number | null {
  if (bufera <= 0) return null;
  if (!Number.isFinite(maja) || maja < 0 || maja > 1) return null;
  return maja;
}
