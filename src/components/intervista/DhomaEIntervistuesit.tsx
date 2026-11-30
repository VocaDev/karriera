// "Dhoma" (drejtimi A i menysë së intervistës, Genti 30.11): intervistuesi është heroi i Stërvitjes.
// Arta: figurë statike nga avatari i vërtetë i app-it mbi zyrën tonë (docs/asetet.md), jo WebView i dytë.
// Arbër s'ka ende model 3D: e njëjta unazë neutrale si te intervista (avatari-faqja.ts), pa fytyrë të huazuar.
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { T } from "@/components/ui";
import { PAMJA_E_INTERVISTUESIT, type Intervistuesi } from "@/lib/intervista/tipet";
import { RREZJA, useTema } from "@/lib/tema";

const ARTA = require("../../../assets/images/intervista/dhoma-arta.webp");
const ARTA_E_ERRET = require("../../../assets/images/intervista/dhoma-arta-erret.webp");

export default function DhomaEIntervistuesit({ intervistuesi, thenia }: { intervistuesi: Intervistuesi; thenia: string }) {
  const t = useTema();
  const { emri, roli } = PAMJA_E_INTERVISTUESIT[intervistuesi];
  return (
    <View
      style={[styles.dhoma, { backgroundColor: t.karta2 }]}
      accessible
      accessibilityLabel={`${emri}, ${roli}, thotë: ${thenia}`}
    >
      {intervistuesi === "arta" ? (
        <Image source={t.errët ? ARTA_E_ERRET : ARTA} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />
      ) : (
        <View style={styles.qendra}>
          <View style={styles.unaza}>
            <T pesha="trashe" madhesia={20} maxFontSizeMultiplier={1.2}>
              {emri}
            </T>
          </View>
        </View>
      )}
      <View style={[styles.etiketa, { backgroundColor: t.karta }]}>
        <T pesha="trashe" madhesia={12.5} maxFontSizeMultiplier={1.3}>
          {emri} · {roli}
        </T>
      </View>
      {/* Titri i bordit (ekrani 14, `.subs`): i errët në të dy temat, si te intervista vetë. */}
      <View style={styles.titri}>
        <T pesha="gjysme" madhesia={17} ngjyra="#FFFFFF" numberOfLines={3} maxFontSizeMultiplier={1.3} style={styles.rreshtat}>
          “{thenia}”
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Përmasat e figurës (780 × 816): karta rritet me gjerësinë e telefonit, pa e prerë kokën.
  dhoma: { aspectRatio: 780 / 816, borderRadius: 26, overflow: "hidden" },
  // Unaza qëndron pak lart, që titri me tre rreshta (ose me shkronja të mëdha) të mos e mbulojë.
  qendra: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 80 },
  unaza: { width: 132, height: 132, borderRadius: 66, borderWidth: 9, borderColor: "#A8A29E", alignItems: "center", justifyContent: "center" },
  etiketa: { position: "absolute", left: 12, top: 12, borderRadius: RREZJA.kapsule, paddingHorizontal: 12, paddingVertical: 6 },
  titri: { position: "absolute", left: 12, right: 12, bottom: 12, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 16, paddingVertical: 12 },
  rreshtat: { lineHeight: 24 },
});
