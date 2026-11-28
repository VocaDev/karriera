// Njohja (bordi 71–74): "Na trego për veten", 10 hapa të shkurtër, secili mund të kapërcehet. Hapet pas zgjedhjes së
// rolit (Fillimi) dhe nga Profili. Të dhënat ruhen në fund te profili_detajet (vetëm ti i sheh: RLS, vetëm pronari) dhe
// përdoren për filtrin dhe renditjen e Punëve. Asgjë nga këto s'i shkon punëdhënësit.
import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ButoniKryesor } from "@/components/Forma";
import {
  RedaktuesiIAftesive,
  RedaktuesiIFushave,
  RedaktuesiIGjuheve,
  RedaktuesiILlojeve,
  RedaktuesiINivelit,
  RedaktuesiIPages,
  RedaktuesiIPikave,
  RedaktuesiIPrioriteteve,
  RedaktuesiIQytetit,
  RedaktuesiIStudimeve,
  type Redaktuesi,
} from "@/components/njohja/Pjeset";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, Progresi, T } from "@/components/ui";
import { useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import {
  gabimetEProfilit,
  HAPAT_E_NJOHJES,
  PROFILI_BOSH,
  ruajProfiliDetajet,
  useProfiliDetajet,
  vendosProfilinNeKujtese,
  type HapiINjohjes,
  type ProfiliDetajet,
} from "@/lib/profili-detajet";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

const HAPAT: Record<HapiINjohjes, { pyetja: string; pse: string; Redaktuesi: (p: Redaktuesi) => ReactNode; fusha: string[] }> = {
  fushat: {
    pyetja: "Cilat fusha të interesojnë?",
    pse: "Me to i rendisim punët dhe parazgjedhim filtrin.",
    Redaktuesi: RedaktuesiIFushave,
    fusha: ["fushat"],
  },
  niveli: { pyetja: "Ku je tani?", pse: "Që të shohësh punë për nivelin tënd.", Redaktuesi: RedaktuesiINivelit, fusha: [] },
  studimet: {
    pyetja: "Çka studion ose ke studiuar?",
    pse: "Mund ta kapërcesh nëse s'je student/e.",
    Redaktuesi: RedaktuesiIStudimeve,
    fusha: ["viti", "universiteti", "fakulteti"],
  },
  qyteti: {
    pyetja: "Ku do të punosh?",
    pse: "Punët e qytetit tënd dalin të parat.",
    Redaktuesi: RedaktuesiIQytetit,
    fusha: ["qyteti"],
  },
  llojet: { pyetja: "Çfarë lloj pune kërkon?", pse: "Zgjidh sa të duash.", Redaktuesi: RedaktuesiILlojeve, fusha: [] },
  aftesite: {
    pyetja: "Cilat janë aftësitë e tua kryesore?",
    pse: "Me fjalët e tua. Nuk janë test.",
    Redaktuesi: RedaktuesiIAftesive,
    fusha: ["aftesite"],
  },
  pikat: {
    pyetja: "Si punon më mirë?",
    pse: "Pikat e forta dhe stili yt i punës.",
    Redaktuesi: RedaktuesiIPikave,
    fusha: ["pikat_e_forta"],
  },
  gjuhet: { pyetja: "Cilat gjuhë flet?", pse: "Edhe niveli, nga A1 te amtare.", Redaktuesi: RedaktuesiIGjuheve, fusha: ["gjuhet"] },
  prioritetet: {
    pyetja: "Çka ka më shumë rëndësi?",
    pse: "Kur zgjedh mes dy punëve.",
    Redaktuesi: RedaktuesiIPrioriteteve,
    fusha: [],
  },
  paga: { pyetja: "Sa pagë pret?", pse: "Opsionale.", Redaktuesi: RedaktuesiIPages, fusha: ["paga_min"] },
};

export default function Njohja() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const kufijte = useSafeAreaInsets();
  const { sesioni } = useSesioni();
  const uid = sesioni?.user.id ?? null;
  const { profili } = useProfiliDetajet(uid);
  const { stili: stiliIDridhjes, dridhu } = useDridhja();

  // Ndryshimet e tua mbi profilin e ruajtur (pa efekt që kopjon: profili mund të vijë pak më vonë).
  const [ndryshimet, setNdryshimet] = useState<Partial<ProfiliDetajet>>({});
  const d: ProfiliDetajet = { ...(profili ?? PROFILI_BOSH), ...ndryshimet };
  const [i, setI] = useState(0);
  const [provoi, setProvoi] = useState(false);
  const [duke_ruajtur, setDukeRuajtur] = useState(false);

  const hapi = HAPAT_E_NJOHJES[i];
  const { pyetja, pse, Redaktuesi: R, fusha } = HAPAT[hapi];
  const iFundit = i === HAPAT_E_NJOHJES.length - 1;
  const gabimetEPlota = gabimetEProfilit(d);
  const gabimetEHapit = Object.fromEntries(
    Object.entries(gabimetEPlota).filter(([k]) => fusha.includes(k) || (hapi === "paga" && k === "paga_min")),
  );
  const kaGabim = Object.keys(gabimetEHapit).length > 0;

  const ndrysho = (p: Partial<ProfiliDetajet>) => setNdryshimet((n) => ({ ...n, ...p }));

  function mbyll() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  async function ruaj() {
    if (!uid || duke_ruajtur) return;
    if (Object.keys(gabimetEPlota).length > 0) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      njofto(Object.values(gabimetEPlota)[0] ?? "Kontrollo të dhënat.", "gabim");
      return;
    }
    setDukeRuajtur(true);
    try {
      const ruajtur = await ruajProfiliDetajet(d);
      vendosProfilinNeKujtese(uid, ruajtur);
      prekja.sukses();
      njofto("Profili u ruajt", "sukses");
      mbyll();
    } catch (e) {
      // Të dhënat mbeten në ekran: mund të provosh përsëri.
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "Profili s'u ruajt. Provo përsëri.", "gabim");
      setDukeRuajtur(false);
    }
  }

  function vazhdo() {
    if (kaGabim) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setProvoi(false);
    if (iFundit) {
      void ruaj();
      return;
    }
    prekja.zgjedhje();
    setI((x) => x + 1);
  }

  function kaperce() {
    prekja.zgjedhje();
    // Kapërcimi e hedh poshtë çka u shkrua në këtë hap vetëm nëse ka gabim; përndryshe mbetet.
    if (kaGabim) {
      const pastro: Partial<ProfiliDetajet> = {};
      for (const k of fusha) (pastro as Record<string, unknown>)[k] = PROFILI_BOSH[k as keyof ProfiliDetajet];
      if (hapi === "paga") Object.assign(pastro, { paga_min: null, paga_max: null });
      ndrysho(pastro);
    }
    setProvoi(false);
    if (iFundit) {
      void ruaj();
      return;
    }
    setI((x) => x + 1);
  }

  function prapa() {
    if (i === 0) return;
    prekja.zgjedhje();
    setProvoi(false);
    setI((x) => x - 1);
  }

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: t.sfondi }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={[styles.koka, { paddingTop: kufijte.top + 8 }]}>
        <View style={styles.kokaRreshti}>
          {i > 0 ? (
            <Prekshme accessibilityRole="button" accessibilityLabel="Hapi i mëparshëm" hitSlop={8} onPress={prapa} style={styles.butoniIKokes}>
              <View style={{ transform: [{ rotate: "180deg" }] }}>
                <Ikona emri={IKONAT.shigjeta} madhesia={18} ngjyra={t.teksti} />
              </View>
            </Prekshme>
          ) : (
            <View style={styles.butoniIKokes} />
          )}
          <T zbehur pesha="gjysme" madhesia={13.5} accessibilityLiveRegion="polite">
            Hapi {i + 1} nga {HAPAT_E_NJOHJES.length}
          </T>
          <Prekshme accessibilityRole="button" accessibilityLabel="Mbyll" hitSlop={8} shkalla={0.9} onPress={mbyll} style={styles.butoniIKokes}>
            <Ikona emri={IKONAT.mbyll} madhesia={30} ngjyra={t.zbehur} />
          </Prekshme>
        </View>
        <Progresi vlera={(i + 1) / HAPAT_E_NJOHJES.length} />
      </View>

      <ScrollView contentContainerStyle={styles.permbajtja} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        <T pesha="trashe" madhesia={26} style={styles.pyetja} accessibilityRole="header">
          {pyetja}
        </T>
        <T zbehur madhesia={15}>
          {pse}
        </T>
        <View style={styles.redaktuesi}>
          <R key={hapi} d={d} ndrysho={ndrysho} gabimet={provoi ? gabimetEHapit : {}} />
        </View>
        {iFundit && (
          <View style={[styles.testet, { borderColor: t.vija }]} accessible accessibilityLabel="Testet e aftësive vijnë më vonë">
            <Ikona emri={IKONAT.grafiku} madhesia={18} ngjyra={t.zbehur} />
            <T zbehur madhesia={13.5} style={styles.flex}>
              Testet e aftësive · vjen më vonë. Deri atëherë, aftësitë e tua janë ato që shkruan këtu.
            </T>
          </View>
        )}
      </ScrollView>

      <View style={[styles.fundi, { paddingBottom: Math.max(kufijte.bottom, 12), borderTopColor: t.vija, backgroundColor: t.sfondi }]}>
        <Prekshme accessibilityRole="button" accessibilityLabel={iFundit ? "Kapërce dhe ruaj" : "Kapërce këtë hap"} onPress={kaperce} style={styles.kaperce}>
          <T pesha="gjysme" madhesia={15} zbehur>
            Kapërce
          </T>
        </Prekshme>
        <Animated.View style={[styles.flex, stiliIDridhjes]}>
          <ButoniKryesor teksti={iFundit ? "Ruaj" : "Vazhdo"} duke_punuar={duke_ruajtur} joValid={provoi && kaGabim} onPress={vazhdo} />
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  koka: { paddingHorizontal: 18, gap: 10, paddingBottom: 6 },
  kokaRreshti: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  butoniIKokes: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  permbajtja: { padding: 18, gap: 8, paddingBottom: 40 },
  pyetja: { letterSpacing: -0.5, marginTop: 6 },
  redaktuesi: { marginTop: 14 },
  testet: { flexDirection: "row", gap: 10, alignItems: "center", marginTop: 22, padding: 14, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  fundi: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 18, paddingTop: 2, borderTopWidth: StyleSheet.hairlineWidth },
  kaperce: { minHeight: 52, minWidth: 88, alignItems: "center", justifyContent: "center", marginTop: 22 },
});
