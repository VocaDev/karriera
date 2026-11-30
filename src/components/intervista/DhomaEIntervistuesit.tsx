// "Dhoma" (menyja e intervistës, përzierja finale, Genti 30.11; bordi 44): intervistuesi është heroi i Stërvitjes.
// Arta: figurë statike nga avatari i vërtetë i app-it mbi zyrën tonë (docs/asetet.md), jo WebView i dytë.
// Arbër s'ka ende model 3D: e njëjta unazë neutrale si te intervista (avatari-faqja.ts), pa fytyrë të huazuar.
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { T } from "@/components/ui";
import { PAMJA_E_INTERVISTUESIT, type Intervistuesi } from "@/lib/intervista/tipet";
import { RREZJA, useTema } from "@/lib/tema";

const ARTA = require("../../../assets/images/intervista/dhoma-arta.webp");
const ARTA_E_ERRET = require("../../../assets/images/intervista/dhoma-arta-erret.webp");

/** Figura e Artës sipas temës; edhe për fytyrën e vogël te zgjedhja e intervistuesit. */
export const figuraEArtes = (erret: boolean) => (erret ? ARTA_E_ERRET : ARTA);

export default function DhomaEIntervistuesit({
  intervistuesi,
  thenia,
  faktet,
}: {
  intervistuesi: Intervistuesi;
  thenia: string;
  /** "3–4 pyetje · rreth 6 min · English" */
  faktet: string;
}) {
  const t = useTema();
  const { emri, roli } = PAMJA_E_INTERVISTUESIT[intervistuesi];
  return (
    <View
      style={[styles.dhoma, { backgroundColor: t.karta2 }]}
      accessible
      accessibilityLabel={`${emri}, ${roli}, thotë: ${thenia} ${faktet}`}
    >
      {intervistuesi === "arta" ? (
        <Image source={figuraEArtes(t.errët)} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />
      ) : (
        <View style={styles.qendra}>
          <View style={styles.unaza}>
            <T pesha="trashe" madhesia={19} maxFontSizeMultiplier={1.2}>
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
        <T pesha="gjysme" madhesia={17} ngjyra="#FFFFFF" numberOfLines={3} maxFontSizeMultiplier={1.3}>
          “{thenia}”
        </T>
        <T pesha="mesme" madhesia={13} ngjyra="rgba(255,255,255,0.85)" maxFontSizeMultiplier={1.3} style={styles.faktet}>
          {faktet}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 350 × 300 si te bordi; karta rritet me gjerësinë e telefonit dhe e pret figurën nga poshtë, jo kokën.
  dhoma: { aspectRatio: 350 / 300, borderRadius: 26, overflow: "hidden" },
  // Unaza qëndron lart, që titri (tre rreshta ose shkronja të mëdha) të mos e mbulojë.
  qendra: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 92 },
  unaza: { width: 112, height: 112, borderRadius: 56, borderWidth: 8, borderColor: "#A8A29E", alignItems: "center", justifyContent: "center" },
  etiketa: { position: "absolute", left: 12, top: 12, borderRadius: RREZJA.kapsule, paddingHorizontal: 12, paddingVertical: 6 },
  titri: { position: "absolute", left: 12, right: 12, bottom: 12, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 16, paddingVertical: 12 },
  faktet: { marginTop: 3 },
});
