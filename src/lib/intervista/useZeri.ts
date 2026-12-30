// Fol: lidh makinën e gjendjeve (useIntervista), avatarin (WebView) dhe mikrofonin (useRegjistruesi).
// Përdoret vetëm nga PaneliIZerit, që vizatohet vetëm në Fol: kur kandidati kalon te Shkruaj, paneli hiqet dhe
// avatari, mikrofoni dhe gjendja e zërit mbyllen bashkë me të.
//
//   faza "pyet"           → zëri vjen në rrjedhë (PCM) dhe luhet nga copa e parë: reagimi + pyetja në një audio, pa pritur
//                           fundin ("Po flet Arta"). Pas përgjigjes me zë, rrjedha vjen bashkë me kthesën (shih dergoTani);
//                           pyetja e parë ose një intervistë e rihapur e kërkon vetë (zeriIPyetjesMeRrjedhe)
//   faqja mbaron          → uPyet() → "pret_pergjigjen": radha e kandidatit
//   prek mikrofonin       → "Po të dëgjoj" (AudioStream → WAV)
//   prek përsëri / 90 s   → një pranim i shkurtër ("Në rregull.", "Got it.": rastësisht, jo i njëjti radhazi, ndonjëherë
//                           asnjë) luhet menjëherë, pastaj "Arta po mendon…":
//                           dergoZerin() → transkripti + teksti i pyetjes tjetër në ekran → zëri i saj si më lart
//   "Ndalo"               → avatari hesht, radha jote; "Përsërit pyetjen" → e njëjta audio, pa thirrje të re
//
// Çdo dështim i zërit e lë intervistën të paprekur: pyetja është në ekran si tekst dhe kandidati mund të provojë sërish
// ose të kalojë te Shkruaj. Kur serveri s'jep zë (kuota, pa internet, ofruesi ra), pyetjen e thotë zëri i telefonit
// (expo-speech, folesiLokal.ts) dhe ekrani tregon unazën "po flet" në vend të buzëve. Leja e mikrofonit kërkohet vetëm
// kur fillon Fol, pasi shpjegohet pse.
import { setAudioModeAsync } from "expo-audio";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { AppState, Linking } from "react-native";

import { pasGabimitTeDegjimit } from "@/lib/kuota-ai";
import { paInternet, tekstiIPlote, VONON } from "@/lib/mesazhet";
import { prekja } from "@/lib/prekja";

import type { AvatariRef } from "./Avatari";
import type { Gjendja } from "./gjendja";
import type { FazaELejes } from "./LejaModal";
import { folLokalisht, ndaloLokalisht } from "./folesiLokal";
import { diagnozoZerin } from "./diagnostika";
import { MODI_I_INTERVISTES } from "./sesioni-audio";
import { eshteHeshtje, mesazhiINderprerjes, mesazhiPaZe, paZeRadhaziPas, uNderpre } from "./heshtja";
import { kerkoMbushesin, lexoMbushesit } from "./mbushesi";
import { mbushesiPerTeKerkuar, zgjidhMbushesin } from "./mbushesi-zgjedhja";
import { GabimIIntervistes, zeriIPyetjes, zeriIPyetjesMeRrjedhe, zeriMeOfruesin, ZERI_NGA_KUFIRI } from "./klienti";
import type { FjaliaMeZe } from "./mesazhet";
import { PAMJA_E_INTERVISTUESIT, type Intervistuesi, type Shprehja } from "./tipet";
import type { CelesiIZerit, RezultatiIZerit, ZeriRrjedhe } from "./useIntervista";
import { fshiRegjistrimin, kerkoLejen, lexoLejen, useRegjistruesi } from "./useRegjistruesi";
import { sekondaTeFoluara, tekstiPerTeFolur, veprimiPasDeshtimit, type KodiIDeshtimit } from "./zeriLokal";

const PRITJA_E_AVATARIT_MS = 25_000;
/** Pranimi luhet vetëm pas një përgjigjeje të vërtetë, jo pas një prekjeje të shkurtër. */
const MBUSHESI_PAS_SEKONDAVE = 1.5;
const ID_E_MBUSHESIT = "mbushesi";
/** Pritja para zërit rezervë: kufiri i kërkesave të TTS-së (429) zakonisht lirohet pas pak sekondash. */
const PRITJA_E_REZERVES_MS = 2_500;

const PA_INTERNET_ZERI = paInternet("pyetja mbetet në ekran dhe përgjigjja me zë s'mund të niset tani", false);

type Njofto = (teksti: string, lloji?: "sukses" | "info" | "gabim") => void;

/** Çka po thotë avatari: një kthesë (reagimi + pyetja si dy pjesë) ose mbyllja. */
type Thenia = { celesi: CelesiIZerit; pjeset: number; mbaruan: number; ndalur: boolean };

/** Kohëzgjatja e përafërt nga madhësia e base64 (WAV 24 kHz 16 bit ≈ 64 KB/s base64; MP3 48 kbps ≈ 8 KB/s). */
const sekondaTe = (f: FjaliaMeZe[]) =>
  f.reduce((s, x) => s + x.audio_base64.length / (x.mime.includes("wav") ? 64_000 : 8_000), 0);

