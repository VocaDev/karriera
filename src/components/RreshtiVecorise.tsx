import { Link } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { IKONAT, Ikona, T } from "@/components/ui";
import { useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { useTema } from "@/lib/tema";
import { tekstiIGjendjes, type Vecoria } from "@/lib/vecorite";

type Props = {
  vecoria: Vecoria;
  iFundit?: boolean;
  /** Gjendja e vërtetë e përdoruesit (kutia e gjelbër). Pa të, "gati" nënkupton që veçoria është gati në app. */
  bere?: boolean;
  /** Zëvendëson "përshkrimi · gjendja" me një rresht për gjendjen e vërtetë të përdoruesit. */
  nenTeksti?: string;
};

/** A hapet hapi? Në zhvillim (__DEV__) hapet edhe një hap "në ndërtim" që ka ekran, që ta provojmë në telefon. */
export function hapetVecoria(v: Vecoria): boolean {
  return v.href !== null && (v.gjendja.lloji === "gati" || (__DEV__ && v.gjendja.lloji === "ndertim"));
}

// Ikona e secilës veçori, nga e njëjta familje (SF Symbols / Material), që lista lexohet me një shikim (Genti, 28.11).
const IKONAT_E_VECORIVE: Record<Vecoria["celesi"], { ios: string; android: string }> = {
  cv: IKONAT.dokumenti,
  punet: IKONAT.canta,
  gati: IKONAT.grafiku,
  intervista: IKONAT.mikrofoni,
  rezultatet: IKONAT.grafiku,
};

// Rresht në listën e bordit (ekrani 41): ikona e veçorisë, titulli, përshkrimi + gjendja, dhe djathtas ✓ (kur hapi
// u bë) pranë shigjetës, që ikona dhe shenja të mos përplasen. Si në listat e iPhone-it, rreshti errësohet pak kur shtypet.
// Një hap që s'është gati dridhet lehtë kur e prek: e ndjen që u prek, dhe gjendja ("Vjen më …") e thotë pse.
export default function RreshtiVecorise({ vecoria, iFundit = false, bere, nenTeksti }: Props) {
  const t = useTema();
  const { stili, dridhu } = useDridhja();
  const gati = bere ?? (vecoria.gjendja.lloji === "gati" && vecoria.href !== null);
  // Në build-in e vërtetë një hap mbetet i kyçur derisa të jetë gati.
  const hapet = hapetVecoria(vecoria);
  const gjendja = nenTeksti ?? `${vecoria.pershkrimi} · ${tekstiIGjendjes(vecoria.gjendja)}`;

  const permbajtja = (
    <Animated.View style={[styles.rreshti, stili]}>
      <View style={[styles.ikona, { backgroundColor: t.karta2 }]}>
        <Ikona emri={IKONAT_E_VECORIVE[vecoria.celesi]} madhesia={17} ngjyra={t.teksti} />
      </View>
      <View style={styles.info}>
        <T pesha="trashe" madhesia={15.5}>
          {vecoria.titulli}
        </T>
        <T zbehur madhesia={13}>
          {gjendja}
        </T>
      </View>
      {gati && (
        <View style={[styles.bere, { backgroundColor: t.ok }]} accessibilityElementsHidden importantForAccessibility="no">
          <Ikona emri={IKONAT.check} madhesia={11} ngjyra={t.sfondi} />
        </View>
      )}
      {hapet ? (
        <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
      ) : (
        <Ikona emri={IKONAT.kycja} madhesia={13} ngjyra={t.zbehur} />
      )}
    </Animated.View>
  );

  const [shtypur, setShtypur] = useState(false);
  const stiliIShtypjes = ({ pressed }: { pressed: boolean }) => [
    !iFundit && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.vija },
    pressed && { backgroundColor: t.karta2 },
  ];

  if (!hapet || vecoria.href === null) {
    return (
      <Pressable
        onPress={() => {
          prekja.lehte();
          dridhu();
        }}
        style={stiliIShtypjes}
        accessibilityRole="button"
        accessibilityState={{ disabled: true }}
        accessibilityLabel={`${vecoria.titulli}, ${gjendja}${gati ? ", e bërë" : ""}`}
      >
        {permbajtja}
      </Pressable>
    );
  }
  return (
    <Link href={vecoria.href} asChild>
      {/* Link asChild s'pranon stil-funksion as varg (AGENTS.md): gjendja e shtypjes mbahet vetë dhe stili rrafshohet. */}
      <Pressable
        onPressIn={() => setShtypur(true)}
        onPressOut={() => setShtypur(false)}
        android_ripple={{ color: t.karta2 }}
        style={StyleSheet.flatten([
          !iFundit && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.vija },
          shtypur && Platform.OS === "ios" && { backgroundColor: t.karta2 },
        ])}
        accessibilityRole="button"
        accessibilityLabel={`${vecoria.titulli}, ${gjendja}${gati ? ", e bërë" : ""}`}
      >
        {permbajtja}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 16 },
  ikona: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  bere: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  info: { flex: 1, gap: 2 },
});
