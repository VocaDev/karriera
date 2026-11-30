// "Kjo javë" te Profili (bordi 18): ditët e javës H M M E P Sh D, me pikë portokalli për ditët me praktikë
// (karta praktike në telefon ose intervistë e mbyllur), si "Java jote" te Kreu. Pa numra të shpikur.
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Karta, T } from "@/components/ui";
import { lexoHistorikun } from "@/lib/intervista/klienti";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { ditaLokale, eHenaEJaves } from "@/lib/streak";
import { lexoDitet } from "@/lib/streak-ruajtja";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const SHKRONJAT_E_DITEVE = ["H", "M", "M", "E", "P", "Sh", "D"];
const EMRAT_E_DITEVE = ["E hënë", "E martë", "E mërkurë", "E enjte", "E premte", "E shtunë", "E diel"];

export default function JavaEProfilit({ uid }: { uid: string }) {
  const t = useTema();
  const [ditet, setDitet] = useState<Set<string> | null>(null);

  useFocusEffect(
    useCallback(() => {
      let aktiv = true;
      void Promise.all([
        lexoDitet(uid).catch(() => [] as string[]),
        meKohe(lexoHistorikun(30), KOHA_E_LEXIMIT)
          .then((h) => h.map((r) => ditaLokale(new Date(r.data))))
          .catch(() => [] as string[]),
      ]).then(([lokale, intervista]) => {
        if (aktiv) setDitet(new Set([...lokale, ...intervista]));
      });
      return () => {
        aktiv = false;
      };
    }, [uid]),
  );

  if (ditet === null) return null;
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
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
          {bere === 1 ? "1 ditë" : `${bere} ditë`}
        </T>
      </View>
      <View style={styles.ditet}>
        {SHKRONJAT_E_DITEVE.map((s, i) => (
          <View
            key={i}
            style={styles.dita}
            accessible
            accessibilityLabel={`${EMRAT_E_DITEVE[i]}: ${javet[i] ? "praktikë" : "pa praktikë"}`}
          >
            <View style={[styles.pika, { backgroundColor: javet[i] ? t.theksi : t.karta2 }]} />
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
  pika: { width: 22, height: 22, borderRadius: 11 },
});
