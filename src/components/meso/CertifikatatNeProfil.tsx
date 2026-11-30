// Certifikatat te Profili i kërkuesit (dëshmia e vet): tri të fundit dhe lidhja te lista e plotë.
// Vendoset te components/ProfiliIm.tsx: {kerkues && <CertifikatatNeProfil />}.
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { Pulsi, Vije } from "@/components/Skeleti";
import { IKONAT_E_MESOS } from "@/components/meso/RreshtiBurimit";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { GabimMesoIMbyllur, listoCertifikatat, rrugaMeso } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import { dataShqip } from "@/lib/meso-logjika";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

export default function CertifikatatNeProfil() {
  const t = useTema();
  const router = useRouter();
  const { sesioni } = useSesioni();
  const { teDhenat, gabimi } = useLeximin(listoCertifikatat, sesioni?.user.id ?? "mysafir", !!sesioni);
  // Para se tabela të hapet në server, Profili mbetet siç ishte.
  if (gabimi instanceof GabimMesoIMbyllur) return null;
  const sa = teDhenat?.length ?? 0;

  return (
    <Prekshme
      onPress={() => {
        prekja.zgjedhje();
        router.push(rrugaMeso("/stervitja/meso/certifikatat"));
      }}
      accessibilityRole="button"
      accessibilityLabel={sa > 0 ? `Certifikatat e mia, ${sa}` : "Certifikatat e mia"}
    >
      <Karta style={styles.karta}>
        <View style={styles.rresht}>
          <Ikona emri={IKONAT_E_MESOS.certifikata} madhesia={18} ngjyra={t.theksi} />
          <T pesha="trashe" madhesia={16} style={styles.flex}>
            Certifikatat e mia{teDhenat ? ` (${sa})` : ""}
          </T>
          <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
        </View>
        {teDhenat === null ? (
          gabimi !== null ? (
            <T zbehur madhesia={13.5}>
              S&apos;u lexuan tani. Prek për të provuar përsëri.
            </T>
          ) : (
            <Pulsi>
              <Vije gjeresia="62%" lartesia={13} />
            </Pulsi>
          )
        ) : sa === 0 ? (
          <T zbehur madhesia={13.5}>
            Shto çka ke fituar. I sheh vetëm ti.
          </T>
        ) : (
          teDhenat.slice(0, 3).map((c) => (
            <T key={c.id} zbehur madhesia={13.5}>
              {c.emri} · {c.leshuesi}, {dataShqip(c.data_leshimit)}
            </T>
          ))
        )}
      </Karta>
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  karta: { gap: 8 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 8 },
});
