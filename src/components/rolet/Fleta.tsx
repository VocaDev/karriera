// Fleta e sistemit (AGENTS.md "Native feel" #2) për veprimet e punëdhënësit, qendrës dhe ftesave: në iPhone pageSheet
// i vërtetë (rrëshqet poshtë për ta mbyllur), në Android faqe e plotë me butonin mbrapa të sistemit. Mbyllet me X të rrumbullakët.
import type { ReactNode } from "react";
import { Modal, Platform, StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { MbiTastiere, ScrollMeFusha, useKufijte } from "@/components/Tastiera";
import { IKONAT, Ikona, T } from "@/components/ui";
import { useTema } from "@/lib/tema";

export default function Fleta({
  hapur,
  titulli,
  nentitulli,
  onMbyll,
  children,
  poshte,
}: {
  hapur: boolean;
  titulli: string;
  nentitulli?: string;
  onMbyll: () => void;
  children: ReactNode;
  /** Butoni kryesor, i ngjitur poshtë (mbi tastierë). */
  poshte?: ReactNode;
}) {
  const t = useTema();
  const kufijte = useKufijte();
  return (
    <Modal
      visible={hapur}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : undefined}
      onRequestClose={onMbyll}
    >
      {/* Tastiera (bordi 54f): edhe në Android (edge-to-edge) fleta ngushtohet; butoni poshtë mbetet mbi tastierë. */}
      <MbiTastiere style={{ backgroundColor: t.sfondi }}>
        <View style={[styles.koka, { paddingTop: Platform.OS === "ios" ? 18 : kufijte.top + 12 }]}>
          <View style={styles.flex}>
            <T pesha="trashe" madhesia={22} accessibilityRole="header">
              {titulli}
            </T>
            {nentitulli ? (
              <T zbehur madhesia={14}>
                {nentitulli}
              </T>
            ) : null}
          </View>
          <Prekshme
            onPress={onMbyll}
            accessibilityRole="button"
            accessibilityLabel="Mbyll"
            hitSlop={8}
            shkalla={0.9}
            style={[styles.x, { backgroundColor: t.karta2 }]}
          >
            <Ikona emri={{ ios: "xmark", android: "close" }} madhesia={14} ngjyra={t.zbehur} />
          </Prekshme>
        </View>
        <ScrollMeFusha style={styles.flex} contentContainerStyle={styles.permbajtja}>
          {children}
        </ScrollMeFusha>
        {poshte ? <View style={[styles.poshte, { paddingBottom: Math.max(kufijte.bottom, 16) }]}>{poshte}</View> : null}
      </MbiTastiere>
    </Modal>
  );
}

/** Rresht zgjedhjeje në një fletë (radio): prekja e zgjedh; shenja ✓ s'varet vetëm nga ngjyra. */
export function RreshtZgjedhjeje({
  teksti,
  pershkrimi,
  zgjedhur,
  onPress,
}: {
  teksti: string;
  pershkrimi?: string;
  zgjedhur: boolean;
  onPress: () => void;
}) {
  const t = useTema();
  return (
    <Prekshme
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: zgjedhur }}
      accessibilityLabel={pershkrimi ? `${teksti}. ${pershkrimi}` : teksti}
      style={[styles.rreshti, { backgroundColor: t.karta, borderColor: zgjedhur ? t.teksti : "transparent" }]}
    >
      <View style={styles.flex}>
        <T pesha="gjysme" madhesia={15}>
          {teksti}
        </T>
        {pershkrimi ? (
          <T zbehur madhesia={13}>
            {pershkrimi}
          </T>
        ) : null}
      </View>
      {zgjedhur && <Ikona emri={IKONAT.check} madhesia={16} />}
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  koka: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingHorizontal: 20, paddingBottom: 8 },
  x: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", marginTop: 2 },
  permbajtja: { padding: 20, paddingTop: 8, gap: 10, paddingBottom: 32 },
  poshte: { paddingHorizontal: 20, paddingTop: 4 },
  rreshti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 52,
  },
});
