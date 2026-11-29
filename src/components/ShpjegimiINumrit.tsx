// "?" pranë çdo numri të AI-së (UX #14, 29.11): një fletë që thotë çka do të thotë numri, nga vjen, që s'është
// garanci, dhe si rritet. Zona e prekjes ≥ 44 pt. Fleta është Modal i sistemit (pageSheet në iOS), me X të rrumbullakët.
import { useState } from "react";
import { Modal, ScrollView, StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { useTema } from "@/lib/tema";

export type LlojiINumrit = "gatishmeria" | "cv" | "intervista";

const SHPJEGIMET: Record<LlojiINumrit, { titulli: string; pjeset: { koka: string; teksti: string }[] }> = {
  gatishmeria: {
    titulli: "Çka do të thotë “% gati”",
    pjeset: [
      { koka: "Çka mat", teksti: "Sa nga kërkesat e kësaj shpalljeje i plotëson sot: aftësitë, përvoja, gjuhët dhe studimet që kërkon puna." },
      {
        koka: "Nga vjen",
        teksti:
          "AI-ja krahason CV-në tënde (dhe intervistat praktike për këtë punë, kur i bën) me tekstin e shpalljes. Çdo kërkesë del si “Çka ke” ose “Çka të mungon”.",
      },
      {
        koka: "Çka nuk është",
        teksti: "S'është garanci punësimi dhe s'e di çka mendon punëdhënësi. Është vlerësim praktik që të tregon ku je dhe çka të mungon.",
      },
      {
        koka: "Si rritet",
        teksti:
          "Mbyll një gjë nga “Çka të mungon” (Mëso ka burime falas), shtoje te CV-ja, praktiko intervistën për këtë punë, pastaj “Kontrollo përsëri”.",
      },
    ],
  },
  cv: {
    titulli: "Çka do të thotë nota e CV-së",
    pjeset: [
      { koka: "Çka mat", teksti: "Sa e qartë dhe e plotë është CV-ja: struktura, përshkrimet me rezultate, aftësitë, gjuhët dhe kontaktet." },
      { koka: "Nga vjen", teksti: "AI-ja e lexon CV-në që ngarkove dhe e krahason me praktikat e mira për punën e parë." },
      { koka: "Çka nuk është", teksti: "S'është garanci punësimi dhe s'mat sa i përshtatesh një pune të caktuar: për këtë është “A jam gati?”." },
      { koka: "Si rritet", teksti: "Prano sugjerimet e analizës, rindërtoje CV-në dhe analizoje sërish." },
    ],
  },
  intervista: {
    titulli: "Çka do të thotë nota e intervistës",
    pjeset: [
      { koka: "Çka mat", teksti: "Sa të qarta, të plota dhe të lidhura me punën ishin përgjigjet e tua në këtë praktikë." },
      { koka: "Nga vjen", teksti: "AI-ja i lexon përgjigjet dhe i krahason me atë që kërkon puna." },
      { koka: "Çka nuk është", teksti: "S'është parashikim punësimi: është praktikë. Intervista e vërtetë varet edhe nga gjëra që AI-ja s'i sheh." },
      { koka: "Si rritet", teksti: "Lexo “Si ta përmirësosh” te çdo përgjigje dhe praktiko përsëri të njëjtën punë." },
    ],
  },
};

export default function ShpjegimiINumrit({ lloji, ngjyra }: { lloji: LlojiINumrit; ngjyra?: string }) {
  const t = useTema();
  const [hapur, setHapur] = useState(false);
  const s = SHPJEGIMET[lloji];
  return (
    <>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel={s.titulli}
        accessibilityHint="Hap shpjegimin"
        hitSlop={10}
        shkalla={0.9}
        onPress={() => {
          prekja.zgjedhje();
          setHapur(true);
        }}
        style={styles.butoni}
      >
        <View style={[styles.rrethi, { borderColor: ngjyra ?? t.zbehur }]}>
          <T pesha="trashe" madhesia={13} ngjyra={ngjyra ?? t.zbehur} maxFontSizeMultiplier={1.2}>
            ?
          </T>
        </View>
      </Prekshme>
      <Modal visible={hapur} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setHapur(false)}>
        <View style={[styles.fleta, { backgroundColor: t.sfondi }]}>
          <View style={styles.koka}>
            <T pesha="trashe" madhesia={20} style={styles.flex} accessibilityRole="header">
              {s.titulli}
            </T>
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel="Mbyll"
              hitSlop={8}
              onPress={() => setHapur(false)}
              style={[styles.mbyll, { backgroundColor: t.karta2 }]}
            >
              <Ikona emri={IKONAT.mbyll} madhesia={18} ngjyra={t.teksti} />
            </Prekshme>
          </View>
          <ScrollView contentContainerStyle={styles.pjeset}>
            {s.pjeset.map((p) => (
              <View key={p.koka} style={styles.pjesa}>
                <T pesha="trashe" madhesia={15}>
                  {p.koka}
                </T>
                <T madhesia={15} style={styles.rreshtat}>
                  {p.teksti}
                </T>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  butoni: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  rrethi: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  fleta: { flex: 1, paddingTop: 20 },
  koka: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 8 },
  mbyll: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  pjeset: { padding: 20, gap: 18, paddingBottom: 48 },
  pjesa: { gap: 4 },
  rreshtat: { lineHeight: 22 },
});
