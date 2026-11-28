// "Fshije llogarinë": dy konfirmime të sistemit, pastaj serveri fshin llogarinë me gjithë të dhënat.
// Pas suksesit rojet te _layout.tsx e kthejnë përdoruesin si mysafir.
import { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet } from "react-native";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { fshiLlogarine } from "@/lib/fshirja";
import type { Lloji } from "@/lib/hyrja";
import { paInternet } from "@/lib/mesazhet";
import { prekja } from "@/lib/prekja";
import { useRrjeti } from "@/lib/rrjeti";
import { useTema } from "@/lib/tema";

const CKA_FSHIHET: Record<Lloji, string> = {
  kerkues:
    "Fshihen përgjithmonë: llogaria, CV-të (edhe PDF-të), analizat, rezultatet e “A jam gati?”, intervistat dhe punët e ruajtura.",
  punedhenes: "Fshihen përgjithmonë: llogaria dhe të gjitha shpalljet që ke postuar.",
  qender: "Fshihen përgjithmonë: llogaria dhe të gjitha shpalljet që ke postuar.",
};

export default function FshiLlogarine({ lloji }: { lloji: Lloji }) {
  const t = useTema();
  const njofto = useNjoftim();
  const { kaInternet } = useRrjeti();
  const [duke_fshire, setDukeFshire] = useState(false);

  async function fshije() {
    setDukeFshire(true);
    try {
      await fshiLlogarine();
      prekja.sukses();
      njofto("Llogaria u fshi", "sukses");
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "Llogaria s'u fshi. Provo përsëri.", "gabim");
      setDukeFshire(false);
    }
  }

  function pyetHerenEDyte() {
    Alert.alert("Je krejt i sigurt?", "Kjo s'kthehet mbrapsht.", [
      { text: "Anulo", style: "cancel" },
      { text: "Fshije përgjithmonë", style: "destructive", onPress: fshije },
    ]);
  }

  function pyet() {
    if (duke_fshire) return;
    prekja.lehte();
    if (!kaInternet) {
      njofto(paInternet("llogaria s'mund të fshihet tani", false).cfare, "gabim");
      return;
    }
    Alert.alert("Ta fshijmë llogarinë?", CKA_FSHIHET[lloji], [
      { text: "Anulo", style: "cancel" },
      { text: "Vazhdo", style: "destructive", onPress: pyetHerenEDyte },
    ]);
  }

  return (
    <Prekshme
      onPress={pyet}
      disabled={duke_fshire}
      accessibilityRole="button"
      accessibilityLabel="Fshije llogarinë përgjithmonë"
      accessibilityState={{ busy: duke_fshire }}
      style={styles.butoni}
    >
      {duke_fshire ? (
        <ActivityIndicator color={t.keq} />
      ) : (
        <>
          <Ikona emri={IKONAT.kosha} madhesia={16} ngjyra={t.keq} />
          <T pesha="gjysme" madhesia={14} ngjyra={t.keq}>
            Fshije llogarinë
          </T>
        </>
      )}
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  butoni: { flexDirection: "row", gap: 8, minHeight: 48, alignItems: "center", justifyContent: "center" },
});
