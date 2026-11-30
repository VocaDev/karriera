// "A jam gati?" (WP3, bordi: ekrani 25 pritja, ekrani 12 rezultati). Hapet nga detajet e punës: /gati/<puna_id>.
// Nëse kjo punë është llogaritur më parë, tregohet rezultati i fundit pa e thirrur AI-në; përndryshe AI-ja nis
// menjëherë (vetëm nëse ka CV). Rezultati ka historinë (+12 nga herë e kaluar), Çka ke / Çka të mungon dhe hapat si
// veprime të vërteta. Numrat vijnë vetëm nga rreshtat e vërtetë të tabelës gatishmeria.
import * as WebBrowser from "expo-web-browser";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  Butoni,
  dataEPlote,
  HistoriaERreshtit,
  NdryshimiChip,
  Pritja,
  Qendra,
  RreshtiIHapit,
  SkeletiILeximit,
  type VeprimiNeRresht,
} from "@/components/GatiPjeset";
import { useNjoftim } from "@/components/Njoftimet";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import Prekshme from "@/components/Prekshme";
import { RrugaEMadhe } from "@/components/RrugaEGatishmerise";
import { Chip, Faqja, GatiMadhe, IKONAT, Ikona, Karta, Lista, Rreshti, T } from "@/components/ui";
import {
  cvEFundit,
  bazaERezultatit,
  GabimKufiri,
  GabimPaCV,
  GabimPaKerkesa,
  gatishmeriaEFundit,
  gatishmeriaPerPune,
  gjykimiIPerqindjes,
  historiaEPunes,
  KUFIRI_DITOR_GATI,
  kohaERivendosjes,
  lexoKufirin,
  llogaritGatishmerine,
  ndryshimiKundrejtParaprakut,
  punaKaKerkesa,
  veprimiIHapit,
  type CvEFundit,
  type Gatishmeria,
  type Kufiri,
  type Prova,
} from "@/lib/gati";
import { lexoShenjat, ruajShenjat } from "@/lib/gati-hapat";
import { lexoProgresinMeso, mesoPerPunen, rrugaMesoMe } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import { useSesioni } from "@/lib/sesioni";
import { KOHA, useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { lexoGatinPerPune, ruajGatin, type SnapshotGati } from "@/lib/snapshot";
import { gjePunen, type Puna } from "@/lib/punet";
import { lexoListenEPunes } from "@/lib/punet-kesh";
import { paInternet as mesazhiPaInternet, PA_INTERNET_SHKURT, tekstiIPlote, VONON } from "@/lib/mesazhet";
import { eshteGabimKohe, eshteGabimRrjeti, KOHA_E_AI, KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { eshteNumriIPare, fjaliaENdryshimit as fjaliaENdryshimitPer, fjaliaENumritTePare } from "@/lib/gati-momentet";
import ShpjegimiINumrit from "@/components/ShpjegimiINumrit";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { HAPESIRA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

type Gjendja =
  | { lloji: "duke_lexuar" }
  | { lloji: "gabim_leximi"; mesazhi: string }
  | { lloji: "pa_pune" }
  | { lloji: "pa_cv"; puna: Puna }
  // Ka CV, s'ka rezultat: pyetet para se të harxhohet një nga kontrollet ditore (s'niset vetë kur hapet ekrani).
  | { lloji: "pyet"; puna: Puna; cv: CvEFundit }
  | { lloji: "pa_kerkesa"; puna: Puna; cv: CvEFundit | null; iFundit: Gatishmeria | null }
  | { lloji: "llogarit"; puna: Puna; cv: CvEFundit }
  | { lloji: "gabim_ai"; puna: Puna; cv: CvEFundit; mesazhi: string; iFundit: Gatishmeria | null }
  | { lloji: "kufiri"; puna: Puna; cv: CvEFundit; kufiri: Kufiri | null; iFundit: Gatishmeria | null }
  | { lloji: "rezultati"; puna: Puna; cv: CvEFundit | null; rezultati: Gatishmeria; kesh?: { punaIPlote: boolean } };

type GjendjaERezultatit = Extract<Gjendja, { lloji: "rezultati" }>;

/** Pa internet (ose pa përgjigje): rezultati i fundit i ruajtur në telefon për këtë punë, ose null nëse s'ka. */
async function rezultatiNgaKeshi(punaId: string): Promise<GjendjaERezultatit | null> {
  const hyrja = await lexoGatinPerPune(punaId);
  if (!hyrja) return null;
  const k: SnapshotGati = hyrja.te_dhenat;
  const eRuajtur = (await lexoListenEPunes())?.find((p) => p.id === punaId) ?? null;
  const puna: Puna = eRuajtur ?? {
    id: k.puna.id,
    titulli: k.puna.titulli,
    kompania: k.puna.kompania,
    qyteti: "",
    roli: "Tjetër",
    pershkrimi: "",
    aftesite: [],
    burimi: "portal",
    krijuar_me: k.llogaritur_me,
    pronari_id: null,
    linku: null,
    portali: null,
    afati: null,
    aktive: true,
    kerkesat: null,
    private: false,
  };
  return {
    lloji: "rezultati",
    puna,
    cv: null,
    kesh: { punaIPlote: eRuajtur !== null },
    rezultati: {
      id: k.rezultati_id ?? `kesh-${punaId}`,
      puna_id: punaId,
      cv_id: null,
      burimi: k.burimi ?? "cv",
      intervista_id: null,
      perqindja: k.perqindja,
      ke: k.ke,
      mungon: k.mungon,
      hapat: k.hapat,
      arsyeja: k.arsyeja,
      modeli: "kesh",
      krijuar_me: k.llogaritur_me,
    },
  };
}

const eProva = (r: Gatishmeria): Prova => ({ id: r.id, perqindja: r.perqindja, burimi: r.burimi, krijuar_me: r.krijuar_me });

export default function GatiEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <GatiPerPune key={id} id={id} />;
}

function GatiPerPune({ id }: { id: string }) {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const { kaInternet, sapuKthye } = useRrjeti();
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: "duke_lexuar" });
  const [historia, setHistoria] = useState<Prova[]>([]); // kontrollet e kësaj pune, më i riu i pari
  // Numri i mëparshëm kur një kontroll i ri sapo mbaroi: unaza numëron lart prej tij (vetëm për këtë rezultat).
  const [ngritja, setNgritja] = useState<{ id: string; nga: number; mungonMeParë: string[] } | null>(null);
  // Rezultati që sapo u llogarit (jo i lexuar nga serveri): për "Numri yt i parë" (UX #3).
  const [iRiId, setIRiId] = useState<string | null>(null);
  const [kufiri, setKufiri] = useState<Kufiri | null>(null); // null = s'dihet (funksioni i vjetër ose pa internet)
  // "Te punët" kthehet te tab-i ekzistues (dismissTo), s'e monton një tab bar të dytë me replace (crash-i A2 i QA-së).
  const kthehuTePunet = () => router.dismissTo("/pune");
  const aktiv = useRef(true);
  const radhaELeximit = useRef(0);
  const gjendjaRef = useRef(gjendja);
  // Një thirrje e AI-së në të njëjtën kohë: prekja e dyfishtë ose efekti i dyfishtë s'e harxhojnë kufirin dy herë.
  const dukeLlogaritur = useRef(false);
  // Kufiri lexohet një herë kur del rezultati (pa AI); pas një llogaritjeje e jep vetë përgjigjja.
  const kufiriIPyetur = useRef(false);

  useEffect(() => {
    gjendjaRef.current = gjendja;
  }, [gjendja]);

  useEffect(() => {
    aktiv.current = true;
    return () => {
      aktiv.current = false;
    };
  }, []);

  // Thërret AI-në (numërohet te kufiri ditor). iFundit: rezultati që kthehet nëse kjo provë dështon.
  const llogarit = useCallback(async (puna: Puna, cv: CvEFundit, iFundit: Gatishmeria | null) => {
    if (dukeLlogaritur.current) return;
    // Shpallje pa çka të krahasohet: s'thirret AI-ja dhe s'harxhohet asnjë kontroll (e njëjta rregull si te serveri).
    if (!punaKaKerkesa(puna)) {
      setGjendja({ lloji: "pa_kerkesa", puna, cv, iFundit });
      return;
    }
    dukeLlogaritur.current = true;
    radhaELeximit.current++;
    setGjendja({ lloji: "llogarit", puna, cv });
    try {
      // Ruajtësi i kohës: një lidhje që varet bëhet gabim me "Provo përsëri", jo rrotë pa fund.
      const { rezultati, kufiri: kufiriRi } = await meKohe(llogaritGatishmerine(puna.id), KOHA_E_AI, VONON.gati);
      if (!aktiv.current) return;
      // Rritja ka haptikun e vet kur numërimi mbaron (UX #2); përndryshe sukses menjëherë.
      if (!(iFundit && rezultati.perqindja > iFundit.perqindja)) prekja.sukses();
      kufiriIPyetur.current = kufiriRi !== null;
      if (kufiriRi) setKufiri(kufiriRi);
      setHistoria((h) => [eProva(rezultati), ...h.filter((p) => p.id !== rezultati.id)]);
      setNgritja(iFundit ? { id: rezultati.id, nga: iFundit.perqindja, mungonMeParë: iFundit.mungon.map((m) => m.aftesia) } : null);
      setIRiId(rezultati.id);
      setGjendja({ lloji: "rezultati", puna, cv, rezultati });
    } catch (e) {
      if (!aktiv.current) return;
      prekja.gabim();
      if (e instanceof GabimPaCV) {
        setGjendja({ lloji: "pa_cv", puna });
        return;
      }
      if (e instanceof GabimPaKerkesa) {
        setGjendja({ lloji: "pa_kerkesa", puna, cv, iFundit });
        return;
      }
      if (e instanceof GabimKufiri) {
        if (e.kufiri) setKufiri(e.kufiri);
        setGjendja({ lloji: "kufiri", puna, cv, kufiri: e.kufiri, iFundit });
        return;
      }
      const mesazhi = e instanceof Error ? e.message : "Llogaritja dështoi. Provo përsëri.";
      setGjendja({ lloji: "gabim_ai", puna, cv, mesazhi, iFundit });
    } finally {
      dukeLlogaritur.current = false;
    }
  }, []);

  // Lexon punën, rezultatin e fundit, historinë dhe CV-në (pa AI). Pa rezultat dhe me CV: pyet para se ta nisë AI-në.
  const lexo = useCallback(() => {
    const radha = ++radhaELeximit.current;
    const aktual = () => aktiv.current && radhaELeximit.current === radha;
    void meKohe(historiaEPunes(id), KOHA_E_LEXIMIT).then(
      (h) => { if (aktual()) setHistoria(h); },
      () => {},
    );
    meKohe(
      Promise.all([
        gjePunen(id),
        gatishmeriaEFundit(id),
        cvEFundit(),
      ]),
      KOHA_E_LEXIMIT,
      VONON.gati,
    )
      .then(([puna, rezultati, cv]) => {
        if (!aktual()) return;
        if (!puna) setGjendja({ lloji: "pa_pune" });
        else if (rezultati) setGjendja({ lloji: "rezultati", puna, cv, rezultati });
        else if (!cv) setGjendja({ lloji: "pa_cv", puna });
        else setGjendja({ lloji: "pyet", puna, cv });
      })
      .catch(async (e: unknown) => {
        // Pa internet ose pa përgjigje në kohë: rezultati i fundit i ruajtur në telefon, nëse e kemi.
        if (eshteGabimRrjeti(e) || eshteGabimKohe(e)) {
          const kesh = await rezultatiNgaKeshi(id);
          if (!aktual()) return;
          if (kesh) {
            setHistoria([]);
            setGjendja(kesh);
            return;
          }
        }
        if (!aktual()) return;
        setGjendja({ lloji: "gabim_leximi", mesazhi: e instanceof Error ? e.message : "Gabim i panjohur." });
      });
  }, [id]);

  useEffect(() => {
    lexo();
  }, [lexo]);

  // Rezultati që shihet (i lexuar ose i sapollogaritur) ruhet në telefon, për Përmbledhjen ime pa internet.
  const rezultatiIRuajtur = gjendja.lloji === "rezultati" && !gjendja.kesh ? gjendja.rezultati : null;
  const punaERuajtur = gjendja.lloji === "rezultati" && !gjendja.kesh ? gjendja.puna : null;
  useEffect(() => {
    if (rezultatiIRuajtur && punaERuajtur) void ruajGatin(rezultatiIRuajtur, punaERuajtur);
  }, [rezultatiIRuajtur, punaERuajtur]);

  // Interneti u kthye pas një leximi të dështuar: rilexon vetë (leximi s'përdor AI, s'ha nga kufiri).
  // Llogaritja e AI-së s'niset vetë: e nis përdoruesi me "Provo përsëri".
  useEffect(() => {
    if (!sapuKthye) return;
    const g = gjendjaRef.current;
    if ((g.lloji === "gabim_leximi" && eshteGabimRrjeti(g.mesazhi)) || (g.lloji === "rezultati" && g.kesh)) {
      // gabim pa internet, ose kopja e ruajtur në telefon: lexohet përsëri nga serveri
      setGjendja({ lloji: "duke_lexuar" });
      lexo();
    }
  }, [sapuKthye, lexo]);

  // Sa kontrolle kanë mbetur: një pyetje pa AI sa del rezultati (nëse funksioni e njeh; përndryshe mbetet null).
  useEffect(() => {
    if ((gjendja.lloji !== "rezultati" && gjendja.lloji !== "pyet") || kufiriIPyetur.current) return;
    kufiriIPyetur.current = true;
    lexoKufirin().then((k) => {
      if (aktiv.current && k) setKufiri(k);
    });
  }, [gjendja.lloji]);

  // Kur kthehesh këtu (nga CV-ja ose nga intervista), rilexo pa AI: CV-ja e re ose gatishmëria e re
  // që shkroi intervista (burimi "intervista") duken menjëherë.
  useFocusEffect(
    useCallback(() => {
      const g = gjendjaRef.current;
      if (g.lloji === "pa_cv" || g.lloji === "pa_kerkesa") {
        lexo(); // CV-ja e re, ose teksti i shpalljes që sapo u shtua
        return;
      }
      if (g.lloji !== "rezultati") return;
      const radha = ++radhaELeximit.current;
      let neFokus = true;
      const aktual = () => neFokus && aktiv.current && radhaELeximit.current === radha;

      void meKohe(historiaEPunes(id), KOHA_E_LEXIMIT).then(
        (h) => { if (aktual()) setHistoria(h); },
        () => {},
      );
      void meKohe(cvEFundit(), KOHA_E_LEXIMIT).then(
        (cv) => {
          if (!aktual()) return;
          setGjendja((m) => {
            if (m.lloji === "rezultati") return { ...m, cv };
            if (m.lloji !== "pa_cv" && m.lloji !== "pyet") return m;
            return cv ? { lloji: "pyet", puna: m.puna, cv } : { lloji: "pa_cv", puna: m.puna };
          });
        },
        () => {},
      );
      void meKohe(gatishmeriaEFundit(id), KOHA_E_LEXIMIT).then(
        (rezultati) => {
          if (!aktual()) return;
          setGjendja((m) => {
            if (m.lloji !== "rezultati") return m;
            if (rezultati) return { lloji: "rezultati", puna: m.puna, cv: m.cv, rezultati };
            return m.cv ? { lloji: "pyet", puna: m.puna, cv: m.cv } : { lloji: "pa_cv", puna: m.puna };
          });
        },
        () => {},
      );
      return () => { neFokus = false; };
    }, [id, lexo]),
  );

  switch (gjendja.lloji) {
    case "duke_lexuar":
      return <SkeletiILeximit />;

    case "gabim_leximi": {
      const paInternet = eshteGabimRrjeti(gjendja.mesazhi);
      const vonon = !paInternet && eshteGabimKohe(gjendja.mesazhi);
      const pa = mesazhiPaInternet("s'mund ta shfaqim gatishmërinë tënde tani");
      return (
        <Qendra>
          <T pesha="trashe" madhesia={17}>
            {paInternet ? pa.titulli : vonon ? VONON.titulli : "S'u lexua \"A jam gati?\""}
          </T>
          <T zbehur madhesia={14} style={styles.qendroj} accessibilityLiveRegion="polite">
            {paInternet ? tekstiIPlote(pa) : vonon ? `${gjendja.mesazhi} ${VONON.bere}` : gjendja.mesazhi}
          </T>
          <Butoni
            teksti="Provo përsëri"
            onPress={() => {
              setGjendja({ lloji: "duke_lexuar" });
              lexo();
            }}
          />
        </Qendra>
      );
    }

    case "pa_pune":
      return (
        <Qendra>
          <T pesha="trashe" madhesia={17}>
            Kjo punë nuk u gjet
          </T>
          <T zbehur madhesia={14} style={styles.qendroj}>
            Ndoshta shpallja është hequr. Zgjidh një punë tjetër nga lista.
          </T>
          <Butoni teksti="Te punët" onPress={() => kthehuTePunet()} />
        </Qendra>
      );

    case "pa_cv":
      return (
        <Qendra>
          <View style={[styles.ikonaEMadhe, { backgroundColor: t.karta2 }]}>
            <Ikona emri={IKONAT.dokumenti} madhesia={30} ngjyra={t.zbehur} />
          </View>
          <T pesha="trashe" madhesia={20} style={styles.qendroj}>
            Së pari, CV-ja jote
          </T>
          <T zbehur madhesia={14.5} style={styles.qendroj}>
            Që ta dish sa je gati për &quot;{gjendja.puna.titulli}&quot;, AI-ja duhet ta krahasojë CV-në tënde me
            shpalljen. Ngarko PDF-në ose ndërtoje me AI, pastaj kthehu këtu.
          </T>
          <Butoni teksti="Ngarko CV-në" onPress={() => router.push("/cv")} />
          <Butoni teksti="Nuk kam CV · Ndërtoje me AI" dytesor onPress={() => router.push("/cv/ndertoje")} />
        </Qendra>
      );

    case "pa_kerkesa": {
      const { puna, cv, iFundit } = gjendja;
      const linkuIShpalljes = puna.linku && /^https?:\/\//i.test(puna.linku) ? puna.linku : null;
      return (
        <Qendra>
          <View style={[styles.ikonaEMadhe, { backgroundColor: t.karta2 }]}>
            <Ikona emri={IKONAT.info} madhesia={30} ngjyra={t.zbehur} />
          </View>
          <T pesha="trashe" madhesia={18} style={styles.qendroj}>
            S&apos;kemi çka të krahasojmë
          </T>
          <T zbehur madhesia={14} style={styles.qendroj}>
            {puna.private
              ? `Për "${puna.titulli}" ke vetëm linkun, jo tekstin e shpalljes. Ngjite tekstin dhe AI-ja e krahason me CV-në tënde.`
              : `Shpallja "${puna.titulli}" s'thotë mjaftueshëm se çka kërkon, prandaj s'mund ta krahasojmë me CV-në tënde. Hape shpalljen origjinale ose zgjidh një punë tjetër.`}{" "}
            Ky kontroll s&apos;e ka harxhuar asnjërin nga kontrollet e tua.
          </T>
          {puna.private ? (
            <Butoni
              teksti="Shto tekstin e shpalljes"
              onPress={() => router.push({ pathname: "/pune/teksti", params: { id: puna.id } })}
            />
          ) : linkuIShpalljes ? (
            <Butoni
              teksti="Hape shpalljen"
              onPress={() => {
                WebBrowser.openBrowserAsync(linkuIShpalljes).catch(() => njofto("S'u hap shpallja. Provo përsëri.", "gabim"));
              }}
            />
          ) : null}
          {iFundit && (
            <Butoni
              teksti="Shiko rezultatin e fundit"
              dytesor
              onPress={() => setGjendja({ lloji: "rezultati", puna, cv, rezultati: iFundit })}
            />
          )}
          <Butoni teksti="Te punët" dytesor onPress={() => kthehuTePunet()} />
        </Qendra>
      );
    }

    case "pyet": {
      const { puna, cv } = gjendja;
      const mbeten = kufiri ? Math.max(0, kufiri.maks - kufiri.perdorur) : null;
      return (
        <Qendra>
          <View style={[styles.ikonaEMadhe, { backgroundColor: t.karta2 }]}>
            <Ikona emri={IKONAT.grafiku} madhesia={30} ngjyra={t.theksi} />
          </View>
          <T pesha="trashe" madhesia={20} style={styles.qendroj} accessibilityRole="header">
            Sa je gati për këtë punë?
          </T>
          <T zbehur madhesia={14.5} style={styles.qendroj}>
            AI-ja e krahason CV-në tënde (versioni {cv.versioni}) me &quot;{puna.titulli}&quot;. Zgjat 10–40 sekonda dhe
            përdor 1 nga {kufiri?.maks ?? KUFIRI_DITOR_GATI} kontrollet e 24 orëve
            {mbeten !== null ? ` (të kanë mbetur ${mbeten})` : ""}.
          </T>
          <Butoni
            teksti="Kontrollo tani"
            jashtePune={!kaInternet}
            hint={!kaInternet ? "Pa internet" : undefined}
            onPress={() => {
              if (!kaInternet) {
                prekja.lehte();
                njofto(PA_INTERNET_SHKURT, "info");
                return;
              }
              llogarit(puna, cv, null);
            }}
          />
          <Butoni teksti="Jo tani" dytesor onPress={() => (router.canGoBack() ? router.back() : kthehuTePunet())} />
        </Qendra>
      );
    }

    case "llogarit":
      return (
        <View style={styles.flex}>
          <View style={styles.shiriti}>
            <ShiritiPaInternet
              teksti={mesazhiPaInternet("kontrolli mund të dështojë", false).cfare}
              style={styles.shiritiLart}
            />
          </View>
          <Pritja puna={gjendja.puna} cv={gjendja.cv} />
        </View>
      );

    case "kufiri": {
      const { puna, iFundit, kufiri: k } = gjendja;
      const kur = kohaERivendosjes(k?.rivendoset ?? null);
      return (
        <Qendra>
          <View style={[styles.ikonaEMadhe, { backgroundColor: t.karta2 }]}>
            <Ikona emri={IKONAT.alarm} madhesia={30} ngjyra={t.zbehur} />
          </View>
          <T pesha="trashe" madhesia={18} style={styles.qendroj}>
            Ke përdorur të gjitha kontrollet
          </T>
          <T zbehur madhesia={14} style={styles.qendroj} accessibilityLiveRegion="polite">
            {k ? `${k.perdorur} nga ${k.maks}` : `${KUFIRI_DITOR_GATI} nga ${KUFIRI_DITOR_GATI}`} kontrolle në 24 orët e
            fundit.{" "}
            {kur
              ? `Një vend lirohet ${kur}.`
              : "Një vend lirohet brenda 24 orësh nga kontrolli më i vjetër."}
          </T>
          {iFundit ? (
            <Butoni
              teksti="Shiko rezultatin e fundit"
              onPress={() => setGjendja({ lloji: "rezultati", puna, cv: gjendja.cv, rezultati: iFundit })}
            />
          ) : (
            <Butoni teksti="Te punët" dytesor onPress={() => kthehuTePunet()} />
          )}
        </Qendra>
      );
    }

    case "gabim_ai": {
      const { puna, cv, iFundit } = gjendja;
      const paInternet = eshteGabimRrjeti(gjendja.mesazhi);
      const vonon = !paInternet && eshteGabimKohe(gjendja.mesazhi);
      const pa = mesazhiPaInternet("kontrolli nuk u mbaroi", false);
      return (
        <Qendra>
          <View style={[styles.ikonaEMadhe, { backgroundColor: t.karta2 }]}>
            <Ikona emri={IKONAT.alarm} madhesia={30} ngjyra={t.keq} />
          </View>
          <T pesha="trashe" madhesia={18} style={styles.qendroj}>
            {paInternet ? pa.titulli : vonon ? VONON.titulli : "S'u llogarit gatishmëria"}
          </T>
          <T zbehur madhesia={14} style={styles.qendroj} accessibilityLiveRegion="polite">
            {paInternet ? tekstiIPlote(pa) : vonon ? `${gjendja.mesazhi} ${VONON.bere}` : gjendja.mesazhi}
          </T>
          <Butoni
            teksti="Provo përsëri"
            jashtePune={paInternet && !kaInternet}
            hint={paInternet && !kaInternet ? "Pa internet" : undefined}
            onPress={() => {
              if (paInternet && !kaInternet) {
                prekja.lehte();
                njofto(PA_INTERNET_SHKURT, "info");
                return;
              }
              llogarit(puna, cv, iFundit);
            }}
          />
          {iFundit && (
            <Butoni
              teksti="Shiko rezultatin e fundit"
              dytesor
              onPress={() => setGjendja({ lloji: "rezultati", puna, cv, rezultati: iFundit })}
            />
          )}
        </Qendra>
      );
    }

    case "rezultati": {
      const { puna, cv, rezultati } = gjendja;
      return (
        <Rezultati
          puna={puna}
          cv={cv}
          rezultati={rezultati}
          kesh={gjendja.kesh ?? null}
          historia={historia}
          ngaPerqindja={ngritja?.id === rezultati.id ? ngritja.nga : undefined}
          mungonMeParë={ngritja?.id === rezultati.id ? ngritja.mungonMeParë : null}
          iRi={iRiId === rezultati.id}
          kufiri={kufiri}
          paInternet={!kaInternet}
          onRillogarit={() => {
            if (cv) {
              llogarit(puna, cv, rezultati);
            } else if (gjendja.kesh) {
              // kopja e ruajtur s'e njeh CV-në: lexo nga serveri (ky e vendos cv-në ose pa_cv)
              setGjendja({ lloji: "duke_lexuar" });
              lexo();
            } else {
              setGjendja({ lloji: "pa_cv", puna });
            }
          }}
        />
      );
    }
  }
}


