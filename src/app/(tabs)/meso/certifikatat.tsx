// "Certifikatat e mia": çka ka fituar përdoruesi (emri, lëshuesi, data, linku), si dëshmi te profili i vet.
// Janë deklarata të përdoruesit: app-i s'i verifikon. RLS: vetëm pronari; punëdhënësi s'i sheh.
// Parametrat `emri` dhe `leshuesi` e hapin formularin të mbushur (nga burimi që sapo u mbarua).
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, LinearTransition, useReducedMotion } from "react-native-reanimated";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { TabScroll } from "@/components/TabEkrani";
import FletaECertifikates from "@/components/meso/FletaECertifikates";
import { ButoniIVogel, KartaEGabimit, KartaPerMysafirin, SkeletiIBurimeve } from "@/components/meso/Gjendjet";
import { IKONAT_E_MESOS } from "@/components/meso/RreshtiBurimit";
import { IKONAT, Ikona, Karta, T, Titulli } from "@/components/ui";
import { KOHA } from "@/lib/levizja";
import { fshiCertifikaten, listoCertifikatat, type Certifikata } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import { dataShqip } from "@/lib/meso-logjika";
import { paInternet } from "@/lib/mesazhet";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

export default function CertifikatatEMia() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const qetesi = useReducedMotion();
  const p = useLocalSearchParams<{ emri?: string; leshuesi?: string }>();
  const { sesioni, mysafir } = useSesioni();
  const certifikatat = useLeximin(listoCertifikatat, sesioni?.user.id ?? "mysafir", !mysafir);
  const ngaBurimi = typeof p.emri === "string" && p.emri !== "";
  const [hapur, setHapur] = useState(ngaBurimi);

  function mbyll() {
    setHapur(false);
    // Parametrat e burimit vlejnë vetëm për hapjen e parë.
    if (ngaBurimi) router.setParams({ emri: undefined, leshuesi: undefined });
  }

  function shto() {
    prekja.zgjedhje();
    setHapur(true);
  }

  function konfirmoFshirjen(c: Certifikata) {
    prekja.zgjedhje();
    Alert.alert("Ta fshij certifikatën?", `"${c.emri}" hiqet nga profili yt. S'kthehet dot.`, [
      { text: "Anulo", style: "cancel" },
      {
        text: "Fshije",
        style: "destructive",
        onPress: async () => {
          try {
            await fshiCertifikaten(c.id);
            certifikatat.vendos((lista) => lista.filter((x) => x.id !== c.id));
            njofto("Certifikata u fshi", "sukses");
          } catch (e) {
            prekja.gabim();
            njofto(e instanceof Error ? e.message : "S'u fshi. Provo përsëri.", "gabim");
          }
        },
      },
    ]);
  }

  const lista = certifikatat.teDhenat;

  return (
    <TabScroll onRefresh={mysafir ? undefined : certifikatat.rifresko} refreshing={certifikatat.rifreskon}>
      <Stack.Screen
        options={{
          title: "",
          headerRight:
            mysafir || lista === null
              ? undefined
              : () => (
                  <Pressable onPress={shto} accessibilityRole="button" accessibilityLabel="Shto certifikatë" hitSlop={8} style={styles.shtoNeKoke}>
                    <Ikona emri={IKONAT.plus} madhesia={20} />
                  </Pressable>
                ),
        }}
      />
      {lista !== null && <ShiritiPaInternet teksti={paInternet("po i shfaqim certifikatat e fundit që lexuam", true, "faqja").cfare} />}
      <Titulli>Certifikatat e mia</Titulli>
      <T zbehur madhesia={13.5}>
        Dëshmi te profili yt. I sheh vetëm ti; punëdhënësit s&apos;i shohin.
      </T>

      {mysafir ? (
        <KartaPerMysafirin teksti="Certifikatat ruhen private te llogaria jote." />
      ) : lista === null ? (
        certifikatat.gabimi !== null ? (
          <KartaEGabimit gabimi={certifikatat.gabimi} mbetet="certifikatat s'shfaqen tani" provo={certifikatat.rifresko} />
        ) : (
          <SkeletiIBurimeve sa={2} etiketa="Po lexohen certifikatat" />
        )
      ) : lista.length === 0 ? (
        <Karta style={styles.karta}>
          <T pesha="trashe" madhesia={16}>
            Ende s&apos;ke shtuar certifikatë
          </T>
          <T zbehur madhesia={13.5}>
            Shto një që e ke fituar: emri, kush e ka lëshuar, data dhe linku nëse e ka.
          </T>
          <ButoniIVogel plot teksti="Shto certifikatë" onPress={shto} />
        </Karta>
      ) : (
        <>
          {lista.map((c) => (
            <Animated.View
              key={c.id}
              entering={qetesi ? undefined : FadeIn.duration(KOHA.mesme)}
              layout={qetesi ? undefined : LinearTransition.duration(KOHA.mesme)}
            >
              <Karta style={styles.karta}>
                <View style={styles.rresht}>
                  <Ikona emri={IKONAT_E_MESOS.certifikata} madhesia={22} />
                  <View style={styles.flex}>
                    <T pesha="trashe" madhesia={15.5}>
                      {c.emri}
                    </T>
                    <T zbehur madhesia={13}>
                      {c.leshuesi} · {dataShqip(c.data_leshimit)}
                    </T>
                  </View>
                </View>
                <View style={styles.veprimet}>
                  {c.url && (
                    <ButoniIVogel
                      teksti="Hap linkun"
                      onPress={() => {
                        WebBrowser.openBrowserAsync(c.url as string).catch(() => njofto("S'u hap linku. Provo përsëri.", "gabim"));
                      }}
                    />
                  )}
                  <Prekshme
                    onPress={() => konfirmoFshirjen(c)}
                    accessibilityRole="button"
                    accessibilityLabel={`Fshi certifikatën ${c.emri}`}
                    style={styles.fshi}
                  >
                    <Ikona emri={IKONAT.kosha} madhesia={16} ngjyra={t.keq} />
                    <T pesha="gjysme" madhesia={14} ngjyra={t.keq}>
                      Fshije
                    </T>
                  </Prekshme>
                </View>
              </Karta>
            </Animated.View>
          ))}
          <ButoniIVogel plot teksti="Shto certifikatë" onPress={shto} />
        </>
      )}

      <FletaECertifikates
        hapur={hapur && !mysafir}
        fillimi={ngaBurimi ? { emri: (p.emri ?? "").slice(0, 120), leshuesi: (p.leshuesi ?? "").slice(0, 120) } : undefined}
        mbyll={mbyll}
        kurShtohet={() => {
          mbyll();
          njofto("Certifikata u shtua", "sukses");
          certifikatat.rifresko();
        }}
      />
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  karta: { gap: 10 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 12 },
  veprimet: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  fshi: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 8, marginLeft: "auto" },
  shtoNeKoke: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
