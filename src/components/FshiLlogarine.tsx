// "Fshije llogarinë": dy konfirmime të sistemit, pastaj serveri fshin llogarinë me gjithë të dhënat.
// Pas suksesit rojet te _layout.tsx e kthejnë përdoruesin si mysafir.
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { fshirjaNePritje, fshiLlogarine } from "@/lib/fshirja";
import type { Lloji } from "@/lib/hyrja";
import { paInternet } from "@/lib/mesazhet";
import { prekja } from "@/lib/prekja";
import { useRrjeti } from "@/lib/rrjeti";
import { useSesioni } from "@/lib/sesioni";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const CKA_FSHIHET: Record<Lloji, string> = {
  kerkues:
    "Fshihen përgjithmonë: llogaria, CV-të (edhe PDF-të), analizat, rezultatet e “A jam gati?”, intervistat dhe punët e ruajtura.",
  punedhenes:
    "Fshihen përgjithmonë: llogaria, profili i kompanisë, pozitat që ke postuar, ftesat dhe bisedat me kandidatët, dhe partneritetet me qendrat.",
  qender:
    "Fshihen përgjithmonë: llogaria, profili i qendrës, thirrjet që ke postuar, rekomandimet dhe partneritetet. Studentët dalin nga qendra, por llogaritë e tyre mbeten.",
};

export default function FshiLlogarine({ lloji }: { lloji: Lloji }) {
  const t = useTema();
  const njofto = useNjoftim();
  const { kaInternet } = useRrjeti();
  const uid = useSesioni().sesioni?.user.id ?? null;
  const [duke_fshire, setDukeFshire] = useState(false);
  const [gjendja, setGjendja] = useState<{ uid: string; nePritje: boolean } | null>(null);
  const kerkesa = useRef(false);
  const gati = !!uid && gjendja?.uid === uid;
  const nePritje = gati && gjendja.nePritje;

  useEffect(() => {
    if (!uid) return;
    let aktiv = true;
    void fshirjaNePritje(uid).then((nePritje) => { if (aktiv) setGjendja({ uid, nePritje }); });
    return () => { aktiv = false; };
  }, [uid]);

  async function fshije() {
    if (!uid || kerkesa.current) return;
    kerkesa.current = true;
    setDukeFshire(true);
    try {
      await fshiLlogarine(uid);
      prekja.sukses();
      njofto("Llogaria u fshi", "sukses");
    } catch (e) {
      const nePritje = await fshirjaNePritje(uid);
      setGjendja({ uid, nePritje });
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "Llogaria s'u fshi. Provo përsëri.", "gabim");
    } finally {
      kerkesa.current = false;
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
    if (!gati || kerkesa.current) return;
    prekja.lehte();
    if (!kaInternet) {
      njofto(paInternet("llogaria s'mund të fshihet tani", false).cfare, "gabim");
      return;
    }
    if (nePritje) {
      void fshije();
      return;
    }
    Alert.alert("Ta fshijmë llogarinë?", CKA_FSHIHET[lloji], [
      { text: "Anulo", style: "cancel" },
      { text: "Vazhdo", style: "destructive", onPress: pyetHerenEDyte },
    ]);
  }

  return (
    <View>
      {(nePritje || duke_fshire) && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.body} accessibilityLiveRegion="polite">
          {duke_fshire
            ? "Fshirja po përpunohet…"
            : "Fshirja mbetet në pritje. Disa skedarë mund të jenë fshirë. Provo përsëri për ta përfunduar."}
        </T>
      )}
      <Prekshme
        onPress={pyet}
        disabled={!gati || duke_fshire}
        accessibilityRole="button"
        accessibilityLabel={nePritje ? "Provo përsëri fshirjen" : "Fshije llogarinë përgjithmonë"}
        accessibilityState={{ busy: duke_fshire, disabled: !gati || duke_fshire }}
        style={styles.butoni}
      >
        {duke_fshire ? <ActivityIndicator color={t.keq} /> : <Ikona emri={IKONAT.kosha} madhesia={16} ngjyra={t.keq} />}
        <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.keq}>
          {duke_fshire ? "Po fshihet llogaria…" : nePritje ? "Provo përsëri fshirjen" : "Fshije llogarinë"}
        </T>
      </Prekshme>
    </View>
  );
}

const styles = StyleSheet.create({
  butoni: { flexDirection: "row", gap: 8, minHeight: 48, alignItems: "center", justifyContent: "center" },
});
