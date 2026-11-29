// "Shiko një shembull" (UX #2): si duket "A jam gati?" para se të krijosh llogari. Pa AI dhe pa thirrje në server:
// të dhënat janë të shkruara këtu, për një punë të sajuar, dhe ekrani e thotë qartë që s'është CV-ja jote.
import { Stack, useRouter, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";

import { Butoni, UnazaEGatishmerise } from "@/components/GatiPjeset";
import { RrugaEMadhe } from "@/components/RrugaEGatishmerise";
import { Faqja, IKONAT, Ikona, Karta, T } from "@/components/ui";
import { rrugaEHyrjes } from "@/lib/mysafiri";
import { useTema } from "@/lib/tema";

const SHEMBULLI = {
  puna: "Asistent/e administrative",
  kompania: "Kompani shembull",
  perqindja: 64,
  ke: ["Word", "Email profesional", "Organizim", "Anglisht B2"],
  mungon: ["Excel (tabela, formula)", "Arkivim dokumentesh"],
  hapat: [
    "Ndiq një kurs falas për Excel (rreth 2 orë) dhe bëj një tabelë me formula.",
    "Praktiko intervistën: 3–4 pyetje për punë zyre.",
  ],
};

export default function Shembull() {
  const t = useTema();
  const router = useRouter();
  return (
    <Faqja>
      <Stack.Screen options={{ title: "Shembull" }} />
      <View style={[styles.etiketa, { backgroundColor: t.karta2 }]} accessible accessibilityRole="text">
        <Ikona emri={IKONAT.info} madhesia={16} ngjyra={t.teksti} />
        <T pesha="trashe" madhesia={14}>
          Shembull · jo CV-ja jote
        </T>
      </View>

      <View style={styles.koka}>
        <UnazaEGatishmerise perqindja={SHEMBULLI.perqindja} />
        <T zbehur madhesia={14} style={styles.qendroj}>
          {SHEMBULLI.puna}, {SHEMBULLI.kompania}
        </T>
      </View>

      <Karta style={styles.karta}>
        <RrugaEMadhe tani={2} />
      </Karta>

      <Karta style={styles.karta}>
        <T pesha="trashe" madhesia={15}>
          Çka ke · {SHEMBULLI.ke.length}
        </T>
        <View style={styles.etiketat}>
          {SHEMBULLI.ke.map((a) => (
            <View key={a} style={[styles.aftesia, { backgroundColor: t.karta2 }]}>
              <Ikona emri={IKONAT.check} madhesia={12} ngjyra={t.okTekst} />
              <T pesha="gjysme" madhesia={13}>
                {a}
              </T>
            </View>
          ))}
        </View>
        <T pesha="trashe" madhesia={15} style={styles.titulliIDyte}>
          Çka të mungon · {SHEMBULLI.mungon.length}
        </T>
        <View style={styles.etiketat}>
          {SHEMBULLI.mungon.map((a) => (
            <View key={a} style={[styles.aftesia, { borderWidth: 1, borderColor: t.keq }]}>
              <T pesha="trashe" madhesia={12} ngjyra={t.keq}>
                ✕
              </T>
              <T pesha="gjysme" madhesia={13}>
                {a}
              </T>
            </View>
          ))}
        </View>
      </Karta>

      <Karta style={styles.karta}>
        <T pesha="trashe" madhesia={15}>
          Si ta mbyllësh boshllëkun
        </T>
        {SHEMBULLI.hapat.map((h, i) => (
          <View key={h} style={styles.hapi}>
            <T pesha="trashe" madhesia={14}>
              {i + 1}.
            </T>
            <T madhesia={14.5} style={styles.flex}>
              {h}
            </T>
          </View>
        ))}
      </Karta>

      <T zbehur madhesia={13} style={styles.qendroj}>
        Me llogari, kjo llogaritet nga CV-ja jote dhe shpallja e vërtetë, për çdo punë që zgjedh.
      </T>
      <Butoni teksti="Bëje për CV-në tënde · 2 minuta" onPress={() => router.push(rrugaEHyrjes({ menyra: "regjistrohu" }) as Href)} />
    </Faqja>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  etiketa: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "center", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  koka: { alignItems: "center", gap: 8 },
  qendroj: { textAlign: "center" },
  karta: { gap: 10 },
  titulliIDyte: { marginTop: 6 },
  etiketat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  aftesia: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  hapi: { flexDirection: "row", gap: 10 },
});