// ---------- Rezultati (bordi 12) ----------
// Një ekran, si në bord: numri, rruga me emra, çka ke / çka të mungon si etiketa, 2 hapat e parë, dhe
// "Praktiko intervistën" gjithmonë e dukshme poshtë. Arsyeja, dëshmitë dhe "si ta mbyllësh" janë te "Detajet".

const HAPAT_E_DUKSHEM = 2;

function Rezultati({
  puna,
  cv,
  rezultati,
  kesh,
  historia,
  ngaPerqindja,
  mungonMeParë,
  iRi,
  kufiri,
  paInternet,
  onRillogarit,
}: {
  puna: Puna;
  cv: CvEFundit | null;
  rezultati: Gatishmeria;
  kesh: { punaIPlote: boolean } | null; // rezultati u lexua nga telefoni (pa internet), jo nga serveri
  historia: Prova[];
  /** Numri para kontrollit që sapo mbaroi: unaza numëron lart prej tij kur u rrit. */
  ngaPerqindja?: number;
  /** Çka mungonte te kontrolli i mëparshëm (kur e dimë): rënia emëron mungesën e re (UX #12). */
  mungonMeParë: string[] | null;
  /** Rezultat i sapollogaritur në këtë ekran. */
  iRi: boolean;
  kufiri: Kufiri | null;
  paInternet: boolean;
  onRillogarit: () => void;
}) {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const qetesi = useReducedMotion();
  const fundi = useSafeAreaInsets().bottom;
  // Mëso: burimet falas për çka mungon, dhe a është bërë hapi "Mëso" i rrugës (src/lib/meso.ts).
  const { sesioni } = useSesioni();
  const progresiMeso = useLeximin(lexoProgresinMeso, sesioni?.user.id ?? "mysafir", !!sesioni);
  const meso = mesoPerPunen(rezultati.mungon, progresiMeso.teDhenat ?? new Map());
  const { stili: stiliIDridhjes, dridhu } = useDridhja();
  const [bere, setBere] = useState<number[]>([]);
  const [teGjithaHapat, setTeGjithaHapat] = useState(false);
  const [detajet, setDetajet] = useState(false);

  const nga = rezultati.burimi === "intervista" ? "Pas intervistës" : "Nga CV-ja";
  const delta = ndryshimiKundrejtParaprakut(historia, rezultati);
  const fjaliaENdryshimit = fjaliaENdryshimitPer({
    delta,
    burimi: rezultati.burimi,
    mungon: rezultati.mungon.map((m) => m.aftesia),
    mungonMeParë,
    arsyeja: rezultati.arsyeja,
  });
  const rritjeTani = ngaPerqindja !== undefined && rezultati.perqindja > ngaPerqindja;

  // "Numri yt i parë" (UX #3): një herë për llogari, kur ky është kontrolli i parë i sapollogaritur në gjithë llogarinë.
  const [numriIPare, setNumriIPare] = useState(false);
  const uid = sesioni?.user.id ?? null;
  useEffect(() => {
    if (!iRi || !uid) return;
    let gjalle = true;
    const celesi = `karriera.numriIPare.${uid}`;
    Promise.all([AsyncStorage.getItem(celesi).catch(() => "1"), gatishmeriaPerPune().catch(() => null)]).then(([flamuri, punet]) => {
      // Pa listën e punëve s'e dimë a është vërtet i pari: s'e themi.
      if (!gjalle || punet === null) return;
      const po = eshteNumriIPare({ iRi, punetMeRezultat: punet.size, historiaEPunes: historia.length, shfaqurMeParë: flamuri !== null });
      if (po) setNumriIPare(true);
      if (flamuri === null) void AsyncStorage.setItem(celesi, "1").catch(() => {});
    });
    return () => {
      gjalle = false;
    };
    // Vetëm kur del një rezultat i ri; historia lexohet në atë moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iRi, uid, rezultati.id]);
  // CV-ja është ndërruar pas kësaj llogaritjeje: numri mund të mos jetë më i saktë.
  const cvMeERe =
    cv !== null &&
    (rezultati.cv_id === null || rezultati.cv_id !== cv.id) &&
    new Date(cv.krijuar_me).getTime() > new Date(rezultati.krijuar_me).getTime();

  // Shenjat "e bëra" janë të jotat: lexohen nga telefoni për këtë rezultat (hapat ndryshojnë me çdo llogaritje).
  useEffect(() => {
    let gjalle = true;
    lexoShenjat(puna.id, rezultati.id).then((b) => {
      if (gjalle) setBere(b);
    });
    return () => {
      gjalle = false;
    };
  }, [puna.id, rezultati.id]);

  function ndryshoShenjen(i: number) {
    prekja.zgjedhje();
    const tjeter = bere.includes(i) ? bere.filter((x) => x !== i) : [...bere, i];
    setBere(tjeter);
    ruajShenjat(puna.id, rezultati.id, tjeter);
  }

  const baza = bazaERezultatit(puna);
  const praktiko = () => router.push({ pathname: "/intervista", params: { puna: puna.id } });
  const linku = puna.linku && /^https?:\/\//i.test(puna.linku) ? puna.linku : null;

  // Intervista ka butonin e vet poshtë, prandaj hapi i intervistës s'e përsërit.
  function veprimiPer(hapi: string): VeprimiNeRresht | null {
    switch (veprimiIHapit(hapi)) {
      case "cv":
        return { teksti: "Përmirëso CV-në", ikona: IKONAT.dokumenti, onPress: () => router.push("/cv") };
      case "apliko":
        if (!linku || !puna.aktive) return null; // pa lidhje, ose shpallja s'pranon më: hapi mbetet tekst
        return {
          teksti: "Apliko",
          ikona: IKONAT.linku,
          onPress: () => {
            WebBrowser.openBrowserAsync(linku).catch(() => njofto("S'u hap shpallja. Provo përsëri.", "gabim"));
          },
        };
      default:
        return null;
    }
  }

  const hapat = teGjithaHapat ? rezultati.hapat : rezultati.hapat.slice(0, HAPAT_E_DUKSHEM);
  const teFshehura = rezultati.hapat.length - HAPAT_E_DUKSHEM;

  // Kufiri ditor: njohim vetëm çka na jep funksioni; pa të, tregojmë vetëm kufirin e përgjithshëm.
  const arritur = kufiri !== null && kufiri.perdorur >= kufiri.maks;
  const kur = kufiri ? kohaERivendosjes(kufiri.rivendoset) : null;
  const cvPaNdryshuar = !cvMeERe && rezultati.burimi === "cv";
  let nenButonin: string;
  if (paInternet) {
    nenButonin = "Lidhu me internet për ta kontrolluar përsëri. Rezultati yt i fundit mbetet këtu.";
  } else if (arritur) {
    nenButonin = `Ke përdorur ${kufiri.perdorur} nga ${kufiri.maks} kontrolle në 24 orët e fundit.${
      kur ? ` Një vend lirohet ${kur}.` : ""
    }`;
  } else if (kufiri) {
    nenButonin = `Ke përdorur ${kufiri.perdorur} nga ${kufiri.maks} kontrolle në 24 orët e fundit. Një kontroll i ri zgjat 10–40 sekonda.`;
  } else {
    nenButonin = `Kufiri: ${KUFIRI_DITOR_GATI} kontrolle në 24 orë. Një kontroll i ri zgjat 10–40 sekonda.`;
  }
  if (cvPaNdryshuar && !arritur && !paInternet) {
    nenButonin += " CV-ja s'ka ndryshuar që nga ky kontroll, prandaj numri do dalë afërsisht i njëjtë.";
  }

  return (
    <View style={styles.flex}>
      <Faqja>
        <ShiritiPaInternet teksti={mesazhiPaInternet("po ta shfaqim rezultatin që e pe herën e fundit", false).cfare} />
        <View style={styles.koka}>
          {numriIPare && (
            <T pesha="trashe" madhesia={14} ngjyra={t.theksiTekst} accessibilityRole="header">
              Numri yt i parë
            </T>
          )}
          <View style={styles.unazaMeNdihme}>
            {/* Bordi 12 (dir-d `.rd.lg`): numri i madh 64/800 dhe "gati", pa unazë. */}
            <GatiMadhe perqindja={rezultati.perqindja} />
            {/* "?" pranë numrit të AI-së (UX #14). */}
            <View style={styles.ndihma}>
              <ShpjegimiINumrit lloji="gatishmeria" />
            </View>
          </View>
          <T pesha="trashe" madhesia={18} style={[styles.qendroj, styles.gjykimi]} accessibilityRole="header">
            {gjykimiIPerqindjes(rezultati.perqindja)}
          </T>
          <T zbehur madhesia={14} style={styles.qendroj}>
            {puna.titulli}, {puna.kompania}
          </T>
          <View style={styles.chipat}>
            <Chip teksti={`${nga} · ${dataEPlote(rezultati.krijuar_me)}`} />
            {kesh && <Chip teksti="Kopja e ruajtur në telefon" />}
            {delta !== null && delta > 0 && <NdryshimiChip delta={delta} pasNumerimit={rritjeTani} />}
          </View>
          {/* Çka do të thotë ndryshimi, me fjalë (UX #2, #12): rritja lavdërohet, rënia shpjegohet me të dhënat. */}
          {fjaliaENdryshimit && (
            <T madhesia={14.5} style={styles.qendroj}>
              {fjaliaENdryshimit}
            </T>
          )}
          {numriIPare && (
            <View style={styles.iPari}>
              <T madhesia={15} style={styles.qendroj}>
                {fjaliaENumritTePare({
                  perqindja: rezultati.perqindja,
                  titulli: puna.titulli,
                  ke: rezultati.ke.length,
                  mungon: rezultati.mungon.length,
                })}
              </T>
              <T zbehur madhesia={14} style={styles.qendroj}>
                Nga këtu vetëm rritet, kur praktikon.
              </T>
              {rezultati.mungon.length > 0 && (
                <Butoni
                  teksti="Shiko si ta rritësh"
                  onPress={() => router.push(rrugaMesoMe({ puna: puna.id, aftesi: rezultati.mungon[0]?.aftesia }))}
                />
              )}
            </View>
          )}
        </View>

        <RrugaEMadhe tani={rezultati.burimi === "intervista" ? (meso.gati ? 4 : 3) : 2} />

        {cvMeERe && (
          <Karta style={styles.rreshtIkone}>
            <Ikona emri={IKONAT.info} madhesia={18} ngjyra={t.zbehur} />
            <T madhesia={13.5} style={styles.flex}>
              Ke një CV më të re se kjo llogaritje. Kontrollo përsëri për ta parë numrin me CV-në e re.
            </T>
          </Karta>
        )}

        <Karta style={styles.karta}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline}>
            Çka ke{rezultati.ke.length > 0 ? ` · ${rezultati.ke.length}` : ""}
          </T>
          {rezultati.ke.length === 0 ? (
            <T zbehur madhesia={13.5}>
              Asnjë nga kërkesat e kësaj pune s&apos;duket ende qartë në CV-në tënde.
            </T>
          ) : (
            <View style={styles.etiketat}>
              {rezultati.ke.map((k, i) => (
                <EtiketaEAftesise key={`ke-${i}-${k.aftesia}`} teksti={k.aftesia} lloji="ke" />
              ))}
            </View>
          )}
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} style={styles.titulliIDyte}>
            {rezultati.mungon.length === 0
              ? "Çka të mungon"
              : rezultati.mungon.length === 1
                ? "1 gjë për ta mbyllur"
                : `${rezultati.mungon.length} gjëra për t'i mbyllur`}
          </T>
          {rezultati.mungon.length === 0 ? (
            <T zbehur madhesia={13.5}>
              Asgjë thelbësore nga shpallja s&apos;mungon në CV-në tënde.
            </T>
          ) : (
            <View style={styles.etiketat}>
              {rezultati.mungon.map((m, i) => (
                <EtiketaEAftesise key={`mungon-${i}-${m.aftesia}`} teksti={m.aftesia} lloji="mungon" />
              ))}
            </View>
          )}
        </Karta>

        {rezultati.hapat.length > 0 && (
          <View style={styles.karta}>
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} accessibilityRole="header">
              Si ta mbyllësh boshllëkun
            </T>
            {hapat.map((h, i) => (
              <RreshtiIHapit
                key={`hapi-${i}`}
                numri={i + 1}
                teksti={h}
                bere={bere.includes(i)}
                onNdrysho={() => ndryshoShenjen(i)}
                veprimi={veprimiPer(h)}
              />
            ))}
            {teFshehura > 0 && (
              <Prekshme
                accessibilityRole="button"
                accessibilityState={{ expanded: teGjithaHapat }}
                onPress={() => {
                  prekja.zgjedhje();
                  setTeGjithaHapat((v) => !v);
                }}
                style={styles.rreshtiIHapjes}
              >
                <T pesha="gjysme" madhesia={14}>
                  {teGjithaHapat ? "Më pak hapa" : `Edhe ${teFshehura} ${teFshehura === 1 ? "hap" : "hapa"}`}
                </T>
              </Prekshme>
            )}
          </View>
        )}

        <Karta style={styles.kartaPaHapesire}>
          <Prekshme
            accessibilityRole="button"
            accessibilityState={{ expanded: detajet }}
            accessibilityHint="Pse ky numër, dëshmitë nga CV-ja dhe si ta mbyllësh secilën mungesë"
            onPress={() => {
              prekja.zgjedhje();
              setDetajet((v) => !v);
            }}
            style={styles.kokaEDetajeve}
          >
            <View style={styles.flex}>
              <T pesha="trashe" madhesia={15}>
                Detajet
              </T>
              <T zbehur madhesia={13}>
                Pse ky numër, dëshmitë dhe si ta mbyllësh
              </T>
            </View>
            <View style={{ transform: [{ rotate: detajet ? "90deg" : "0deg" }] }}>
              <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
            </View>
          </Prekshme>
          {detajet && (
            <Animated.View entering={qetesi ? undefined : FadeIn.duration(KOHA.mesme)} style={styles.detajet}>
              <T pesha="trashe" madhesia={14}>
                Pse ky numër
              </T>
              <T madhesia={14.5} style={styles.rreshtiGjate}>
                {rezultati.arsyeja}
              </T>
              {/* Mbi çka bazohet numri: pa këtë, "62%" do të ishte një numër i zhveshur. Pa shpalljen e plotë (kopje e ruajtur) s'thuhet gjë. */}
              {(!kesh || kesh.punaIPlote) && (
                <View style={styles.rreshtIkone} accessible accessibilityLabel={baza.teksti}>
                  <Ikona emri={IKONAT.info} madhesia={16} ngjyra={baza.eKufizuar ? t.keq : t.zbehur} />
                  <T zbehur madhesia={13} style={styles.flex}>
                    {baza.teksti}
                  </T>
                </View>
              )}
              <HistoriaERreshtit historia={historia} aktualiId={rezultati.id} />
              {rezultati.ke.map((k, i) =>
                k.deshmia ? (
                  <View
                    key={`d-ke-${i}`}
                    style={styles.rreshtIkone}
                    accessible
                    accessibilityLabel={`E ke: ${k.aftesia}. ${k.deshmia}`}
                  >
                    <View style={[styles.shenja, { backgroundColor: t.karta2 }]}>
                      <Ikona emri={IKONAT.check} madhesia={11} ngjyra={t.ok} />
                    </View>
                    <View style={styles.flex}>
                      <T pesha="gjysme" madhesia={14}>
                        {k.aftesia}
                      </T>
                      <T zbehur madhesia={13}>
                        {k.deshmia}
                      </T>
                    </View>
                  </View>
                ) : null,
              )}
              {rezultati.mungon.map((m, i) => (
                <Fragment key={`d-mungon-${i}`}>
                <View
                  style={styles.rreshtIkone}
                  accessible
                  accessibilityLabel={`Të mungon: ${m.aftesia}. ${m.pse} Si ta mbyllësh: ${m.si}`}
                >
                  <View style={[styles.shenja, { borderWidth: 1.5, borderColor: t.keq }]}>
                    <T pesha="trashe" madhesia={11} ngjyra={t.keq} style={styles.shenjaX}>
                      ✕
                    </T>
                  </View>
                  <View style={[styles.flex, styles.mungon]}>
                    <T pesha="gjysme" madhesia={14}>
                      {m.aftesia}
                    </T>
                    {m.pse ? (
                      <T zbehur madhesia={13}>
                        <T pesha="gjysme" madhesia={13} zbehur>
                          Pse ka rëndësi:{" "}
                        </T>
                        {m.pse}
                      </T>
                    ) : null}
                    {m.si ? (
                      <T madhesia={13}>
                        <T pesha="gjysme" madhesia={13}>
                          Si ta mbyllësh:{" "}
                        </T>
                        {m.si}
                      </T>
                    ) : null}
                  </View>
                </View>
                {/* Rreshti sipër është `accessible`: butoni duhet të jetë vëlla, jo fëmijë, që lexuesi i ekranit ta gjejë. */}
                {(meso.kerkesat[i]?.burimet.length ?? 0) > 0 && (
                  <Prekshme
                    accessibilityRole="button"
                    accessibilityLabel={`Mëso këtë: ${m.aftesia}`}
                    onPress={() => {
                      prekja.zgjedhje();
                      router.push(rrugaMesoMe({ aftesi: m.aftesia, puna: puna.id }));
                    }}
                    style={styles.mesoKete}
                  >
                    <T pesha="trashe" madhesia={13.5}>
                      Mëso këtë
                    </T>
                  </Prekshme>
                )}
                </Fragment>
              ))}
              {/* Intervista e lexon vetë gatishmërinë e fundit të kësaj pune (intervista-nis) dhe i merr çka të mungon si objektiva. */}
              {rezultati.mungon.length > 0 && (
                <T zbehur madhesia={12.5}>
                  Intervista i merr si objektiv për pyetjet:{" "}
                  {rezultati.mungon
                    .slice(0, 3)
                    .map((m) => m.aftesia)
                    .join(", ")}
                  .
                </T>
              )}
              <T zbehur madhesia={12.5}>
                Shenja ✓ te hapat është e jotja dhe mbetet vetëm në këtë telefon: s&apos;e ndryshon përqindjen.
              </T>
            </Animated.View>
          )}
        </Karta>

        {/* "Përgatit dokumentet" (bordi 52): çka kërkon kjo punë kundrejt Dosjes sime. */}
        <Lista>
          <Rreshti
            ikona={IKONAT.dokumenti}
            titulli="Përgatit dokumentet"
            nentitulli="Çka kërkon kjo punë dhe çka ke te Dosja ime"
            onPress={() => router.push({ pathname: "/dosja/pakoja", params: { puna: puna.id } })}
          />
        </Lista>

        <Animated.View style={stiliIDridhjes}>
          <Butoni
            teksti="Kontrollo përsëri"
            dytesor
            jashtePune={arritur || paInternet}
            onPress={() => {
              if (arritur || paInternet) {
                // si çdo gjë e kyçur: dridhje e lehtë, dhe teksti poshtë thotë pse (pa internet, ose kur lirohet kufiri)
                prekja.lehte();
                dridhu();
                return;
              }
              onRillogarit();
            }}
            hint={paInternet ? "Pa internet" : arritur ? "Kufiri ditor u arrit" : "Përdor një nga kontrollet e 24 orëve"}
          />
        </Animated.View>
        <T zbehur madhesia={12} style={styles.qendroj} accessibilityLiveRegion="polite">
          {nenButonin}
        </T>
        <T zbehur madhesia={12} style={styles.qendroj}>
          Vlerësim i AI-së nga CV-ja dhe shpallja, jo garanci punësimi. AI-ja mund të gabojë: krahasoje me shpalljen.
        </T>
        {/* Hapësirë për butonin e dytë të shiritit poshtë, që teksti i fundit të mos mbetet nën të. */}
        {meso.gjithsej > 0 && <View style={styles.hapesiraEFundit} />}
      </Faqja>

      {/* Veprimi kryesor (bordi 12) gjithmonë në vend, aty ku arrin gishti: s'duhet lëvizur poshtë për ta gjetur. */}
      <View
        style={[
          styles.shiritiIVeprimit,
          { backgroundColor: t.sfondi, borderTopColor: t.vija, paddingBottom: Math.max(fundi, 12) },
        ]}
      >
        <Butoni teksti="Praktiko intervistën" ikona={IKONAT.mikrofoni} onPress={praktiko} />
        {meso.gjithsej > 0 && (
          <Butoni teksti="Mëso çka të mungon" dytesor onPress={() => router.push(rrugaMesoMe({ puna: puna.id }))} />
        )}
      </View>
    </View>
  );
}

