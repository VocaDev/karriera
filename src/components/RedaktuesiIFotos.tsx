// Seksioni i fotos te "Plotëso profilin": fotoja (ose inicialet), "Ndrysho foton" dhe "Hiq foton". Leja e galerisë
// kërkohet vetëm kur prek butonin; nëse është e fikur, të çojmë te Cilësimet e telefonit.
import { useState } from "react";
import { ActivityIndicator, Alert, Linking, StyleSheet, View } from "react-native";

import FotoEProfilit from "@/components/FotoEProfilit";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { T } from "@/components/ui";
import { hiqFoton, ngarkoFoton, useFotoEProfilit, zgjidhFoton } from "@/lib/foto";
import { prekja } from "@/lib/prekja";
import { useTema } from "@/lib/tema";

export default function RedaktuesiIFotos({ uid, emri }: { uid: string | null; emri: string | null }) {
  const t = useTema();
  const njofto = useNjoftim();
  const { kaFoto, gabim, rilexo } = useFotoEProfilit(uid);
  const [duke, setDuke] = useState<"ngarkon" | "heq" | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);

  async function ndrysho() {
    if (!uid || duke) return;
    setGabimi(null);
    const z = await zgjidhFoton().catch(() => ({ lloji: "gabim" as const, mesazhi: "Galeria s'u hap. Provo përsëri." }));
    if (z.lloji === "anuluar") return;
    if (z.lloji === "pa_leje") {
      prekja.gabim();
      if (z.teCilesimet) {
        Alert.alert("Leja për fotot", z.mesazhi, [
          { text: "Jo tani", style: "cancel" },
          { text: "Hap Cilësimet", onPress: () => Linking.openSettings().catch(() => {}) },
        ]);
      } else setGabimi(z.mesazhi);
      return;
    }
    if (z.lloji === "gabim") {
      prekja.gabim();
      setGabimi(z.mesazhi);
      return;
    }
    setDuke("ngarkon");
    try {
      await ngarkoFoton(uid, z.uri);
      prekja.sukses();
      njofto("Fotoja u ndryshua", "sukses");
    } catch (e) {
      prekja.gabim();
      setGabimi(e instanceof Error ? e.message : "Fotoja s'u ruajt. Provo sërish.");
    } finally {
      setDuke(null);
    }
  }

  function hiq() {
    if (!uid || duke) return;
    Alert.alert("Ta heqim foton?", "Në vend të saj dalin inicialet e tua.", [
      { text: "Anulo", style: "cancel" },
      {
        text: "Hiq foton",
        style: "destructive",
        onPress: async () => {
          setDuke("heq");
          setGabimi(null);
          try {
            await hiqFoton(uid);
            prekja.sukses();
            njofto("Fotoja u hoq", "sukses");
          } catch (e) {
            prekja.gabim();
            setGabimi(e instanceof Error ? e.message : "Fotoja s'u hoq. Provo sërish.");
          } finally {
            setDuke(null);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.rreshti}>
      <View>
        <FotoEProfilit uid={uid} emri={emri} madhesia={72} />
        {duke && (
          <View style={[styles.mbulesa, { backgroundColor: t.sfondi }]} accessibilityLabel={duke === "ngarkon" ? "Po ruhet fotoja" : "Po hiqet fotoja"}>
            <ActivityIndicator color={t.teksti} />
          </View>
        )}
      </View>
      <View style={styles.flex}>
        <View style={styles.butonat}>
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel={kaFoto ? "Ndrysho foton" : "Shto një foto"}
            accessibilityState={{ disabled: !!duke }}
            disabled={!!duke}
            onPress={() => void ndrysho()}
            style={[styles.butoni, { backgroundColor: t.karta2 }]}
          >
            <T pesha="trashe" madhesia={14}>
              {kaFoto ? "Ndrysho foton" : "Shto një foto"}
            </T>
          </Prekshme>
          {kaFoto && (
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel="Hiq foton"
              disabled={!!duke}
              onPress={hiq}
              style={styles.butoni}
            >
              <T pesha="gjysme" madhesia={14} ngjyra={t.keq}>
                Hiq foton
              </T>
            </Prekshme>
          )}
        </View>
        {gabimi ? (
          <T madhesia={13} ngjyra={t.keq}>
            {gabimi}
          </T>
        ) : null}
        {gabim ? (
          <Prekshme accessibilityRole="button" onPress={() => { setGabimi(null); rilexo(); }} hitSlop={8}>
            <T zbehur madhesia={13}>
              Fotoja s&apos;u lexua. Prek për të provuar përsëri.
            </T>
          </Prekshme>
        ) : gabimi ? null : (
          <T zbehur madhesia={13}>
            Opsionale. Vetëm ti e sheh; punëdhënësi jo, derisa ta zbulosh vetë identitetin.
          </T>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 6 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 14 },
  butonat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  butoni: { borderRadius: 999, paddingHorizontal: 14, minHeight: 44, justifyContent: "center" },
  mbulesa: { ...StyleSheet.absoluteFill, borderRadius: 999, opacity: 0.7, alignItems: "center", justifyContent: "center" },
});
