import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import { MbiTastiere, ScrollMeFusha } from "@/components/Tastiera";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { IKONAT, Ikona, Lista, T } from "@/components/ui";
import { useDridhja } from "@/lib/levizja";
import { paInternet } from "@/lib/mesazhet";
import { prekja } from "@/lib/prekja";
import { ARSYET, dergoRaportin, type ArsyejaERaportit } from "@/lib/raportimet";
import { KUFIJTE_E_RAPORTIT, kontrolloRaportin, objektiNgaParametrat } from "@/lib/raportimet-logjika";
import { eshteGabimRrjeti, KOHA_E_NGARKIMIT, meKohe } from "@/lib/rrjeti";
import { useTema } from "@/lib/tema";

// "Raporto përgjigjen" (bordi 15s): Google Play kërkon që teksti i AI-së të raportohet brenda app-it.
// Hapet si fletë nga lidhja e qetë "Raporto" (src/components/RaportoAI.tsx) me ?burimi, ?objekt, ?pjesa, ?teksti.
// Tri arsye + shënim; gabimet dalin pas prekjes së parë. Pas dërgimit: dridhje suksesi, njoftim lart, fleta mbyllet.
export default function Raporto() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const { stili: stiliIButonit, dridhu } = useDridhja();
  const objekti = objektiNgaParametrat(useLocalSearchParams());
  const [arsyeja, setArsyeja] = useState<ArsyejaERaportit | null>(null);
  const [shenimi, setShenimi] = useState("");
  const [provoi, setProvoi] = useState(false);
  const [duke_derguar, setDukeDerguar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const kontrolli = objekti ? kontrolloRaportin(objekti, arsyeja, shenimi) : null;
  const gabimIFushes = provoi && kontrolli && !kontrolli.ok ? kontrolli : null;

  async function dergo() {
    if (duke_derguar || !objekti) return; // pa dërgime të dyfishta
    if (!kontrolli?.ok) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setDukeDerguar(true);
    setGabimi(null);
    try {
      await meKohe(dergoRaportin(objekti, arsyeja, shenimi), KOHA_E_NGARKIMIT, "Dërgimi po zgjat shumë.");
      prekja.sukses();
      njofto("Faleminderit, e shqyrtojmë", "sukses");
      router.back();
    } catch (e) {
      prekja.gabim();
      setGabimi(e instanceof Error ? e.message : "Raporti s'u dërgua. Provo përsëri.");
      setDukeDerguar(false);
    }
  }

  return (
    <MbiTastiere style={{ backgroundColor: t.sfondi }}>
      <ScrollMeFusha
        contentContainerStyle={styles.faqja}
      >
      <View style={styles.koka}>
        <T pesha="trashe" madhesia={20} accessibilityRole="header" style={styles.flex}>
          Raporto përgjigjen
        </T>
        <Prekshme accessibilityRole="button" accessibilityLabel="Mbyll" hitSlop={8} shkalla={0.9} onPress={() => router.back()} style={styles.mbyll}>
          <Ikona emri={IKONAT.mbyll} madhesia={30} ngjyra={t.zbehur} />
        </Prekshme>
      </View>
      <T zbehur madhesia={14}>
        Diçka që shkroi AI-ja është fyese, e gabuar ose s&apos;duhej të ishte aty? Na trego. E shqyrton ekipi i Karrierës.
      </T>
      <ShiritiPaInternet teksti={paInternet("raporti s'dërgohet ende; ç'ke shkruar mbetet këtu", false).cfare} />

      {!objekti ? (
        <T ngjyra={t.keq} style={styles.gabimi}>
          S&apos;e gjetëm tekstin që do ta raportosh. Mbylle fletën dhe provo përsëri.
        </T>
      ) : (
        <>
          {(objekti.pjesa || objekti.teksti) && (
            <View style={[styles.citati, { backgroundColor: t.karta2 }]} accessible accessibilityLabel={`Teksti që raporton: ${objekti.teksti ?? objekti.pjesa}`}>
              {objekti.pjesa ? (
                <T zbehur pesha="trashe" madhesia={12.5}>
                  {objekti.pjesa}
                </T>
              ) : null}
              {objekti.teksti ? (
                <T madhesia={13.5} numberOfLines={3}>
                  {objekti.teksti}
                </T>
              ) : null}
            </View>
          )}

          <Etiketa>Çka nuk shkon?</Etiketa>
          <Lista style={gabimIFushes?.fusha === "arsyeja" && { borderWidth: 1.5, borderColor: t.keq }}>
            {ARSYET.map((a, i) => {
              const zgjedhur = arsyeja === a.id;
              return (
                <Prekshme
                  key={a.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: zgjedhur, disabled: duke_derguar }}
                  accessibilityLabel={a.teksti}
                  disabled={duke_derguar}
                  shkalla={1}
                  onPress={() => {
                    if (!zgjedhur) prekja.zgjedhje();
                    setArsyeja(a.id);
                  }}
                  style={[styles.arsyeja, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}
                >
                  <T madhesia={15.5} style={styles.flex}>
                    {a.teksti}
                  </T>
                  <View style={[styles.radio, { borderColor: zgjedhur ? t.teksti : t.vija, borderWidth: zgjedhur ? 7 : 2 }]} />
                </Prekshme>
              );
            })}
          </Lista>
          <Udhezimi shfaq={gabimIFushes?.fusha === "arsyeja"}>{gabimIFushes?.gabimi ?? ""}</Udhezimi>

          <Etiketa>{arsyeja === "tjeter" ? "Shënim *" : "Shënim (opsional)"}</Etiketa>
          <Fusha
            style={styles.shenimi}
            value={shenimi}
            onChangeText={setShenimi}
            placeholder="Çka saktësisht? P.sh. “Më tha që s'kam përvojë, por e kam te CV-ja.”"
            multiline
            maxLength={KUFIJTE_E_RAPORTIT.shenimi}
            editable={!duke_derguar}
            gabim={gabimIFushes?.fusha === "shenimi"}
          />
          <Udhezimi shfaq={gabimIFushes?.fusha === "shenimi"}>{gabimIFushes?.gabimi ?? ""}</Udhezimi>

          {gabimi && (
            <T ngjyra={eshteGabimRrjeti(gabimi) ? t.teksti : t.keq} style={styles.gabimi} accessibilityLiveRegion="polite">
              {gabimi}
            </T>
          )}

          <Animated.View style={stiliIButonit}>
            <ButoniKryesor
              teksti={gabimi ? "Provo përsëri" : "Dërgo raportin"}
              onPress={dergo}
              duke_punuar={duke_derguar}
              joValid={!kontrolli?.ok}
              accessibilityHint={kontrolli?.ok ? undefined : "Zgjidh çka nuk shkon"}
            />
          </Animated.View>
          <T zbehur madhesia={12.5} style={styles.qendroj}>
            Ruhet me llogarinë tënde dhe me këtë tekst, që ta shohim çka ndodhi.
          </T>
        </>
      )}
      </ScrollMeFusha>
    </MbiTastiere>
  );
}

const styles = StyleSheet.create({
  faqja: { padding: 20, paddingTop: 22, gap: 6, paddingBottom: 40 },
  koka: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  flex: { flex: 1 },
  mbyll: { minWidth: 44, minHeight: 44, alignItems: "flex-end", justifyContent: "center" },
  citati: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, gap: 3, marginTop: 8 },
  arsyeja: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, paddingHorizontal: 16 },
  radio: { width: 22, height: 22, borderRadius: 11 },
  shenimi: { minHeight: 90, maxHeight: 180, textAlignVertical: "top" },
  gabimi: { marginTop: 10 },
  qendroj: { textAlign: "center", marginTop: 10 },
});