export function useZeri(opts: {
  avatari: RefObject<AvatariRef | null>;
  intervistaId: string;
  gjendja: Gjendja;
  intervistuesi: Intervistuesi;
  kaInternet: boolean;
  /** `mbushesi`: numri i pranimit që sapo u luajt, ose null (reagimi i serverit s'e përsërit). */
  dergoZerin: (uri: string, zeri: ZeriRrjedhe, mbushesi: number | null) => Promise<RezultatiIZerit>;
  uPyet: () => void;
  /** Kalon te Shkruaj pa e humbur intervistën; mesazhi (nëse ka) i thotë pse. */
  kaloTeShkruaj: (mesazhi: string | null) => void;
  njofto: Njofto;
  /** Raporti erdhi dhe intervistuesi mbaroi së foluri: ekrani hap rezultatet. */
  onRaportiGati: () => void;
}) {
  const {
    avatari,
    intervistaId,
    gjendja,
    intervistuesi,
    kaInternet,
    dergoZerin,
    uPyet,
    kaloTeShkruaj,
    onRaportiGati,
  } = opts;
  const pamja = PAMJA_E_INTERVISTUESIT[intervistuesi];

  // NJË shënim i qetë në ekran, jo njoftime të grumbulluara (Flutura/Genti, 30.11): çdo mesazh i ri e zëvendëson të
  // vjetrin dhe zhduket pas 8 sekondash ose kur kandidati prek mikrofonin. Emri mbetet `njofto`, që thirrjet të mos ndryshojnë.
  const [shenimi, setShenimi] = useState<{ teksti: string; lloji: "sukses" | "info" | "gabim" } | null>(null);
  const njofto = useCallback<Njofto>((teksti, lloji) => setShenimi({ teksti, lloji: lloji ?? "info" }), []);
  useEffect(() => {
    if (!shenimi) return;
    const ora = setTimeout(() => setShenimi(null), 8000);
    return () => clearTimeout(ora);
  }, [shenimi]);

  const [faqjaGati, setFaqjaGati] = useState(false);
  const [flet, setFlet] = useState(false);
  const [mbaroiHerë, setMbaroiHerë] = useState(0); // rritet sa herë avatari mbaron (për efektin e rezultateve)
  const [duhetPrekje, setDuhetPrekje] = useState(false);
  const [dergon, setDergon] = useState(false);
  // Pyetja po thuhet me zërin e telefonit (jo të avatarit): ekrani tregon unazën që pulson, jo buzët.
  const [lokal, setLokal] = useState(false);
  const lokalRef = useRef(false);
  /** Rrjedha u pre nga kuota pasi nisi: kur avatari mbaron pjesën që erdhi, pjesën tjetër e thotë telefoni. */
  const lokalPas = useRef<CelesiIZerit | null>(null);
  // Pyetja dhe gjuha aktuale, për zërin e telefonit (teksti që thuhet është ai në ekran).
  const seancaTani = "seanca" in gjendja ? gjendja.seanca : null;
  const kthesaRef = useRef(seancaTani?.kthesa ?? null);
  const gjuhaRef = useRef(seancaTani?.info.gjuha ?? "en");
  useEffect(() => {
    kthesaRef.current = seancaTani?.kthesa ?? null;
    if (seancaTani) gjuhaRef.current = seancaTani.info.gjuha;
  });
  const thenia = useRef<Thenia | null>(null); // çka po thotë avatari tani
  const thenePer = useRef<CelesiIZerit | null>(null); // çka është kërkuar ose thënë (kundër dyfishimit)
  const pyetjaMeZe = useRef<{ nr: number; fjalite: FjaliaMeZe[] } | null>(null); // për "Përsërit pyetjen" (një herë e kërkuar)
  // Rrjedha e zërit që po vjen: faqes i thuhet "fillo" vetëm kur vjen copa e parë (që përshëndetja të bjerë me zërin).
  const rrjedha = useRef<{
    celesi: CelesiIZerit;
    id: string;
    filloi: boolean;
    deshtoi: boolean;
    kuota: boolean;
    shprehja: Shprehja;
    pershendetje: boolean;
  } | null>(null);
  /** Audio e plotë e thënies së fundit me rrjedhë: "Përsërit pyetjen" e luan pa asnjë kërkesë të re TTS. */
  const eThena = useRef<{ celesi: CelesiIZerit; copat: [string, number][]; prishur: boolean; plote: boolean } | null>(null);
  // Kopja mbahet pavarësisht nga luajtja: edhe pas "Ndalo", copat që vazhdojnë të vijnë hyjnë te kopja.
  const mbajCopen = useCallback((celesi: CelesiIZerit, b: string, shkalla: number) => {
    const e = eThena.current;
    if (e?.celesi === celesi && !e.plote) e.copat.push([b, shkalla]);
  }, []);
  const mbyllKopjen = useCallback((celesi: CelesiIZerit, plote: boolean) => {
    const e = eThena.current;
    if (e?.celesi !== celesi) return;
    if (!plote) e.prishur = true;
    else if (!e.prishur && e.copat.length > 0) e.plote = true;
  }, []);
  /** Rrjedha u ndërpre: kur faqja e mbaron pjesën që erdhi, luhet zëri rezervë i pyetjes. */
  const rezerva = useRef<CelesiIZerit | null>(null);
  /**
   * Kufiri i shërbimit të zërit (kodi "kuota"): fjalia e sinqertë, pa zë rezervë (do të godiste të njëjtin kufi). Te kufiri
   * ditor s'kërkohet më zë: pyetjet dalin në ekran dhe përgjigjet vazhdojnë me zë.
   */
  const paZeSot = useRef(false);
  const shenoKuoten = useCallback(
    (ditor: boolean) => {
      if (paZeSot.current) return;
      if (ditor) paZeSot.current = true;
      njofto(ZERI_NGA_KUFIRI, "info");
    },
    [njofto],
  );
  /** Cili ofrues po flet (Azure, Gemini): pranimi i shkurtër merret me të njëjtin zë. */
  const [ofruesi, setOfruesi] = useState<string | null>(null);
  /** Pranimet në telefon për zërin aktual (numri i variantit → audioja), dhe për cilin zë e gjuhë u lexuan. */
  const mbushesit = useRef<Map<number, FjaliaMeZe[]>>(new Map());
  const mbushesitPer = useRef<string | null>(null);
  const mbushesiKerkuarPer = useRef<string | null>(null); // pyetja e kërkesës së fundit për një pranim të ri
  const mbushesiIFundit = useRef<number | null>(null); // që i njëjti të mos luhet dy herë radhazi
  const sigurimi = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (sigurimi.current) clearTimeout(sigurimi.current);
      if (lokalRef.current) ndaloLokalisht(); // dalja ("Dil") ose kalimi te Shkruaj: telefoni hesht
    };
  }, []);

  // ---------- Mikrofoni ----------
  const dergoTaniRef = useRef<() => void>(() => {});
  const regjistruesi = useRegjistruesi(() => dergoTaniRef.current());

  // ---------- Avatari flet ----------
  /** Thënia mbaroi (të gjitha pjesët u thanë, dështuan ose u ndalën): radha e kandidatit. */
  const mbaroiThenia = useCallback(
    (celesi: CelesiIZerit) => {
      if (thenia.current?.celesi !== celesi) return;
      thenia.current = null;
      rrjedha.current = null;
      rezerva.current = null;
      lokalPas.current = null;
      if (sigurimi.current) clearTimeout(sigurimi.current);
      sigurimi.current = null;
      if (lokalRef.current) {
        lokalRef.current = false;
        ndaloLokalisht(); // p.sh. siguria e kohës: zëri s'vazhdon pasi radha kaloi
      }
      setLokal(false);
      setFlet(false);
      setDuhetPrekje(false);
      setMbaroiHerë((n) => n + 1);
      if (celesi !== "mbyllja") uPyet(); // vepron vetëm nëse faza është ende "pyet"
    },
    [uPyet],
  );

  /** Një pjesë mbaroi (u tha, doli bosh ose dështoi). */
  const pjesaMbaroi = useCallback(
    (celesi: CelesiIZerit) => {
      const th = thenia.current;
      if (!th || th.celesi !== celesi) return;
      th.mbaruan += 1;
      if (th.mbaruan >= th.pjeset) mbaroiThenia(celesi);
    },
    [mbaroiThenia],
  );

  /** Siguria: nëse faqja s'thotë kurrë "foli_mbaroi", radha s'ngec. */
  const vendosSigurine = useCallback(
    (celesi: CelesiIZerit, sekonda: number) => {
      if (sigurimi.current) clearTimeout(sigurimi.current);
      sigurimi.current = setTimeout(() => mbaroiThenia(celesi), (sekonda + 20) * 1000);
    },
    [mbaroiThenia],
  );

  /** I dërgon faqes një pjesë; `shto` = radhitet pas asaj që po thuhet. */
  const dergoPjesen = useCallback(
    (celesi: CelesiIZerit, i: number, fjalite: FjaliaMeZe[], shprehja: Shprehja, pershendetje: boolean, shto: boolean) => {
      const th = thenia.current;
      if (!th || th.celesi !== celesi || th.ndalur) return;
      if (fjalite.length === 0) {
        pjesaMbaroi(celesi);
        return;
      }
      avatari.current?.fol(`${celesi}:${i}`, fjalite, shprehja, pershendetje, shto);
      vendosSigurine(celesi, sekondaTe(fjalite));
    },
    [avatari, pjesaMbaroi, vendosSigurine],
  );

  // ---------- Zëri i telefonit (rezerva e fundit) ----------
  /** Thotë pyetjen aktuale me zërin e telefonit; `false` kur s'ka çka/kë të thotë (thirrësi e kalon radhën vetë). */
  const folPyetjenLokalisht = useCallback(
    (celesi: CelesiIZerit): boolean => {
      const th = thenia.current;
      const k = kthesaRef.current;
      if (!th || th.celesi !== celesi || th.ndalur || !k || `a${k.nr}` !== celesi) return false;
      const teksti = tekstiPerTeFolur(k);
      if (!teksti) return false;
      lokalRef.current = true;
      setLokal(true);
      setDuhetPrekje(false);
      setFlet(true);
      vendosSigurine(celesi, sekondaTeFoluara(teksti));
      // Zëri i telefonit luan në sesionin e app-it: "playback" e çon te altoparlanti (sesioni-audio.ts).
      void avatari.current?.sesioni("playback");
      void folLokalisht(teksti, gjuhaRef.current, {
        kurMbaron: (fundi) => {
          if (!mounted.current) return;
          if (fundi === "gabim") {
            diagnozoZerin("zeri_tts_deshtoi", "telefoni");
            njofto("Zëri i telefonit s'punoi. Lexoje pyetjen në ekran.", "info");
          }
          lokalRef.current = false;
          setLokal(false);
          pjesaMbaroi(celesi);
        },
      });
      return true;
    },
    [avatari, njofto, pjesaMbaroi, vendosSigurine],
  );

  /** Zëri i serverit s'erdhi: a e thotë telefoni (vendimi te zeriLokal.ts)? `true` = po flet, radha kalon kur mbaron. */
  const provoZerinETelefonit = useCallback(
    (celesi: CelesiIZerit, kodi: KodiIDeshtimit, uLuajtPjeserisht = false): boolean => {
      const th = thenia.current;
      const k = kthesaRef.current;
      const veprimi = veprimiPasDeshtimit({
        kodi,
        teksti: k && `a${k.nr}` === celesi ? tekstiPerTeFolur(k) : null,
        ndalur: !th || th.celesi !== celesi || th.ndalur,
        uLuajtPjeserisht,
      });
      return veprimi === "zeri_i_telefonit" && folPyetjenLokalisht(celesi);
    },
    [folPyetjenLokalisht],
  );

  // ---------- Zëri në rrjedhë ----------
  /** Një thënie e re po vjen me rrjedhë (pas përgjigjes me zë, ose pyetja e parë). Para copës së parë s'dërgohet asgjë. */
  const nisRrjedhen = useCallback(
    (celesi: CelesiIZerit, shprehja: Shprehja, pershendetje: boolean) => {
      thenePer.current = celesi;
      thenia.current = { celesi, pjeset: 1, mbaruan: 0, ndalur: false };
      rrjedha.current = { celesi, id: `${celesi}:0`, filloi: false, deshtoi: false, kuota: false, shprehja, pershendetje };
      eThena.current = { celesi, copat: [], prishur: false, plote: false };
      vendosSigurine(celesi, 40);
    },
    [vendosSigurine],
  );
  const rrjedhaPcm = useCallback(
    (celesi: CelesiIZerit, b: string, shkalla: number) => {
      const r = rrjedha.current;
      if (!r || r.celesi !== celesi || thenia.current?.ndalur) return;
      if (!r.filloi) {
        r.filloi = true;
        avatari.current?.rrjedheFillo(r.id, r.shprehja, r.pershendetje);
      }
      avatari.current?.rrjedhePcm(r.id, b, shkalla);
    },
    [avatari],
  );
  /**
   * Zëri rezervë pa rrjedhë për pyetjen (kur rrjedha dështon ose pritet në mes): luhet pas pjesës që erdhi, që fjalia të
   * mos mbetet përgjysmë. Nëse dështon edhe kjo, pyetja mbetet në ekran dhe radha kalon te kandidati.
   */
  const luajRezerven = useCallback(
    (celesi: CelesiIZerit) => {
      const nr = Number(celesi.slice(1));
      setFlet(false);
      vendosSigurine(celesi, 35);
      setTimeout(() => {
        const th = thenia.current;
        if (!mounted.current || th?.celesi !== celesi || th.ndalur) return;
        zeriIPyetjes(intervistaId, nr, "pyetja").then(
          (f) => {
            if (!mounted.current) return;
            pyetjaMeZe.current = { nr, fjalite: f };
            dergoPjesen(celesi, 1, f, "neutrale", false, true);
          },
          (e: unknown) => {
            if (!mounted.current) return;
            const kuota = e instanceof GabimIIntervistes && e.kodi === "kuota";
            if (kuota) shenoKuoten(e.kufiriDitor);
            // Edhe rezerva e serverit ra: pyetjen e thotë telefoni.
            if (provoZerinETelefonit(celesi, kuota ? "kuota" : "rezerva_deshtoi")) return;
            pjesaMbaroi(celesi);
            if (!kuota) njofto(`Zëri i ${pamja.gjenitivi} u ndërpre. Lexoje pyetjen në ekran.`, "info");
          },
        );
      }, PRITJA_E_REZERVES_MS);
    },
    [dergoPjesen, intervistaId, njofto, pamja.gjenitivi, pjesaMbaroi, provoZerinETelefonit, shenoKuoten, vendosSigurine],
  );
  const rrjedhaMbaroi = useCallback(
    (celesi: CelesiIZerit) => {
      const r = rrjedha.current;
      if (!r || r.celesi !== celesi) return;
      const aktive = celesi !== "mbyllja" && !!thenia.current && !thenia.current.ndalur;
      const duhetRezerva = r.deshtoi && !r.kuota && !paZeSot.current && aktive;
      // Kuota (sot s'ka më zë nga serveri): pyetjen e thotë telefoni, jo zëri rezervë i serverit (do të godiste të njëjtin kufi).
      const duhetLokal = r.deshtoi && (r.kuota || paZeSot.current) && aktive;
      if (duhetRezerva && thenia.current) thenia.current.pjeset = 2;
      else if (r.deshtoi && !r.kuota && !paZeSot.current) njofto("Zëri u ndërpre. Teksti është në ekran.", "info");
      if (!r.filloi) {
        // Pa asnjë copë zëri: pjesa e rrjedhës numërohet menjëherë (ose e merr përsipër telefoni).
        if (duhetLokal && provoZerinETelefonit(celesi, "kuota")) return;
        pjesaMbaroi(celesi);
        if (duhetRezerva) luajRezerven(celesi);
        return;
      }
      if (duhetRezerva) rezerva.current = celesi;
      if (duhetLokal && thenia.current) {
        thenia.current.pjeset = 2;
        lokalPas.current = celesi;
      }
      avatari.current?.rrjedheMbaroi(r.id);
    },
    [avatari, luajRezerven, njofto, pjesaMbaroi, provoZerinETelefonit],
  );
  const zeriRrjedhe = useMemo<ZeriRrjedhe>(
    () => ({
      fillon: (celesi, shprehja) => nisRrjedhen(celesi, shprehja, false),
      pcm: (b, shkalla) => {
        if (eThena.current) mbajCopen(eThena.current.celesi, b, shkalla);
        const th = thenia.current;
        if (th) rrjedhaPcm(th.celesi, b, shkalla);
      },
      ofruesi: setOfruesi,
      deshtoi: (kuota) => {
        if (eThena.current) mbyllKopjen(eThena.current.celesi, false);
        if (kuota) shenoKuoten(kuota.ditor);
        if (rrjedha.current) {
          rrjedha.current.deshtoi = true;
          rrjedha.current.kuota = !!kuota;
        }
      },
      mbaroi: () => {
        if (eThena.current) mbyllKopjen(eThena.current.celesi, true);
        const th = thenia.current;
        if (th) rrjedhaMbaroi(th.celesi);
      },
    }),
    [mbajCopen, mbyllKopjen, nisRrjedhen, rrjedhaMbaroi, rrjedhaPcm, shenoKuoten],
  );

  // Pyetja thuhet sapo faqja është gati. Pas një përgjigjeje me zë, rrjedha e saj është nisur tashmë (thenePer e di): s'kërkohet dy herë.
  useEffect(() => {
    if (!faqjaGati) return;
    if (gjendja.faza !== "pyet" || !gjendja.seanca.kthesa) return;
    const k = gjendja.seanca.kthesa;
    const celesi: CelesiIZerit = `a${k.nr}`;
    if (thenePer.current === celesi) return;
    const pershendetje = !gjendja.seanca.biseda.some((m) => m.kush === "ti");
    nisRrjedhen(celesi, k.shprehja, pershendetje);
    if (paZeSot.current) {
      // Pa zë nga serveri sot: pyetjen e thotë telefoni; pa të, pyetja është në ekran dhe radha kalon te kandidati.
      if (!provoZerinETelefonit(celesi, "pa_ze_sot")) pjesaMbaroi(celesi);
      return;
    }
    // Gjatë pritjes (~2 s te byte-i i parë) avatari "mendon" dhe teksti i pyetjes është tashmë në ekran.
    avatari.current?.mendon();
    let deshtoi = false;
    zeriIPyetjesMeRrjedhe(intervistaId, k.nr, {
      onPcm: (b, shkalla) => {
        if (!mounted.current) return;
        mbajCopen(celesi, b, shkalla);
        rrjedhaPcm(celesi, b, shkalla);
      },
      onOfruesi: (emri) => {
        if (mounted.current) setOfruesi(emri);
      },
      onGabimZerit: (_mesazhi, kuota) => {
        deshtoi = true;
        diagnozoZerin("zeri_tts_deshtoi", kuota ? "kuota" : "rrjedha");
        if (!kuota) return;
        shenoKuoten(kuota.ditor);
        if (rrjedha.current?.celesi === celesi) rrjedha.current.kuota = true;
      },
    }).then(
      () => {
        if (!mounted.current) return;
        mbyllKopjen(celesi, !deshtoi);
        if (deshtoi && rrjedha.current?.celesi === celesi) rrjedha.current.deshtoi = true;
        rrjedhaMbaroi(celesi);
      },
      (e: unknown) => {
        if (!mounted.current) return;
        const g = e instanceof GabimIIntervistes ? e : null;
        diagnozoZerin("zeri_tts_deshtoi", g?.kodi ?? "pa_kod");
        if (g?.kodi === "kuota") {
          shenoKuoten(g.kufiriDitor);
          if (!provoZerinETelefonit(celesi, "kuota")) pjesaMbaroi(celesi);
          return;
        }
        // Dështim i ofruesit të zërit para copës së parë (p.sh. 429): provohet zëri rezervë pa rrjedhë.
        if (g?.kodi === "zeri" && thenia.current?.celesi === celesi) {
          thenia.current.pjeset = 2;
          pjesaMbaroi(celesi);
          luajRezerven(celesi);
          return;
        }
        if (g && (g.kodi === "zeri_pa_konfigurim" || g.kodi === "kufiri_zerit")) {
          pjesaMbaroi(celesi);
          kaloTeShkruaj(g.message);
          return;
        }
        // Pa internet, vonesë ose gabim tjetër: pyetjen e thotë telefoni (punon edhe pa internet).
        const kodi: KodiIDeshtimit = g?.kodi === "rrjeti" ? "rrjeti" : g?.kodi === "vonese" ? "vonese" : "tjeter";
        const flet = provoZerinETelefonit(celesi, kodi);
        if (!flet) pjesaMbaroi(celesi);
        if (g?.kodi === "rrjeti") njofto(tekstiIPlote(PA_INTERNET_ZERI), "info");
        else if (!flet && g?.kodi === "vonese") njofto(`${VONON.titulli}. Pyetja është në ekran: përgjigju me zë ose me shkrim.`, "info");
        else if (!flet) njofto(`Zëri i ${pamja.gjenitivi} s'erdhi. Lexoje pyetjen dhe përgjigju me zë.`, "info");
      },
    );
  }, [
    avatari,
    faqjaGati,
    gjendja,
    intervistaId,
    kaloTeShkruaj,
    luajRezerven,
    mbajCopen,
    mbyllKopjen,
    njofto,
    nisRrjedhen,
    pamja.gjenitivi,
    pjesaMbaroi,
    provoZerinETelefonit,
    rrjedhaMbaroi,
    rrjedhaPcm,
    shenoKuoten,
  ]);

  // Pranimet e shkurtra: ata që janë në telefon lexohen një herë për zë; një i ri kërkohet më së shumti një herë për
  // pyetje, vetëm pasi pyetja u tha (jo njëkohësisht me të, që kërkesat e TTS-së të mos grumbullohen) dhe kur sot ka zë.
  const nrAktual = gjendja.faza === "pret_pergjigjen" ? (gjendja.seanca.kthesa?.nr ?? null) : null;
  const gjuha = gjendja.faza === "pret_pergjigjen" ? gjendja.seanca.info.gjuha : null;
  useEffect(() => {
    // Pranimet merren me zërin që po flet tani; nëse ofruesi ndryshon (p.sh. Azure → Gemini), lexohen sërish.
    if (!faqjaGati || nrAktual === null || !gjuha || !ofruesi) return;
    const zeri = `${ofruesi}.${intervistuesi}.${gjuha}`;
    void (async () => {
      if (mbushesitPer.current !== zeri) {
        const teGatshem = await lexoMbushesit(ofruesi, intervistuesi, gjuha);
        if (mbushesitPer.current === zeri) return; // një efekt tjetër i lexoi ndërkohë
        mbushesitPer.current = zeri;
        mbushesit.current = teGatshem;
        mbushesiIFundit.current = null;
      }
      if (paZeSot.current) return; // pa zë nga serveri sot: luhen vetëm ata që janë në telefon
      const pyetja = `${zeri}.${nrAktual}`;
      const varianti = mbushesiPerTeKerkuar({
        teGatshem: [...mbushesit.current.keys()],
        kerkuarPer: mbushesiKerkuarPer.current,
        pyetja,
      });
      if (varianti === null) return;
      mbushesiKerkuarPer.current = pyetja;
      const f = await kerkoMbushesin(ofruesi, intervistuesi, gjuha, varianti, () =>
        zeriMeOfruesin(intervistaId, nrAktual, "mbushesi", varianti),
      );
      // null = s'kishte vend të lirë: provohet një tjetër te pyetja e radhës.
      if (f?.length && mbushesitPer.current === zeri) mbushesit.current.set(varianti, f);
    })().catch(() => {
      // Pa pranim: kandidati sheh vetëm "po mendon"; asgjë s'prishet.
    });
  }, [faqjaGati, gjuha, intervistaId, intervistuesi, nrAktual, ofruesi]);

  // Rezultatet hapen kur raporti erdhi dhe intervistuesi s'po flet më (mbyllja dëgjohet deri në fund).
  useEffect(() => {
    if (gjendja.faza === "raporti" && !flet && thenia.current === null) onRaportiGati();
  }, [flet, gjendja.faza, mbaroiHerë, onRaportiGati]);

  // Avatari s'u hap brenda kohës (internet i dobët për CDN-në): vazhdo me shkrim.
  useEffect(() => {
    if (faqjaGati) return;
    const ora = setTimeout(
      () => kaloTeShkruaj(`${pamja.emri} s'u hap. Vazhdo me shkrim; mund ta provosh sërish me Fol.`),
      PRITJA_E_AVATARIT_MS,
    );
    return () => clearTimeout(ora);
  }, [faqjaGati, kaloTeShkruaj, pamja.emri]);

  // App-i në sfond: zëri i telefonit hesht dhe radha kalon te kandidati (pyetja mbetet në ekran).
  useEffect(() => {
    const abonimi = AppState.addEventListener("change", (s) => {
      if (s === "active" || !lokalRef.current) return;
      const th = thenia.current;
      ndaloLokalisht();
      if (th) {
        th.ndalur = true;
        mbaroiThenia(th.celesi);
      }
    });
    return () => abonimi.remove();
  }, [mbaroiThenia]);

  // ---------- Leja e mikrofonit: vetëm kur fillon Fol, me arsyen ----------
  // Fletë që shpjegon pse (bordi 38) para dritares së sistemit; nëse refuzohet ose është e bllokuar, ekrani "leja u refuzua"
  // (bordi 39) me "Hap Cilësimet" dhe "Vazhdo me shkrim". Vendimi kthehet te sigurohuPerLejen përmes një premtimi.
  const [leja, setLeja] = useState<FazaELejes | null>(null);
  const lejaPremtimi = useRef<((ok: boolean) => void) | null>(null);
  const zgjidhLejen = useCallback((ok: boolean) => {
    lejaPremtimi.current?.(ok);
    lejaPremtimi.current = null;
  }, []);

  const sigurohuPerLejen = useCallback(async (): Promise<boolean> => {
    const l = await lexoLejen();
    if (l === "lejuar") return true;
    if (l === "bllokuar") {
      // Pas lejimit te Cilësimet gjendja e ruajtur mund të thotë ende "bllokuar" (Expo Go në Android): kërkesa e vërtetë
      // vendos. Kur është vërtet e bllokuar, sistemi s'hap asnjë dritare.
      if (await kerkoLejen().catch(() => false)) return true;
      setLeja("refuzuar");
      return false;
    }
    return await new Promise<boolean>((resolve) => {
      lejaPremtimi.current = resolve;
      setLeja("shpjegim");
    });
  }, []);

  /** "Vazhdo" në fletë: dritarja e sistemit; pritet vetëm pasi fleta e ka shpjeguar. */
  const lejaVazhdo = useCallback(async () => {
    let ok = false;
    try {
      ok = await kerkoLejen();
    } catch {
      ok = false;
    }
    // Android pas refuzimit të parë mund ta pyesë ende; iPhone jo.
    const ende = !ok && (await lexoLejen().catch(() => "bllokuar" as const)) === "pa_pyetur";
    setLeja(ok ? null : ende ? "jo_tani" : "refuzuar");
    zgjidhLejen(ok);
  }, [zgjidhLejen]);
  const lejaJo = useCallback(() => {
    setLeja("jo_tani");
    zgjidhLejen(false);
  }, [zgjidhLejen]);
  const lejaHapCilesimet = useCallback(() => {
    // Kandidati mbetet në Fol: kur kthehet dhe prek mikrofonin, leja kontrollohet sërish.
    setLeja(null);
    Linking.openSettings().catch(() => {});
  }, []);
  const lejaVazhdoMeShkrim = useCallback(() => {
    setLeja(null);
    kaloTeShkruaj(null);
  }, [kaloTeShkruaj]);

  // Sesioni i audios që në hapje: playAndRecord + altoparlanti + Silent, i njëjtë për gjithë intervistën me zë
  // (sesioni-audio.ts). Zëri i Artës dhe i telefonit dëgjohen edhe në Silent, dhe mikrofoni s'pritet nga ndërrimet.
  useEffect(() => {
    setAudioModeAsync(MODI_I_INTERVISTES).catch(() => {});
  }, []);

  const lejaUKerkua = useRef(false);
  useEffect(() => {
    if (lejaUKerkua.current) return;
    lejaUKerkua.current = true;
    sigurohuPerLejen();
  }, [sigurohuPerLejen]);

  // ---------- Përgjigjja me zë ----------
  const paZeRadhazi = useRef(0); // sa përgjigje me radhë serveri s'dëgjoi zë: nga e dyta thuhet çka të kontrollohet
  const dergoTani = useCallback(async () => {
    if (!regjistruesi.regjistron) return;
    let r: Awaited<ReturnType<typeof regjistruesi.ndalo>>;
    try {
      r = await regjistruesi.ndalo();
    } catch (e) {
      // Regjistrimi dështoi (s'u ruajt, ose mikrofoni s'dha zë): mesazhi i vërtetë, jo "Shumë shkurt".
      avatari.current?.degjon(false);
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "Regjistrimi s'u ruajt. Provo sërish.", "gabim");
      return;
    }
    avatari.current?.degjon(false);
    if (!r) {
      paZeRadhazi.current = paZeRadhaziPas(paZeRadhazi.current, "shume_shkurt");
      njofto("Shumë shkurt. Prek mikrofonin, fol, pastaj prek përsëri.", "info");
      return;
    }
    // Mikrofoni u ndal në mes (skedari ka shumë më pak zë se sa zgjati regjistrimi): s'dërgohet, thuhet çka të kontrollohet.
    if (r.sekondaSkedari !== null && uNderpre(r.sekondaOra, r.sekondaSkedari)) {
      diagnozoZerin("zeri_regjistrimi_bosh", "nderprere");
      paZeRadhazi.current = paZeRadhaziPas(paZeRadhazi.current, "nderprere");
      fshiRegjistrimin(r.uri);
      prekja.gabim();
      njofto(mesazhiINderprerjes(r.sekondaSkedari), "gabim");
      return;
    }
    // Matja në telefon s'bllokon më (bug-u i 30.11: niveli i mikrofonit të iPhone-it dilte "heshtje" edhe kur kandidati
    // fliste qartë, dhe serveri i transkriptonte mirë). Heshtjen e vërtetë e kap serveri (`pa_ze`); këtu vetëm diagnostikë.
    if (eshteHeshtje(r.maja)) diagnozoZerin("zeri_pa_ze", "matja");
    setDergon(true);
    // Pranimi luhet menjëherë: kandidati dëgjon një përgjigje brenda sekondës, ndërsa serveri punon. Rastësisht nga
    // ata në telefon, jo i njëjti radhazi, dhe ndonjëherë asnjë (vetëm "po mendon").
    const varianti =
      r.sekonda >= MBUSHESI_PAS_SEKONDAVE ? zgjidhMbushesin([...mbushesit.current.keys()], mbushesiIFundit.current) : null;
    const pranimi = varianti === null ? undefined : mbushesit.current.get(varianti);
    if (varianti !== null && pranimi) {
      mbushesiIFundit.current = varianti;
      avatari.current?.fol(ID_E_MBUSHESIT, pranimi, "neutrale", false, false);
    } else {
      avatari.current?.mendon();
    }
    try {
      const rez = await dergoZerin(r.uri, zeriRrjedhe, pranimi ? varianti : null);
      if (!mounted.current) return;
      if (rez.lloji === "s_degjova") {
        diagnozoZerin("zeri_pa_ze", "serveri");
        prekja.gabim();
        paZeRadhazi.current = paZeRadhaziPas(paZeRadhazi.current, "pa_ze");
        njofto(mesazhiPaZe(paZeRadhazi.current), paZeRadhazi.current >= 2 ? "gabim" : "info");
      } else if (rez.lloji === "u_degjua") {
        paZeRadhazi.current = paZeRadhaziPas(paZeRadhazi.current, "u_degjua");
      } else if (rez.lloji === "gabim_zeri") {
        const k = rez.gabimi.kodi;
        diagnozoZerin("zeri_ngarkimi_deshtoi", k ?? "pa_kod");
        // Kufiri i njohjes së zërit ("kuota"), minutat ose konfigurimi: te Shkruaj me një fjali (kuota-ai.ts).
        const pas = pasGabimitTeDegjimit(k, rez.gabimi.message);
        if (pas.veprimi === "kalo_te_shkruaj") kaloTeShkruaj(pas.mesazhi);
        else njofto(pas.mesazhi, "gabim");
      }
      // "u_degjua" me zë të dështuar: zëri rezervë e merr përsipër (rrjedhaMbaroi); njoftim vetëm nëse dështon edhe ai.
    } catch {
      // Dërgimi ra (rrjeti, serveri): më parë mbetej pa fjalë.
      diagnozoZerin("zeri_ngarkimi_deshtoi", "rrjeti");
      if (mounted.current) {
        prekja.gabim();
        njofto("Përgjigjja me zë s'u dërgua. Provo sërish, ose kalo te Shkruaj.", "gabim");
      }
    } finally {
      fshiRegjistrimin(r.uri);
      if (mounted.current) setDergon(false);
    }
  }, [avatari, dergoZerin, kaloTeShkruaj, njofto, regjistruesi, zeriRrjedhe]);
  useEffect(() => {
    dergoTaniRef.current = () => {
      dergoTani();
    };
  }, [dergoTani]);

  const radhaJote = gjendja.faza === "pret_pergjigjen" && !flet && !dergon;

  async function prekMikrofonin() {
    setShenimi(null);
    if (regjistruesi.regjistron) {
      prekja.zgjedhje();
      await dergoTani();
      return;
    }
    if (!radhaJote) {
      prekja.lehte();
      return;
    }
    if (!kaInternet) {
      prekja.gabim();
      njofto(tekstiIPlote(PA_INTERNET_ZERI), "gabim");
      return;
    }
    if (!(await sigurohuPerLejen())) return;
    try {
      // iPhone: faqja kalon te "play-and-record" PARA se të hapet mikrofoni, që WebKit të mos e heqë hyrjen gjatë
      // përgjigjes (sesioni-audio.ts). Pret konfirmimin e faqes, jo më shumë se PRITJA_E_FAQES_MS.
      await avatari.current?.sesioni("play-and-record");
      await regjistruesi.nis();
      prekja.zgjedhje();
      avatari.current?.degjon(true);
    } catch {
      prekja.gabim();
      njofto("Mikrofoni s'u hap. Provo përsëri ose shkruaje përgjigjen.", "gabim");
    }
  }

  /** "Anulo": regjistrimi hidhet poshtë pa u dërguar (skedari fshihet), radha mbetet e jotja. */
  function anuloRegjistrimin() {
    if (!regjistruesi.regjistron) return;
    prekja.zgjedhje();
    regjistruesi.anulo();
    avatari.current?.degjon(false);
  }

  /** "Ndalo": avatari hesht menjëherë dhe radha kalon te kandidati (pyetja është në ekran). */
  function ndaloFolesin() {
    const th = thenia.current;
    if (!th) return;
    prekja.zgjedhje();
    th.ndalur = true;
    avatari.current?.ndalo();
    if (lokalRef.current) ndaloLokalisht();
    mbaroiThenia(th.celesi);
  }

  /** "Përsërit pyetjen": e njëjta audio, pa thirrje të re; nëse s'është ende, kërkohet një herë. */
  function perseritPyetjen() {
    if (lokalRef.current && thenia.current) {
      prekja.zgjedhje();
      folPyetjenLokalisht(thenia.current.celesi);
      return;
    }
    if (!radhaJote || gjendja.faza !== "pret_pergjigjen" || !gjendja.seanca.kthesa) return;
    const nr = gjendja.seanca.kthesa.nr;
    const celesi: CelesiIZerit = `a${nr}`;
    prekja.zgjedhje();
    const luaj = (f: FjaliaMeZe[]) => {
      if (!mounted.current || f.length === 0) return;
      thenia.current = { celesi, pjeset: 1, mbaruan: 0, ndalur: false };
      dergoPjesen(celesi, 0, f, "neutrale", false, false);
    };
    const ruajtur = eThena.current;
    if (ruajtur?.celesi === celesi && ruajtur.plote) {
      // E njëjta audio që u tha (reagimi + pyetja), nga telefoni.
      const id = `${celesi}:r`;
      thenia.current = { celesi, pjeset: 1, mbaruan: 0, ndalur: false };
      avatari.current?.rrjedheFillo(id, "neutrale", false);
      for (const [b, shkalla] of ruajtur.copat) avatari.current?.rrjedhePcm(id, b, shkalla);
      avatari.current?.rrjedheMbaroi(id);
      vendosSigurine(celesi, 40);
      return;
    }
    if (pyetjaMeZe.current?.nr === nr && pyetjaMeZe.current.fjalite.length) {
      luaj(pyetjaMeZe.current.fjalite);
      return;
    }
    // Pa zë nga serveri (kuota sot, ose kërkesa dështon): e përsërit telefoni.
    const meTelefon = (kodi: KodiIDeshtimit): boolean => {
      thenia.current = { celesi, pjeset: 1, mbaruan: 0, ndalur: false };
      if (provoZerinETelefonit(celesi, kodi)) return true;
      thenia.current = null;
      return false;
    };
    if (paZeSot.current) {
      meTelefon("pa_ze_sot");
      return;
    }
    zeriIPyetjes(intervistaId, nr, "pyetja")
      .then((f) => {
        pyetjaMeZe.current = { nr, fjalite: f };
        luaj(f);
      })
      .catch((e: unknown) => {
        if (!mounted.current) return;
        const kuota = e instanceof GabimIIntervistes && e.kodi === "kuota";
        if (kuota) shenoKuoten(e.kufiriDitor);
        if (!meTelefon(kuota ? "kuota" : "tjeter") && !kuota) {
          njofto(`Zëri i ${pamja.gjenitivi} s'erdhi. Pyetja është në ekran.`, "info");
        }
      });
  }

  // ---------- Statusi: kush e ka radhën, me fjalë ----------
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  let statusi: string;
  let radha: "ai" | "ti" | "askush" = "askush";
  let mendon = false;
  if (gjendja.faza === "gati") statusi = "Po hapet intervista…";
  else if (gjendja.faza === "gabim") statusi = "U ndal: shiko mesazhin poshtë";
  else if (gjendja.faza === "perfundon" || gjendja.faza === "raporti") {
    // Fjalia mbyllëse mund të presë një vend te kufiri i zërit: deri atëherë intervistuesi ende "po mendon".
    mendon = !flet && dergon;
    statusi = flet ? `Po flet ${pamja.emri}` : mendon ? `${pamja.emri} po mendon…` : "Intervista mbaroi";
    radha = flet || mendon ? "ai" : "askush";
  } else if (!faqjaGati) {
    statusi = `${pamja.emri} po vjen…`;
    radha = "ai";
    mendon = true;
  } else if (regjistruesi.regjistron) {
    statusi = `Po të dëgjoj · ${mmss(regjistruesi.sekonda)}`;
    radha = "ti";
  } else if (duhetPrekje) {
    statusi = "Prek “Prek për ta dëgjuar” mbi avatar";
    radha = "ai";
  } else if (flet) {
    statusi = `Po flet ${pamja.emri}`;
    radha = "ai";
  } else if (dergon || gjendja.faza === "vlereson" || gjendja.faza === "pyet") {
    statusi = `${pamja.emri} po mendon…`;
    radha = "ai";
    mendon = true;
  } else if (!kaInternet) {
    statusi = `${PA_INTERNET_ZERI.titulli}: pyetja mbetet në ekran`;
  } else {
    statusi = "Radha jote: prek mikrofonin dhe fol";
    radha = "ti";
  }

  const onFoliMbaroi = useCallback(
    (id: string) => {
      const [celesi, pjesa] = id.split(":");
      if (celesi !== "mbyllja" && !/^a\d+$/.test(celesi)) return;
      pjesaMbaroi(celesi as CelesiIZerit);
      if (pjesa === "0" && rezerva.current === celesi) {
        rezerva.current = null;
        luajRezerven(celesi as CelesiIZerit);
      } else if (pjesa === "0" && lokalPas.current === celesi) {
        // Rrjedha u pre nga kuota: pyetjen e plotë e thotë telefoni (pjesa e dytë e thënies).
        lokalPas.current = null;
        if (!provoZerinETelefonit(celesi as CelesiIZerit, "kuota", true)) pjesaMbaroi(celesi as CelesiIZerit);
      }
    },
    [luajRezerven, pjesaMbaroi, provoZerinETelefonit],
  );
  const onFoliFilloi = useCallback((id: string) => {
    // Pranimi s'e ndryshon statusin ("po mendon" mbetet); vetëm pjesët e thënies aktuale e bëjnë "Po flet".
    if (!thenia.current || id.split(":")[0] !== thenia.current.celesi) return;
    setDuhetPrekje(false);
    setFlet(true);
  }, []);
  const onGabim = useCallback(() => kaloTeShkruaj(`${pamja.emri} s'u hap. Vazhdo me shkrim.`), [kaloTeShkruaj, pamja.emri]);

  return {
    /** Shënimi i vetëm i qetë (ose null); PaneliIZerit e tregon nën statusin. */
    shenimi,
    faqjaGati,
    onGati: () => setFaqjaGati(true), // edhe kur avatari s'u ngarkua: unaza flet njësoj
    // Faqja po rihapet (sistemi e mbylli procesin): çka po thuhej s'do të mbarojë kurrë, radha kalon te kandidati.
    onRinisje: () => {
      const th = thenia.current;
      setFaqjaGati(false);
      if (th) mbaroiThenia(th.celesi);
    },
    onFoliFilloi,
    onFoliMbaroi,
    onPrek: () => setDuhetPrekje(true),
    onGabim,
    regjistron: regjistruesi.regjistron,
    niveli: regjistruesi.niveli,
    radhaJote,
    flet,
    /** Pyetja po thuhet me zërin e telefonit: unaza "po flet" në vend të buzëve, dhe këshilla për zërin në iPhone. */
    lokal,
    mendon,
    statusi,
    radha,
    kaInternet,
    leja,
    lejaVazhdo,
    lejaJo,
    lejaHapCilesimet,
    lejaVazhdoMeShkrim,
    prekMikrofonin,
    anuloRegjistrimin,
    ndaloFolesin,
    perseritPyetjen,
  };
}
