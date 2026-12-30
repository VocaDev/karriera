// Kamera në Fol: një buton "Kamera" ndez ose fik pamjen e kandidatit (opsionale; intervista punon pa të).
//
//   ndez → leja (fleta shpjegon pse, pastaj dritarja e sistemit; refuzimi → ekrani "Kamera është e fikur")
//        → faqja e avatarit hap kamerën (getUserMedia) dhe MediaPipe: pamja + matja e kontaktit me sy
//        → nëse getUserMedia s'funksionon në këtë WebView: kamera native (expo-camera), vetëm pasqyrë, PA analizë
//   numrat e matjes ruhen në telefon (kamera.ts) dhe dalin te Rezultatet vetëm kur janë të mjaftueshëm.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Linking } from "react-native";

import type { AvatariRef, MesazhiIKameres } from "./Avatari";
import {
  bashkoStatistikat,
  kerkoLejenKameres,
  lexoLejenKameres,
  lexoStatistikenNeRadhe,
  perqindjaEVemendjes,
  shtoStatistiken,
  type StatistikaKameres,
} from "./kamera";
import type { FazaELejes } from "./LejaModal";

/** Pas kësaj kohe pa asnjë përgjigje nga faqja (getUserMedia varet), kalojmë te kamera native. */
const PRITJA_E_FAQES_MS = 15_000;

export type MenyraEKameres = "faqja" | "native";
/** Gjendja e rrjedhës së kamerës brenda faqes (mbikëqyrja). */
export type GjendjaEKameres = "ne_rregull" | "po_rilidhet" | "u_shkeput";

type NjoftoFn = (teksti: string, lloji?: "sukses" | "info" | "gabim") => void;

