// Mikrofoni i intervistës me zë në iPhone: prek për të folur, prek për të ndaluar (expo-audio useAudioRecorder → WAV).
//
// Pse jo AudioStream si në Android (useRegjistruesi.ts): AudioStream vendos vetë sesionin `.record` + `.measurement` dhe
// punon mbi AVAudioEngine, që ndalet sapo dikush tjetër ndërron sesionin. Faqja e avatarit (WebKit) e ndërron gjatë
// përgjigjes, ndaj iPhone-i dërgonte 0,2–1,0 s (logjet e 30.11, sesioni-audio.ts). AVAudioRecorder hapet në playAndRecord
// (e njëjta kategori që i kërkon faqja gjatë regjistrimit) dhe vazhdon kur WebKit prek modin ose opsionet.
// Formati mbetet WAV PCM 16 kHz mono 16 bit (OPSIONET_E_REGJISTRIMIT_IOS), që serveri e lexon pa dekoder.
// Skedari WAV fshihet pasi dërgohet (ose kur anulohet): audio s'mbetet në telefon.
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  type RecordingOptions,
} from "expo-audio";
import { File, FileMode } from "expo-file-system";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSharedValue, type SharedValue } from "react-native-reanimated";

import { diagnozoZerin } from "./diagnostika";
import {
  BAJTE_PER_KOKEN,
  majaEMatur,
  rezultatiNgaKokaWav,
  sekondatNgaMadhesia,
  vendimiPasNdalimit,
  type RezultatiISkedarit,
} from "./regjistrimi-logjika";
import { vendosDebug } from "./zeri-debug";
import { amplitudaNgaDb, MODI_I_INTERVISTES, MODI_PAS_INTERVISTES, OPSIONET_E_REGJISTRIMIT_IOS } from "./sesioni-audio";

export const MAKS_SEKONDA_ZERI = 90;

export type Leja = "lejuar" | "pa_pyetur" | "bllokuar";

const OPSIONET: RecordingOptions = OPSIONET_E_REGJISTRIMIT_IOS;

/** Leja e mikrofonit pa e pyetur përdoruesin. */
export async function lexoLejen(): Promise<Leja> {
  const r = await getRecordingPermissionsAsync();
  if (r.granted) return "lejuar";
  return r.canAskAgain ? "pa_pyetur" : "bllokuar";
}

/** Dritarja e sistemit; thirret vetëm pasi ekrani e ka shpjeguar pse. */
export async function kerkoLejen(): Promise<boolean> {
  const r = await requestRecordingPermissionsAsync();
  return r.granted;
}

export const mbeshtetetZeri = true;

/** Fshin WAV-in e dërguar; dështimi s'ka rëndësi (cache-i pastrohet nga sistemi). */
export function fshiRegjistrimin(uri: string) {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // s'ka gjë
  }
}

/** Koka e WAV-it të ruajtur → madhësia e vërtetë e audios (pa copën "FLLR" të iOS-it). null = s'u lexua. */
function lexoSkedarin(uri: string): RezultatiISkedarit | null {
  try {
    const f = new File(uri);
    if (!f.exists) return null;
    const h = f.open(FileMode.ReadOnly);
    try {
      const madhesia = h.size ?? 0;
      return rezultatiNgaKokaWav(h.readBytesSync(Math.min(BAJTE_PER_KOKEN, madhesia)), madhesia);
    } finally {
      h.close();
    }
  } catch {
    return null;
  }
}

/** `maja`: niveli më i lartë (0–1) gjatë regjistrimit, për paralajmërimin e heshtjes; null = s'u mat. */
/** `sekondaOra`: sa zgjati regjistrimi sipas orës; `sekondaSkedari`: sa zë ka skedari (null = s'dihet). */
export type Regjistrimi = { uri: string; sekonda: number; maja: number | null; sekondaOra: number; sekondaSkedari: number | null };

export type Regjistruesi = {
  regjistron: boolean;
  /** Sekondat që nga fillimi (për numëruesin në ekran). */
  sekonda: number;
  /** 0–1, sa fort po flet (për unazën e mikrofonit). */
  niveli: SharedValue<number>;
  nis: () => Promise<void>;
  /** null kur regjistrimi ishte shumë i shkurtër (prekje aksidentale): skedari fshihet. */
  ndalo: () => Promise<Regjistrimi | null>;
  anulo: () => void;
};

