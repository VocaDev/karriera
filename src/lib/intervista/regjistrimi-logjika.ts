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

/** Sa bajte lexohen nga fillimi i WAV-it për kokën: iOS (AVAudioRecorder) shton copën "FLLR" (~4 KB) para "data". */
export const BAJTE_PER_KOKEN = 8192;

const ascii4 = (b: Uint8Array, i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);

/**
 * Koka e një WAV-i (fillimi i skedarit) → rezultati i skedarit si e kthen AudioStream-i: `size` = 44 + bajtet e vërteta
 * të audios, që `sekondatNgaMadhesia` dhe `eshteSkedarBosh` të punojnë njësoj edhe me copa shtesë. null = s'është WAV.
 * `madhesiaESkedarit` kufizon "data"-n kur koka s'u përditësua (regjistrim i ndërprerë).
 */
export function rezultatiNgaKokaWav(koka: Uint8Array, madhesiaESkedarit: number): RezultatiISkedarit | null {
  if (koka.length < 12 || ascii4(koka, 0) !== "RIFF" || ascii4(koka, 8) !== "WAVE") return null;
  const v = new DataView(koka.buffer, koka.byteOffset, koka.byteLength);
  let shkalla = 0;
  let kanalet = 0;
  let bitet = 0;
  let formati = 0;
  let i = 12;
  while (i + 8 <= koka.length) {
    const id = ascii4(koka, i);
    const madhesia = v.getUint32(i + 4, true);
    const fillimi = i + 8;
    if (id === "fmt " && fillimi + 16 <= koka.length) {
      formati = v.getUint16(fillimi, true);
      kanalet = v.getUint16(fillimi + 2, true);
      shkalla = v.getUint32(fillimi + 4, true);
      bitet = v.getUint16(fillimi + 14, true);
    } else if (id === "data") {
      if (!shkalla || !kanalet) return null;
      const mbetur = Math.max(0, madhesiaESkedarit - fillimi);
      const audio = madhesia === 0 || madhesia === 0xffffffff ? mbetur : Math.min(madhesia, mbetur);
      return {
        size: KOKA_WAV + audio,
        sampleRate: shkalla,
        channels: kanalet,
        encoding: formati === 3 ? "float32" : bitet === 16 ? "int16" : `pcm${bitet}`,
      };
    }
    i = fillimi + madhesia + (madhesia % 2);
  }
  return null;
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
