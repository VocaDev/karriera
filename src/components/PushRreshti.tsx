// Cilësimet → Njoftimet: "Mesazhet nga kompanitë" (push nga serveri). I fikur si parazgjedhje; leja e sistemit
// kërkohet vetëm kur e ndez. Fikja e fshin token-in e këtij telefoni nga serveri. Çelësi i sistemit (AGENTS.md #13).
import { useState } from "react";
import { Linking, StyleSheet, Switch, View } from "react-native";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { fikPush, mbeshtetetPush, NE_EXPO_GO, ndizPush, useGjendjaEPushit } from "@/lib/push";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

const PA_SERVER = "Zgjedhja u ruajt në telefon. Njoftimet nga serveri s'janë hapur ende.";

export default function PushRreshti() {
  const t = useTema();
  const njofto = useNjoftim();
  const { sesioni } = useSesioni();
  const uid = sesioni?.user.id ?? null;
  const g = useGjendjaEPushit(uid);
  const [duke_ndryshuar, setDukeNdryshuar] = useState(false);
  const mbeshtetet = mbeshtetetPush();
  const ndezur = g.konfirmuar;
  // E ndezi, por leja u hoq te cilësimet e telefonit (ose u refuzua): e themi, që të mos presë diçka që s'vjen.
  const refuzuar = g.leja === "refuzuar" && g.cilesimi !== "fikur";
  const vija = { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth };

  async function ndrysho(vlera: boolean) {
    if (!uid || duke_ndryshuar) return;
    prekja.zgjedhje();
    setDukeNdryshuar(true);
    try {
      if (!vlera) {
        if ((await fikPush(uid)) === "pa_server") njofto(PA_SERVER, "gabim");
        return;
      }
      const r = await ndizPush(uid);
      if (r === "ndezur") {
        prekja.sukses();
        njofto("Do të të njoftojmë kur të shkruan një kompani", "sukses");
      } else if (r === "pa_server") {
        njofto(PA_SERVER, "gabim");
      } else if (r === "refuzuar") {
        prekja.gabim();
        njofto("Njoftimet janë të fikura për Karrierën te telefoni.", "gabim");
      } else if (r === "pa_mbeshtetje") {
        njofto("Ky version i app-it s'merr njoftime nga serveri.", "gabim");
      } else {
        prekja.gabim();
        njofto("Njoftimet s'u ndezën. Provo përsëri pas pak.", "gabim");
      }
    } finally {
      g.rilexo();
      setDukeNdryshuar(false);
    }
  }

  return (
    <View style={vija}>
      <View style={styles.rreshti}>
        <View style={styles.teksti}>
          <T pesha="gjysme" madhesia={15} nativeID="push-kompanite">
            Mesazhet nga kompanitë
          </T>
          <T zbehur madhesia={13}>
            {mbeshtetet
              ? NE_EXPO_GO
                ? "Kur një kompani të fton ose të shkruan. Në Expo Go mund të mos vijnë: njoftimet nga serveri punojnë plotësisht në versionin e instaluar të app-it."
                : "Kur një kompani të fton ose të shkruan. Ti mbetesh anonim."
              : "Ky version i app-it s'merr njoftime nga serveri (Expo Go në Android). Vijnë në versionin e instaluar të app-it."}
          </T>
        </View>
        <Switch
          value={ndezur}
          onValueChange={ndrysho}
          disabled={!g.gati || duke_ndryshuar || !mbeshtetet}
          accessibilityLabel="Njoftim kur të shkruan një kompani"
          accessibilityLabelledBy="push-kompanite"
        />
      </View>
      {g.cilesimi === "ne_pritje" && !refuzuar && mbeshtetet && (
        <View style={[styles.rreshti, vija]}>
          <T zbehur madhesia={13} style={styles.teksti} accessibilityLiveRegion="polite">
            Regjistrimi është në pritje. Ndizi përsëri për ta provuar.
          </T>
        </View>
      )}
      {refuzuar && mbeshtetet && (
        <View style={[styles.rreshti, vija]}>
          <T zbehur madhesia={13} style={styles.teksti} accessibilityLiveRegion="polite">
            Njoftimet janë të fikura për Karrierën te cilësimet e telefonit. Ndizi aty që të vijnë.
          </T>
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel="Hap cilësimet e telefonit"
            hitSlop={6}
            onPress={() => void Linking.openSettings()}
            style={[styles.butoni, { backgroundColor: t.karta2 }]}
          >
            <T pesha="gjysme" madhesia={14}>
              Hap cilësimet
            </T>
          </Prekshme>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 56 },
  teksti: { flex: 1, gap: 2 },
  butoni: { borderRadius: 999, paddingHorizontal: 14, minHeight: 44, justifyContent: "center" },
});
