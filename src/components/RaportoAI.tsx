// Lidhja e qetë "Raporto" poshtë tekstit të AI-së (Google Play, bordi 15r): gri, e vogël, pa kornizë.
// Hap fletën /raporto; pasi dërgohet, i njëjti tekst tregon "U raportua" deri sa të mbyllet app-i.
import { useRouter, type Href } from "expo-router";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { celesiIRaportit, useURaportua, type ObjektiIRaportit } from "@/lib/raportimet";
import { KUFIJTE_E_RAPORTIT } from "@/lib/raportimet-logjika";
import { useTema } from "@/lib/tema";

/** Rruga e fletës për këtë tekst (edhe për mbajtjen e gishtit te pyetja e intervistës). */
export function rrugaERaportit(o: ObjektiIRaportit): Href {
  return {
    pathname: "/raporto",
    params: {
      burimi: o.burimi,
      objekt: o.objektId,
      ...(o.pjesa ? { pjesa: o.pjesa } : {}),
      ...(o.teksti ? { teksti: o.teksti.slice(0, KUFIJTE_E_RAPORTIT.teksti) } : {}),
    },
  } as unknown as Href;
}

export default function RaportoAI({
  etiketa = "Raporto",
  style,
  ...objekti
}: ObjektiIRaportit & { etiketa?: string; style?: StyleProp<ViewStyle> }) {
  const t = useTema();
  const router = useRouter();
  const uRaportua = useURaportua(celesiIRaportit(objekti));
  if (uRaportua) {
    return (
      <View style={[styles.lidhja, style]} accessible accessibilityLabel="U raportua">
        <Ikona emri={IKONAT.check} madhesia={13} ngjyra={t.zbehur} />
        <T zbehur pesha="gjysme" madhesia={12.5}>
          U raportua
        </T>
      </View>
    );
  }
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={etiketa}
      accessibilityHint="Hap fletën për të raportuar këtë tekst të AI-së"
      hitSlop={10}
      onPress={() => router.push(rrugaERaportit(objekti))}
      style={[styles.lidhja, style]}
    >
      <Ikona emri={IKONAT.flamuri} madhesia={13} ngjyra={t.zbehur} />
      <T zbehur pesha="gjysme" madhesia={12.5}>
        {etiketa}
      </T>
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  lidhja: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-end", minHeight: 28 },
});
