// "Kjo javë" te Profili (bordi 18): ditët e javës H M M E P Sh D, me pikë portokalli dhe ✓ për ditët me praktikë (karta
// praktike në telefon ose intervistë e mbyllur), dhe "2 nga 3 ditë" kundrejt objektivit javor. Pa numra të shpikur.
// Intervistat i jep Profili (i njëjti lexim ushqen edhe rreshtin "Intervistat e tua"); ditët e kartave lexohen këtu.
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { javaNeProfil } from "@/lib/profili-rreshtat";
import { ditaLokale, eHenaEJaves } from "@/lib/streak";
import { lexoDitet } from "@/lib/streak-ruajtja";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const SHKRONJAT_E_DITEVE = ["H", "M", "M", "E", "P", "Sh", "D"];
const EMRAT_E_DITEVE = ["E hënë", "E martë", "E mërkurë", "E enjte", "E premte", "E shtunë", "E diel"];

/** `intervistat`: datat e intervistave të mbyllura (null derisa të vijë leximi). Karta mban formën e vet që nga fillimi. */
export default function JavaEProfilit({ uid, intervistat }: { uid: string; intervistat: readonly { data: string }[] | null }) {
  const t = useTema();
  const [lokale, setLokale] = useState<string[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      let aktiv = true;
      void lexoDitet(uid)
        .catch(() => [] as string[])
        .then((l) => {
          if (aktiv) setLokale(l);
        });
      return () => {
        aktiv = false;
      };
    }, [uid]),
  );

  const ditet = new Set([...(lokale ?? []), ...(intervistat ?? []).map((r) => ditaLokale(new Date(r.data)))]);
  const ngarkuar = lokale !== null && intervistat !== null;
  const hena = new Date(`${eHenaEJaves(new Date())}T00:00:00`);
  const javet = SHKRONJAT_E_DITEVE.map((_, i) => {
    const d = new Date(hena);
    d.setDate(hena.getDate() + i);
    return ditet.has(ditaLokale(d));
  });
  const bere = javet.filter(Boolean).length;

  return (
    <Karta style={styles.karta}>
      <View style={styles.koka}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} style={styles.flex}>
          Kjo javë
        </T>
        {ngarkuar && (
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            {javaNeProfil(bere)}
          </T>
        )}
      </View>
      <View style={styles.ditet}>
        {SHKRONJAT_E_DITEVE.map((s, i) => (
          <View
            key={i}
            style={styles.dita}
            accessible
            accessibilityLabel={`${EMRAT_E_DITEVE[i]}: ${javet[i] ? "praktikë" : "pa praktikë"}`}
          >
            <View style={[styles.pika, { backgroundColor: javet[i] ? t.theksi : t.karta2 }]}>
              {javet[i] && <Ikona emri={IKONAT.check} madhesia={13} ngjyra="#FFFFFF" />}
            </View>
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
              {s}
            </T>
          </View>
        ))}
      </View>
    </Karta>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  karta: { gap: 12 },
  koka: { flexDirection: "row", alignItems: "baseline" },
  ditet: { flexDirection: "row", justifyContent: "space-between" },
  dita: { alignItems: "center", gap: 6, minWidth: 32 },
  pika: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
});
