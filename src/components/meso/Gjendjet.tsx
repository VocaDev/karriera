// Gjendjet e përbashkëta të ekraneve të Mëso-s: skeleti (forma e kartave të burimeve), gabimi / pa internet,
// ftesa për mysafirin dhe butoni i vogël dytësor.
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import Prekshme from "@/components/Prekshme";
import { Pulsi, Vije } from "@/components/Skeleti";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { useDridhja } from "@/lib/levizja";
import { GabimMesoIMbyllur } from "@/lib/meso";
import { rrugaEHyrjes } from "@/lib/mysafiri";
import { prekja } from "@/lib/prekja";
import { pamjaEGabimit } from "@/lib/rrjeti";
import { useTema } from "@/lib/tema";

export function SkeletiIBurimeve({ sa = 3, etiketa = "Po ngarkohet" }: { sa?: number; etiketa?: string }) {
  return (
    <View style={styles.lista} accessible accessibilityLabel={etiketa}>
      {Array.from({ length: sa }, (_, i) => (
        <Karta key={i} style={styles.skeletiKarta}>
          <Pulsi>
            <View style={styles.skeleti}>
              <Vije gjeresia={76} lartesia={54} rrezja={12} />
              <View style={styles.skeletiTeksti}>
                <Vije gjeresia="82%" lartesia={15} />
                <Vije gjeresia="58%" lartesia={12} />
              </View>
            </View>
          </Pulsi>
        </Karta>
      ))}
    </View>
  );
}

export function ButoniIVogel({ teksti, onPress, plot = false }: { teksti: string; onPress: () => void; plot?: boolean }) {
  const t = useTema();
  return (
    <Prekshme
      onPress={() => {
        prekja.zgjedhje();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={teksti}
      style={StyleSheet.flatten([styles.butoni, plot ? { backgroundColor: t.teksti } : { backgroundColor: t.karta2 }])}
    >
      <T pesha="trashe" madhesia={14.5} ngjyra={plot ? t.sfondi : t.teksti}>
        {teksti}
      </T>
    </Prekshme>
  );
}

/** Leximi dështoi. `mbetet`: çka mbetet në ekran pa të (fjalia e "pa internet"). */
export function KartaEGabimit({ gabimi, mbetet, provo }: { gabimi: unknown; mbetet: string; provo: () => void }) {
  const pamja =
    gabimi instanceof GabimMesoIMbyllur
      ? { titulli: "Ende s'është hapur", teksti: gabimi.message }
      : pamjaEGabimit(gabimi, "Leximi dështoi", mbetet, true, "faqja");
  return (
    <Karta style={styles.kartaGabimit}>
      <View style={styles.titulliGabimit} accessibilityLiveRegion="polite">
        <Ikona emri={IKONAT.alarm} madhesia={18} />
        <T pesha="trashe" madhesia={15.5} style={styles.flex}>
          {pamja.titulli}
        </T>
      </View>
      <T zbehur madhesia={13.5}>
        {pamja.teksti}
      </T>
      <ButoniIVogel teksti="Provo përsëri" onPress={provo} />
    </Karta>
  );
}

/** Mysafiri shfleton lirisht; progresi dhe certifikatat kërkojnë llogari (si veçoritë tjera të kyçura). */
export function KartaPerMysafirin({ teksti }: { teksti: string }) {
  const router = useRouter();
  const { stili, dridhu } = useDridhja();
  const t = useTema();
  return (
    <Karta style={styles.kartaGabimit}>
      <View style={styles.titulliGabimit}>
        <Ikona emri={IKONAT.kycja} madhesia={16} />
        <T pesha="trashe" madhesia={15.5} style={styles.flex}>
          Me llogari
        </T>
      </View>
      <T zbehur madhesia={13.5}>
        {teksti}
      </T>
      <Animated.View style={stili}>
        <Prekshme
          onPress={() => {
            prekja.lehte();
            dridhu();
            router.push(rrugaEHyrjes({ menyra: "regjistrohu" }));
          }}
          accessibilityRole="button"
          accessibilityLabel="Krijo llogari"
          style={StyleSheet.flatten([styles.butoni, { backgroundColor: t.teksti }])}
        >
          <T pesha="trashe" madhesia={14.5} ngjyra={t.sfondi}>
            Krijo llogari
          </T>
        </Prekshme>
      </Animated.View>
    </Karta>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  lista: { gap: 12 },
  skeletiKarta: { padding: 12 },
  skeleti: { flexDirection: "row", alignItems: "center", gap: 12 },
  skeletiTeksti: { flex: 1, gap: 8 },
  butoni: { borderRadius: 999, minHeight: 44, paddingHorizontal: 18, alignItems: "center", justifyContent: "center" },
  kartaGabimit: { gap: 10 },
  titulliGabimit: { flexDirection: "row", alignItems: "center", gap: 8 },
});