export function useKamera(opts: {
  avatari: RefObject<AvatariRef | null>;
  intervistaId: string;
  faqjaGati: boolean;
  njofto: NjoftoFn;
}) {
  const { avatari, intervistaId, faqjaGati, njofto } = opts;
  const [aktive, setAktive] = useState(false);
  const [menyra, setMenyra] = useState<MenyraEKameres | null>(null);
  /** true kur MediaPipe punon: vetëm atëherë ka matje. */
  const [analiza, setAnaliza] = useState(false);
  const [leja, setLeja] = useState<FazaELejes | null>(null);
  const [gjendja, setGjendja] = useState<GjendjaEKameres>("ne_rregull");
  // Shiriti i vëmendjes: totalet e kësaj interviste (të ruajturat + deltat e reja) dhe sinjali "larg" i çastit.
  const [totalet, setTotalet] = useState<StatistikaKameres | null>(null);
  const [larg, setLarg] = useState(false);
  useEffect(() => {
    let aktiv = true;
    // Leximi kalon nga radha e shkrimeve: përfshin çka u ruajt para hapjes së panelit dhe asnjë deltë të mëvonshme. Deltat
    // që arritën para se të mbaronte leximi janë te gjendja, ndaj mblidhen me të ruajturat (pa humbje, pa numërim dy herë).
    lexoStatistikenNeRadhe(intervistaId).then((s) => {
      if (aktiv && s) setTotalet((p) => bashkoStatistikat(s, p));
    });
    return () => {
      aktiv = false;
    };
  }, [intervistaId]);
  const pergjigjaEFaqes = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const fik = useCallback(() => {
    setAktive(false);
    setMenyra(null);
    setAnaliza(false);
    setGjendja("ne_rregull");
    setLarg(false);
    avatari.current?.kamera(false);
  }, [avatari]);

  const ndiz = useCallback(() => {
    pergjigjaEFaqes.current = false;
    setAnaliza(false);
    setGjendja("ne_rregull");
    setMenyra("faqja");
    setAktive(true);
  }, []);

  // Faqja e hap kamerën vetëm pasi është gati dhe leja u dha.
  useEffect(() => {
    if (aktive && menyra === "faqja" && faqjaGati) avatari.current?.kamera(true);
  }, [aktive, avatari, faqjaGati, menyra]);

  // Rezerva: faqja s'u përgjigj fare.
  useEffect(() => {
    if (!aktive || menyra !== "faqja" || !faqjaGati) return;
    const ora = setTimeout(() => {
      if (pergjigjaEFaqes.current || !mounted.current) return;
      avatari.current?.kamera(false);
      setMenyra("native");
      njofto("Kamera po të tregon veten. Matja e kontaktit me sy s'është e disponueshme në këtë pajisje.", "info");
    }, PRITJA_E_FAQES_MS);
    return () => clearTimeout(ora);
  }, [aktive, avatari, faqjaGati, menyra, njofto]);

  /** Prekja e butonit "Kamera". */
  const ndrysho = useCallback(async () => {
    if (aktive) {
      fik();
      return;
    }
    const l = await lexoLejenKameres().catch(() => "bllokuar" as const);
    if (!mounted.current) return;
    // "bllokuar" mund të jetë gjendje e vjetër pas lejimit te Cilësimet (Expo Go në Android): kërkesa e vërtetë vendos.
    const ok = l === "lejuar" || (l === "bllokuar" && (await kerkoLejenKameres().catch(() => false)));
    if (!mounted.current) return;
    if (ok) ndiz();
    else setLeja(l === "bllokuar" ? "refuzuar" : "shpjegim");
  }, [aktive, fik, ndiz]);

  const lejaVazhdo = useCallback(async () => {
    let ok = false;
    try {
      ok = await kerkoLejenKameres();
    } catch {
      ok = false;
    }
    if (!mounted.current) return;
    // Android pas refuzimit të parë mund ta pyesë ende; iPhone jo.
    const ende = !ok && (await lexoLejenKameres().catch(() => "bllokuar" as const)) === "pa_pyetur";
    if (!mounted.current) return;
    setLeja(ok ? null : ende ? "jo_tani" : "refuzuar");
    if (ok) ndiz();
  }, [ndiz]);
  const lejaJo = useCallback(() => setLeja("jo_tani"), []);
  const lejaHapCilesimet = useCallback(() => {
    setLeja(null);
    Linking.openSettings().catch(() => {});
  }, []);
  /** "Vazhdo vetëm me zë": kamera mbetet e fikur, intervista vazhdon pa të. */
  const lejaVazhdoPaKamere = useCallback(() => setLeja(null), []);

  /** Mesazhet e kamerës nga faqja e avatarit. */
  const onKamera = useCallback(
    (m: MesazhiIKameres) => {
      if (m.lloji === "kamera_gati") {
        pergjigjaEFaqes.current = true;
        setAnaliza(m.analiza);
      } else if (m.lloji === "kamera_gabim") {
        pergjigjaEFaqes.current = true;
        // getUserMedia s'funksionon në këtë WebView: kamera native, vetëm pasqyrë.
        avatari.current?.kamera(false);
        setMenyra("native");
        setAnaliza(false);
        njofto("Kamera po të tregon veten. Matja e kontaktit me sy s'është e disponueshme në këtë pajisje.", "info");
      } else if (m.lloji === "kamera_gjendje") {
        setGjendja(m.gjendja);
        if (m.gjendja !== "ne_rregull") setLarg(false);
      } else if (m.lloji === "kamera_vemendja") {
        setLarg(m.larg);
      } else {
        // Faqja dërgon deltat: shtohen te totalet e ruajtura (një rinisje e faqes s'i fshin).
        void shtoStatistiken(intervistaId, { kornizat: m.kornizat, fytyra: m.fytyra, sy: m.sy });
        setTotalet((p) => bashkoStatistikat({ kornizat: m.kornizat, fytyra: m.fytyra, sy: m.sy }, p));
      }
    },
    [avatari, intervistaId, njofto],
  );

  /** "Prek për ta rilidhur": faqja e nis kamerën nga e para (numrat e deritanishëm dërgohen para se të fshihen). */
  const rilidh = useCallback(() => {
    setGjendja("po_rilidhet");
    pergjigjaEFaqes.current = false;
    avatari.current?.kamera(true);
  }, [avatari]);

  const vemendja = perqindjaEVemendjes(totalet);

  return { aktive, menyra, analiza, leja, gjendja, rilidh, vemendja, larg, ndrysho, lejaVazhdo, lejaJo, lejaHapCilesimet, lejaVazhdoPaKamere, onKamera };
}
