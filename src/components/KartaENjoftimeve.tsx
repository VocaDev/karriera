// Pyetja në kontekst (vetëm një herë për llogari): pas ftesës së parë, "Të të njoftojmë kur të shkruan një kompani?".
// Leja e sistemit del vetëm pasi prek "Ndiz njoftimet". "Jo tani" s'pyet më; mbetet çelësi te Cilësimet → Njoftimet.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { mbeshtetetPush, ndizPush, shenoQeUPyet, uPyetPasFteses, useGjendjaEPushit } from "@/lib/push";
import { duhetPyeturPasFteses } from "@/lib/push-logjika";
import { useSesioni } from "@/lib/sesioni";
import { PUSH_NGA_SERVERI } from "@/lib/vecorite";
import { useTema } from "@/lib/tema";

export default function KartaENjoftimeve({ ftesat }: { ftesat: number }) {
  const t = useTema();
  const njofto = useNjoftim();
  const { sesioni } = useSesioni();
  const uid = sesioni?.user.id ?? null;
  const g = useGjendjaEPushit(uid);
  const [pyetja, setPyetja] = useState<{ uid: string; uPyet: boolean } | null>(null);
  const [duke_ndezur, setDukeNdezur] = useState(false);

  useEffect(() => {
    if (!uid) return;
    let aktiv = true;
    void uPyetPasFteses(uid).then((uPyet) => aktiv && setPyetja({ uid, uPyet }));
    return () => {
      aktiv = false;
    };
  }, [uid]);

  const shfaq =
    PUSH_NGA_SERVERI &&
    !!uid &&
    g.gati &&
    pyetja?.uid === uid &&
    duhetPyeturPasFteses({ ftesat, uPyet: pyetja.uPyet, cilesimi: g.cilesimi, leja: g.leja, mbeshtetet: mbeshtetetPush() });
  if (!shfaq || !uid) return null;

  async function mbyll() {
    if (!uid) return;
    await shenoQeUPyet(uid);
    setPyetja({ uid, uPyet: true });
  }

  async function ndiz() {
    if (!uid || duke_ndezur) return;
    prekja.zgjedhje();
    setDukeNdezur(true);
    const r = await ndizPush(uid);
    setDukeNdezur(false);
    await mbyll();
    g.rilexo();
    if (r === "ndezur") {
      prekja.sukses();
      njofto("Do të të njoftojmë kur të shkruan një kompani", "sukses");
    } else if (r === "pa_server") {
      njofto("Zgjedhja u ruajt. Njoftimet nga serveri s'janë hapur ende.", "gabim");
    } else if (r === "refuzuar") {
      njofto("Pa leje s'të njoftojmë. E ndez kur të duash te Cilësimet → Njoftimet.", "gabim");
    } else {
      njofto("Njoftimet s'u ndezën. Provo te Cilësimet → Njoftimet.", "gabim");
    }
  }

  return (
    <Karta style={styles.karta}>
      <View style={styles.koka}>
        <View style={[styles.pllaka, { backgroundColor: t.karta2 }]}>
          <Ikona emri={IKONAT.email} madhesia={18} ngjyra={t.teksti} />
        </View>
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={16}>
            Të të njoftojmë kur të shkruan një kompani?
          </T>
          <T zbehur madhesia={13.5}>
            Që të mos humbasësh një ftesë. Njoftimi s&apos;tregon emrin tënd dhe e fik kur të duash.
          </T>
        </View>
      </View>
      <View style={styles.butonat}>
        <Prekshme
          accessibilityRole="button"
          accessibilityState={{ busy: duke_ndezur }}
          onPress={() => void ndiz()}
          style={[styles.butoni, { backgroundColor: t.teksti }]}
        >
          <T pesha="trashe" madhesia={15} ngjyra={t.sfondi}>
            Ndiz njoftimet
          </T>
        </Prekshme>
        <Prekshme accessibilityRole="button" onPress={() => void mbyll()} style={[styles.butoni, { backgroundColor: t.karta2 }]}>
          <T pesha="gjysme" madhesia={15}>
            Jo tani
          </T>
        </Prekshme>
      </View>
    </Karta>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  karta: { gap: 12 },
  koka: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  pllaka: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  butonat: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  butoni: { borderRadius: 999, paddingHorizontal: 18, minHeight: 44, justifyContent: "center" },
});
