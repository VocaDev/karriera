// Onboarding i kërkuesit (bordi 02 / 71, rishikimi UX #4): "Çfarë pune kërkon?" me 11 fushat (WP7) si pllaka të mëdha
// me ikonë dhe emër të thjeshtë, jo dy role në zhargon. Fusha ruhet te profili_detajet (renditja e Punëve, Mëso);
// roli_synuar mbahet brenda për intervistën dhe filtrin e vjetër: teknologji → SWE, çdo fushë tjetër → Asistent/PR.
// Gjuha e intervistës është e fshehur sa kohë VETEM_ANGLISHT (gjuha e profilit ruhet siç është).
// Shfaqet te ekrani i hyrjes sa herë që një kërkues s'e ka zgjedhur ende rolin (pas regjistrimit ose në hyrjen e parë),
// sepse sesioni.tsx e mban atë llogari "pa profil të gatshëm" derisa roli të ruhet. Punëdhënësit dhe qendrat s'e shohin kurrë.
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ButoniKryesor, Udhezimi } from "@/components/Forma";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { dil, EMRAT_E_GJUHEVE, GJUHET, ndryshoProfilin, type Gjuha, type Profili, type RoliSynuar } from "@/lib/hyrja";
import { VETEM_ANGLISHT } from "@/lib/intervista/tipet";
import { EMRAT_E_KATEGORIVE, KATEGORITE, type Kategoria } from "@/lib/kategorite";
import { useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { lexoDraftin, lexoProfiliDetajet, PROFILI_BOSH, ruajDraftin, ruajProfiliDetajet, vendosProfilinNeKujtese } from "@/lib/profili-detajet";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

const IKONAT_E_FUSHAVE: Record<Kategoria, { ios: string; android: string }> = {
  teknologji: { ios: "laptopcomputer", android: "computer" },
  zyre: IKONAT.dokumenti,
  shitje: { ios: "cart.fill", android: "shopping_cart" },
  hoteleri: { ios: "fork.knife", android: "restaurant" },
  shendetesi: { ios: "cross.case.fill", android: "medical_services" },
  arsim: IKONAT.shkolla,
  marketing: { ios: "megaphone.fill", android: "campaign" },
  financa: { ios: "eurosign.circle.fill", android: "euro" },
  transport: { ios: "car.fill", android: "local_shipping" },
  teknike: { ios: "wrench.and.screwdriver.fill", android: "construction" },
  tjeter: { ios: "ellipsis.circle.fill", android: "more_horiz" },
};

/** Roli i brendshëm (kolona profiles.roli_synuar pranon vetëm këto dy). */
const roliPerFushen = (k: Kategoria): RoliSynuar => (k === "teknologji" ? "SWE" : "Asistent/PR");

export default function Fillimi({ profili }: { profili: Profili }) {
  const t = useTema();
  const kufijte = useSafeAreaInsets();
  const { rifreskoProfilin, sesioni } = useSesioni();
  const { stili: stiliIButonit, dridhu } = useDridhja();

  const [fusha, setFusha] = useState<Kategoria | null>(null);
  const [gjuha, setGjuha] = useState<Gjuha>(profili.gjuha);
  const [provoi, setProvoi] = useState(false);
  const [duke_ruajtur, setDukeRuajtur] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  async function vazhdo() {
    if (duke_ruajtur) return; // pa dërgime të dyfishta
    if (!fusha) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setDukeRuajtur(true);
    setGabimi(null);
    try {
      // Fusha te profili_detajet: pa e bllokuar hyrjen nëse tabela s'është hapur ende ose s'ka internet.
      const uid = sesioni?.user.id;
      if (uid) {
        try {
          const ekziston = (await meKohe(lexoProfiliDetajet(), KOHA_E_LEXIMIT)) ?? PROFILI_BOSH;
          const fushat = [fusha, ...ekziston.fushat.filter((f) => f !== fusha)].slice(0, 3);
          const ruajtur = await meKohe(ruajProfiliDetajet({ ...ekziston, fushat }, ["fushat"]), KOHA_E_LEXIMIT);
          vendosProfilinNeKujtese(uid, ruajtur);
        } catch {
          const drafti = await lexoDraftin(uid);
          if (!drafti?.fushat) await ruajDraftin(uid, { ...drafti, fushat: [fusha] });
        }
      }
      const i_ri = await ndryshoProfilin({ roli_synuar: roliPerFushen(fusha), gjuha });
      prekja.sukses();
      // Profili tani është i gatshëm: rojet te _layout.tsx e çojnë kërkuesin te tab-at.
      rifreskoProfilin(i_ri);
      // "Na trego për veten" e hap roja te _layout.tsx (derisa të mbyllet), pa vonesë të sajuar.
    } catch (e) {
      prekja.gabim();
      dridhu();
      setGabimi(e instanceof Error ? e.message : "Diçka shkoi keq. Provo përsëri.");
      setDukeRuajtur(false);
    }
  }

  return (
    <View style={[styles.flex, { backgroundColor: t.sfondi }]}>
      <LinearGradient colors={[t.theksiButë, t.sfondi]} style={styles.gradienti} pointerEvents="none" />
      <ScrollView
        contentContainerStyle={[styles.faqja, { paddingTop: kufijte.top + 28, paddingBottom: kufijte.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
      >
        <T zbehur madhesia={13.5}>
          Mirë se vjen{profili.emri ? `, ${profili.emri.split(" ")[0]}` : ""}
        </T>
        <T pesha="trashe" madhesia={28} style={styles.titulli} accessibilityRole="header">
          Çfarë pune kërkon?
        </T>
        <T zbehur madhesia={15}>
          Na thuaj çfarë pune kërkon. Punët dhe Mëso përshtaten sipas saj. Mund ta ndryshosh kur të duash.
        </T>

        <View style={styles.pllakat} accessibilityRole="radiogroup">
          {KATEGORITE.map((k) => {
            const zgjedhur = fusha === k;
            return (
              <Prekshme
                key={k}
                onPress={() => {
                  if (zgjedhur || duke_ruajtur) return;
                  prekja.zgjedhje();
                  setFusha(k);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: zgjedhur, disabled: duke_ruajtur }}
                accessibilityLabel={EMRAT_E_KATEGORIVE[k]}
                style={[
                  styles.pllaka,
                  {
                    // Zgjedhësit (bordi 54d): e zgjedhura qetë, sfond karta2 + kufi + ✓, jo pllakë e mbushur.
                    backgroundColor: zgjedhur ? t.karta2 : t.karta,
                    shadowColor: t.hija,
                    borderColor: zgjedhur ? t.teksti : provoi ? t.keq : t.vija,
                  },
                ]}
              >
                <View style={styles.kokaEPllakes}>
                  <Ikona emri={IKONAT_E_FUSHAVE[k]} madhesia={24} ngjyra={t.teksti} />
                  {zgjedhur && <Ikona emri={IKONAT.check} madhesia={18} ngjyra={t.teksti} />}
                </View>
                <T pesha="trashe" madhesia={15} style={styles.emriIFushes}>
                  {EMRAT_E_KATEGORIVE[k]}
                </T>
              </Prekshme>
            );
          })}
        </View>
        <Udhezimi shfaq={provoi && !fusha}>Zgjidh një fushë për të vazhduar.</Udhezimi>

        {!VETEM_ANGLISHT && (
          <>
            <T pesha="gjysme" madhesia={16} style={styles.nentitulli}>
              Në cilën gjuhë do ta bësh intervistën?
            </T>
            <SegmentedControl
              values={GJUHET.map((g) => EMRAT_E_GJUHEVE[g])}
              selectedIndex={GJUHET.indexOf(gjuha)}
              onValueChange={(v) => {
                const g = GJUHET.find((x) => EMRAT_E_GJUHEVE[x] === v);
                if (!g || g === gjuha) return;
                prekja.zgjedhje();
                setGjuha(g);
              }}
              enabled={!duke_ruajtur}
              style={styles.segmenti}
            />
            <T zbehur madhesia={12.5}>App-i mbetet në shqip.</T>
          </>
        )}

        {gabimi && (
          <View style={[styles.gabimi, { backgroundColor: t.karta }]} accessibilityLiveRegion="polite">
            <Ikona emri={IKONAT.alarm} madhesia={18} ngjyra={t.keq} />
            <T madhesia={14} ngjyra={t.keq} style={styles.flex}>
              {gabimi}
            </T>
          </View>
        )}

        <Animated.View style={stiliIButonit}>
          <ButoniKryesor teksti="Vazhdo" onPress={vazhdo} duke_punuar={duke_ruajtur} joValid={!fusha} />
        </Animated.View>

        <Prekshme
          onPress={() => {
            if (!duke_ruajtur) dil().catch(() => {});
          }}
          accessibilityRole="button"
          accessibilityLabel="Dil nga llogaria"
          style={styles.lidhja}
        >
          <T zbehur madhesia={14}>
            Dil nga llogaria
          </T>
        </Prekshme>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gradienti: { position: "absolute", left: 0, right: 0, top: 0, height: 360 },
  faqja: { paddingHorizontal: 22, gap: 8 },
  titulli: { letterSpacing: -0.6 },
  pllakat: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 },
  pllaka: {
    width: "48%",
    flexGrow: 1,
    minHeight: 96,
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    gap: 10,
    justifyContent: "space-between",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  emriIFushes: { lineHeight: 19 },
  kokaEPllakes: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  opsioni: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 14,
    minHeight: 84,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  ikona: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  radioPika: { width: 10, height: 10, borderRadius: 5 },
  nentitulli: { marginTop: 22 },
  segmenti: { minHeight: 36 },
  gabimi: { flexDirection: "row", gap: 8, alignItems: "center", borderRadius: 14, padding: 12, marginTop: 8 },
  lidhja: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 12, marginTop: 6 },
});
