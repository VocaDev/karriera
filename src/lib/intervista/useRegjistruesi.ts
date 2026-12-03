// Mikrofoni i intervistës me zë: prek për të folur, prek për të ndaluar (expo-audio, AudioStream → WAV).
//
// Pse AudioStream dhe jo useAudioRecorder: WAV PCM i pastër, që serveri e lexon, e mat dhe e rimostron vetë në 16 kHz
// pa dekoder (Groq pranon edhe M4A, por atëherë serveri s'e di kohëzgjatjen pa e dekoduar). AudioStream shkruan WAV
// në Android dhe iOS (docs v58).
// Kërkojmë 16 kHz mono int16 (iOS e konverton vetë); nëse pajisja jep tjetër shkallë, serveri e rimostron.
//
// Ky skedar është për Android. iPhone-i përdor useRegjistruesi.ios.ts (AVAudioRecorder): AudioStream atje ndalej sa
// herë faqja e avatarit ndërronte sesionin e audios (sesioni-audio.ts).
// Skedari WAV fshihet pasi dërgohet (ose kur anulohet): audio s'mbetet në telefon.
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioStream,
  type AudioStreamBuffer,
} from "expo-audio";
import { File } from "expo-file-system";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSharedValue, type SharedValue } from "react-native-reanimated";

import { diagnozoZerin } from "./diagnostika";
import { rmsEPcm } from "./heshtja";
import { MODI_I_INTERVISTES, MODI_PAS_INTERVISTES } from "./sesioni-audio";
import { majaEMatur, sekondatNgaMadhesia, vendimiPasNdalimit } from "./regjistrimi-logjika";

export const MAKS_SEKONDA_ZERI = 90;

export type Leja = "lejuar" | "pa_pyetur" | "bllokuar";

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

/** Vetëm kur del nga paneli i zërit: gjatë intervistës sesioni mbetet playAndRecord (sesioni-audio.ts). */
async function kthePlayback() {
  await setAudioModeAsync(MODI_PAS_INTERVISTES).catch(() => {});
}

/** `maja`: RMS-ja më e lartë (0–1) gjatë regjistrimit, për paralajmërimin e heshtjes; null = s'u mat. */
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
  const niveli = useSharedValue(0);
  const maja = useRef(0);
  const bufera = useRef(0); // sa bufera erdhën: 0 = matja mungon (s'është heshtje)
  const { stream } = useAudioStream({
    sampleRate: 16_000,
    channels: 1,
    encoding: "int16",
    onBuffer: (b: AudioStreamBuffer) => {
      if (!b.data || b.data.byteLength < 2) return;
      bufera.current++;
      const rms = rmsEPcm(new Int16Array(b.data, 0, Math.floor(b.data.byteLength / 2)));
      if (rms > maja.current) maja.current = rms;
      niveli.set(Math.min(1, rms * 6));
    },
  });
  const [regjistron, setRegjistron] = useState(false);
  const [sekonda, setSekonda] = useState(0);
  const fillimi = useRef(0);
  const eRegjistron = useRef(false); // per pastrimin kur ekrani mbyllet gjate regjistrimit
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
    // Para çdo regjistrimi: playAndRecord (idempotent; s'ndërrohet më pas ndalimit, që hyrja të mos pritet).
    await setAudioModeAsync(MODI_I_INTERVISTES);
    await stream.start();
    try {
      await stream.startFileRecordingAsync({ format: "wav", directory: "cache" });
    } catch (e) {
      stream.stop();
      throw e;
    }
    fillimi.current = Date.now();
    maja.current = 0;
    bufera.current = 0;
    eRegjistron.current = true;
    setSekonda(0);
    setRegjistron(true);
    ndalOren();
    ora.current = setInterval(() => {
      const s = (Date.now() - fillimi.current) / 1000;
      setSekonda(Math.floor(s));
      if (s >= MAKS_SEKONDA_ZERI) {
        ndalOren();
        kurMbaron.current();
      }
    }, 250);
  }, [ndalOren, stream]);

  const ndalo = useCallback(async (): Promise<Regjistrimi | null> => {
    ndalOren();
    eRegjistron.current = false;
    setRegjistron(false);
    niveli.set(0);
    const sekondatNgaOra = (Date.now() - fillimi.current) / 1000;
    let r: Awaited<ReturnType<typeof stream.stopFileRecordingAsync>> | null = null;
    try {
      r = await stream.stopFileRecordingAsync();
    } catch (e) {
      // Më parë ky gabim bëhej "Shumë shkurt" (bug-u i iPhone-it): tani thuhet çka ndodhi.
      console.warn("[zeri] stopFileRecordingAsync dështoi", e instanceof Error ? e.message : e);
      diagnozoZerin("zeri_regjistrimi_bosh", "ruajtja");
      throw new Error("Regjistrimi s'u ruajt në telefon. Provo sërish, ose kalo te Shkruaj.");
    } finally {
      // Skedari lexohet pasi stopFileRecordingAsync e mbylli dhe e shkarkoi (finish() në iOS); sesioni s'ndërrohet.
      stream.stop();
    }
    if (!r?.uri) diagnozoZerin("zeri_regjistrimi_bosh", "pa_uri");
    if (!r?.uri) throw new Error("Regjistrimi s'u ruajt në telefon. Provo sërish, ose kalo te Shkruaj.");
    // Kohëzgjatja nga skedari, stream-i dhe ora (iOS mund të kthejë duration 0); bllokohet vetëm kur është provueshëm bosh
    // ose një prekje aksidentale. Heshtjen e vërtetë e kap serveri (pa_ze).
    const vendimi = vendimiPasNdalimit(sekondatNgaOra, r);
    if (vendimi.lloji !== "dergo") {
      fshiRegjistrimin(r.uri);
      if (vendimi.lloji === "bosh") {
        diagnozoZerin("zeri_regjistrimi_bosh", "bosh");
        console.warn("[zeri] skedari bosh", { size: r.size, duration: r.duration, sampleRate: r.sampleRate, bufera: bufera.current });
        throw new Error("Mikrofoni s'dha zë. Kontrollo lejen e mikrofonit te Cilësimet dhe provo sërish.");
      }
      return null;
    }
    return {
      uri: r.uri,
      sekonda: vendimi.sekonda,
      maja: majaEMatur(maja.current, bufera.current),
      sekondaOra: sekondatNgaOra,
      sekondaSkedari: sekondatNgaMadhesia(r),
    };
  }, [ndalOren, niveli, stream]);

  const anulo = useCallback(() => {
    ndalOren();
    eRegjistron.current = false;
    setRegjistron(false);
    niveli.set(0);
    stream
      .stopFileRecordingAsync()
      .then((r) => fshiRegjistrimin(r.uri))
      .catch(() => {})
      .finally(() => {
        stream.stop();
      });
  }, [ndalOren, niveli, stream]);

  // Del nga ekrani gjatë regjistrimit: mikrofoni mbyllet.
  useEffect(
    () => () => {
      ndalOren();
      // Ekrani u mbyll gjatë regjistrimit (Dil, Shkruaj): skedari WAV s'duhet të mbetet në telefon.
      if (eRegjistron.current) {
        eRegjistron.current = false;
        stream
          .stopFileRecordingAsync()
          .then((r) => fshiRegjistrimin(r.uri))
          .catch(() => {});
      }
      try {
        stream.stop();
      } catch {
        // tashmë i ndalur
      }
      kthePlayback();
    },
    [ndalOren, stream],
  );

  return { regjistron, sekonda, niveli, nis, ndalo, anulo };
}
