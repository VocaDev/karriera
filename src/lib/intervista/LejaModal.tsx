// Leja e mikrofonit (bordi, ekranet 38 dhe 39): fletë e sistemit para dritares së iOS që shpjegon pse, dhe ekrani "leja u
// refuzua" me rrugën për te Cilësimet ose Shkruaj. Hapet vetëm nga Fol (useZeri); asnjëherë në hapjen e parë të app-it.
import { Modal, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Ikona, T } from "@/components/ui";
import { useTema } from "@/lib/tema";

import { Butoni } from "./ui";

/**
 * "jo_tani": s'u dha, por telefoni mund ta pyesë ende (u prek "Jo tani", ose Android pas refuzimit të parë). Te Cilësimet
 * s'ka çka të ndizet: në iPhone çelësi del vetëm pasi sistemi ka pyetur një herë. "refuzuar": vetëm Cilësimet e ndryshojnë.
 */
export type FazaELejes = "shpjegim" | "jo_tani" | "refuzuar";
export type LlojiILejes = "mikrofon" | "kamera";

const MIKROFONI = { ios: "mic.fill", android: "mic" };
const MIKROFONI_I_FIKUR = { ios: "mic.slash.fill", android: "mic_off" };
const KAMERA = { ios: "camera.fill", android: "photo_camera" };
const KAMERA_E_FIKUR = { ios: "video.slash.fill", android: "videocam_off" };

export function LejaModal({
  lloji = "mikrofon",
  faza,
  emri,
  onVazhdo,
  onJo,
  onHapCilesimet,
  onVazhdoMeShkrim,
}: {
  lloji?: LlojiILejes;
  faza: FazaELejes | null;
  /** Emri i intervistuesit (Arta · Arbër). */
  emri: string;
  onVazhdo: () => void;
  onJo: () => void;
  onHapCilesimet: () => void;
  onVazhdoMeShkrim: () => void;
}) {
  const t = useTema();
  const kufijte = useSafeAreaInsets();
  const refuzuar = faza === "refuzuar" || faza === "jo_tani";
  const mundTePyetet = faza === "jo_tani";
  const kamera = lloji === "kamera";
  return (
    <Modal
      visible={faza !== null}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : undefined}
      onRequestClose={refuzuar ? onVazhdoMeShkrim : onJo}
    >
      <View style={[styles.faqja, { backgroundColor: t.sfondi, paddingBottom: Math.max(kufijte.bottom, 16) }]}>
        {refuzuar ? (
          <View style={styles.permbajtja}>
            <View style={[styles.rrethi, { backgroundColor: t.karta2 }]}>
              <Ikona emri={kamera ? KAMERA_E_FIKUR : MIKROFONI_I_FIKUR} madhesia={30} ngjyra={t.keq} />
            </View>
            <T pesha="trashe" madhesia={26} style={styles.majtas} accessibilityRole="header">
              {mundTePyetet
                ? kamera ? "Vazhdo pa kamerë" : "Vazhdo pa mikrofon"
                : kamera ? "Kamera është e fikur për Karriera" : "Mikrofoni është i fikur për Karriera"}
            </T>
            <T zbehur madhesia={15} style={styles.majtas}>
              {mundTePyetet
                ? kamera
                  ? "Pa kamerë intervista punon, por pa këshillat për kontaktin me sy. Nëse ndërron mendje, lejoje tani ose më vonë te butoni \"Kamera\"."
                  : `Pa mikrofon intervista punon, por vetëm me shkrim. Nëse do t'i përgjigjesh ${emri} me zë, lejoje mikrofonin.`
                : kamera
                  ? "Pa kamerë intervista punon, por pa këshillat për kontaktin me sy. Për ta ndezur:"
                  : `Pa mikrofon intervista punon, por vetëm me shkrim. Për t'iu përgjigjur ${emri} me zë:`}
            </T>
            {!mundTePyetet && (
            <View style={[styles.hapat, { backgroundColor: t.karta, borderColor: t.vija }]}>
              {["Hap Cilësimet e telefonit", "Gjej Karriera", kamera ? "Aktivizo Kamerën" : "Aktivizo Mikrofonin"].map((h, i) => (
                <View key={h} style={styles.hapi}>
                  <View style={[styles.numri, { backgroundColor: t.karta2 }]}>
                    <T pesha="trashe" madhesia={13}>
                      {i + 1}
                    </T>
                  </View>
                  <T madhesia={15} style={styles.flex}>
                    {h}
                  </T>
                </View>
              ))}
            </View>
            )}
          </View>
        ) : (
          <View style={styles.permbajtja}>
            <View style={[styles.rrethi, { backgroundColor: t.theksiButë }]}>
              <Ikona emri={kamera ? KAMERA : MIKROFONI} madhesia={30} ngjyra={t.theksi} />
            </View>
            <T pesha="trashe" madhesia={26} style={styles.majtas} accessibilityRole="header">
              {kamera ? `${emri} duhet të të shohë` : `${emri} duhet të të dëgjojë`}
            </T>
            <T zbehur madhesia={15} style={styles.majtas}>
              {kamera
                ? "Kamera ndizet vetëm kur prek butonin \"Kamera\" dhe të tregon veten. Gjatë përgjigjeve një shirit i vogël tregon përafërsisht sa e shikon kamerën dhe të kujton butësisht kur e largon shikimin; llogaritet vetëm në telefon, ruhen vetëm numra dhe kurrë imazhe."
                : `${emri} të pyet me zë dhe ti përgjigjesh duke folur. Mikrofoni hapet vetëm kur prek butonin e tij. Zëri kthehet në tekst dhe nuk ruhet.`}
            </T>
            <T zbehur madhesia={13.5} style={styles.majtas}>
              Pastaj telefoni e kërkon lejen një herë.
            </T>
          </View>
        )}
        <View style={styles.butonat}>
          {refuzuar ? (
            <>
              {mundTePyetet ? (
                <Butoni teksti={kamera ? "Lejo kamerën" : "Lejo mikrofonin"} onPress={onVazhdo} />
              ) : (
                <Butoni teksti="Hap Cilësimet" onPress={onHapCilesimet} />
              )}
              <Butoni teksti={kamera ? "Vazhdo vetëm me zë" : "Vazhdo me shkrim"} lloji="dytesor" onPress={onVazhdoMeShkrim} />
            </>
          ) : (
            <>
              <Butoni teksti="Vazhdo" onPress={onVazhdo} />
              <Butoni teksti="Jo tani" lloji="dytesor" onPress={onJo} />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  faqja: { flex: 1, paddingHorizontal: 24, paddingTop: 36, justifyContent: "space-between" },
  permbajtja: { gap: 14 },
  rrethi: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  majtas: { textAlign: "left" },
  flex: { flex: 1 },
  hapat: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 12 },
  hapi: { flexDirection: "row", alignItems: "center", gap: 12 },
  numri: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  butonat: { gap: 10 },
});