export function useRegjistruesi(kurMbaronKoha: () => void): Regjistruesi {
  const recorder = useAudioRecorder(OPSIONET);
  const niveli = useSharedValue(0);
  const maja = useRef(0);
  const matjet = useRef(0); // sa matje erdhën: 0 = matja mungon (s'është heshtje)
  const [regjistron, setRegjistron] = useState(false);
  const [sekonda, setSekonda] = useState(0);
  const fillimi = useRef(0);
  const eRegjistron = useRef(false); // për pastrimin kur ekrani mbyllet gjatë regjistrimit
  const ora = useRef<ReturnType<typeof setInterval> | null>(null);
  const kurMbaron = useRef(kurMbaronKoha);
  useEffect(() => {
    kurMbaron.current = kurMbaronKoha;
  }, [kurMbaronKoha]);

  const ndalOren = useCallback(() => {
    if (ora.current) clearInterval(ora.current);
    ora.current = null;
  }, []);

  const nis = useCallback(async () => {
    // Moduli e lejon regjistrimin vetëm pas allowsRecording; prepare e hap sesionin në playAndRecord + altoparlanti.
    await setAudioModeAsync(MODI_I_INTERVISTES);
    await recorder.prepareToRecordAsync();
    recorder.record();
    fillimi.current = Date.now();
    maja.current = 0;
    matjet.current = 0;
    eRegjistron.current = true;
    setSekonda(0);
    setRegjistron(true);
    ndalOren();
    let sekondaEFundit = 0;
    ora.current = setInterval(() => {
      const s = (Date.now() - fillimi.current) / 1000;
      if (Math.floor(s) !== sekondaEFundit) {
        sekondaEFundit = Math.floor(s);
        setSekonda(sekondaEFundit);
      }
      const a = amplitudaNgaDb(recorder.getStatus().metering);
      if (a !== null) {
        matjet.current++;
        if (a > maja.current) maja.current = a;
        niveli.set(Math.min(1, a * 6));
      }
      if (s >= MAKS_SEKONDA_ZERI) {
        ndalOren();
        kurMbaron.current();
      }
    }, 100);
  }, [ndalOren, niveli, recorder]);

  const ndalo = useCallback(async (): Promise<Regjistrimi | null> => {
    ndalOren();
    eRegjistron.current = false;
    setRegjistron(false);
    niveli.set(0);
    const sekondatNgaOra = (Date.now() - fillimi.current) / 1000;
    const kohezgjatjaMs = recorder.getStatus().durationMillis;
    try {
      await recorder.stop();
    } catch (e) {
      console.warn("[zeri] recorder.stop dështoi", e instanceof Error ? e.message : e);
      diagnozoZerin("zeri_regjistrimi_bosh", "ruajtja");
      throw new Error("Regjistrimi s'u ruajt në telefon. Provo sërish, ose kalo te Shkruaj.");
    }
    const uri = recorder.uri;
    if (!uri) diagnozoZerin("zeri_regjistrimi_bosh", "pa_uri");
    if (!uri) throw new Error("Regjistrimi s'u ruajt në telefon. Provo sërish, ose kalo te Shkruaj.");
    const skedari = lexoSkedarin(uri);
    const r: RezultatiISkedarit = { ...skedari, duration: kohezgjatjaMs > 0 ? kohezgjatjaMs / 1000 : null };
    const vendimi = vendimiPasNdalimit(sekondatNgaOra, r);
    vendosDebug({
      ora: sekondatNgaOra.toFixed(1),
      skedari: r.size && r.sampleRate ? ((r.size - 44) / (r.sampleRate * 2)).toFixed(1) : null,
      rec: r.duration ? r.duration.toFixed(1) : null,
      majaDb: maja.current > 0 ? (20 * Math.log10(maja.current)).toFixed(0) : null,
      matje: matjet.current,
    });
    if (vendimi.lloji !== "dergo") {
      fshiRegjistrimin(uri);
      if (vendimi.lloji === "bosh") {
        diagnozoZerin("zeri_regjistrimi_bosh", "bosh");
        console.warn("[zeri] skedari bosh", { size: r.size, duration: r.duration, sampleRate: r.sampleRate, matjet: matjet.current });
        throw new Error("Mikrofoni s'dha zë. Kontrollo lejen e mikrofonit te Cilësimet dhe provo sërish.");
      }
      return null;
    }
    return {
      uri,
      sekonda: vendimi.sekonda,
      maja: majaEMatur(maja.current, matjet.current),
      sekondaOra: sekondatNgaOra,
      sekondaSkedari: skedari ? sekondatNgaMadhesia(r) : null,
    };
  }, [ndalOren, niveli, recorder]);

  const anulo = useCallback(() => {
    ndalOren();
    eRegjistron.current = false;
    setRegjistron(false);
    niveli.set(0);
    recorder
      .stop()
      .then(() => {
        if (recorder.uri) fshiRegjistrimin(recorder.uri);
      })
      .catch(() => {});
  }, [ndalOren, niveli, recorder]);

  // Del nga ekrani gjatë regjistrimit (Dil, Shkruaj): mikrofoni mbyllet dhe skedari WAV s'mbetet në telefon.
  useEffect(
    () => () => {
      ndalOren();
      if (eRegjistron.current) {
        eRegjistron.current = false;
        try {
          recorder
            .stop()
            .then(() => {
              if (recorder.uri) fshiRegjistrimin(recorder.uri);
            })
            .catch(() => {});
        } catch {
          // useAudioRecorder e ka liruar tashmë regjistruesin (ai e ndal vetë)
        }
      }
      setAudioModeAsync(MODI_PAS_INTERVISTES).catch(() => {});
    },
    [ndalOren, recorder],
  );

  return { regjistron, sekonda, niveli, nis, ndalo, anulo };
}