/** Etiketë aftësie (bordi 12): "ke" e gjelbër e butë me ✓, "mungon" e kuqe e butë me ✕; gjithmonë me ikonë dhe fjalë. */
function EtiketaEAftesise({ teksti, lloji }: { teksti: string; lloji: "ke" | "mungon" }) {
  const t = useTema();
  const ke = lloji === "ke";
  const ngjyra = ke ? t.okTekst : t.keq;
  return (
    <View
      style={[styles.etiketa, { backgroundColor: ke ? t.okButë : t.keqButë }]}
      accessible
      accessibilityLabel={`${ke ? "E ke" : "Të mungon"}: ${teksti}`}
    >
      {ke ? (
        <Ikona emri={IKONAT.check} madhesia={12} ngjyra={ngjyra} />
      ) : (
        <Ikona emri={{ ios: "xmark", android: "close" }} madhesia={12} ngjyra={ngjyra} />
      )}
      <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={ngjyra} style={styles.etiketaTeksti}>
        {teksti}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shiriti: { paddingHorizontal: 18 },
  shiritiLart: { marginTop: 8, marginBottom: 0 },
  qendroj: { textAlign: "center" },
  ikonaEMadhe: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  koka: { alignItems: "center", gap: 8, paddingTop: 2 },
  gjykimi: { letterSpacing: -0.3 },
  unazaMeNdihme: { alignItems: "center", justifyContent: "center" },
  ndihma: { position: "absolute", right: -46, top: 0 },
  iPari: { gap: 8, alignItems: "stretch", alignSelf: "stretch", marginTop: 4 },
  chipat: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center", alignItems: "center" },
  karta: { gap: 10 },
  kartaPaHapesire: { paddingVertical: 4 },
  titulliIDyte: { marginTop: 6 },
  etiketat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  etiketa: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 32,
    maxWidth: "100%",
  },
  etiketaTeksti: { flexShrink: 1 },
  hapesiraEFundit: { height: 60 },
  rreshtiIHapjes: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  kokaEDetajeve: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 8 },
  detajet: { gap: 12, paddingBottom: 12 },
  rreshtIkone: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  shenja: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", marginTop: 1 },
  shenjaX: { lineHeight: 14 },
  mungon: { gap: 2 },
  rreshtiGjate: { lineHeight: 21 },
  mesoKete: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", marginLeft: 30, marginTop: -6 },
  shiritiIVeprimit: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: HAPESIRA.ekrani,
    paddingTop: 10,
    gap: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
