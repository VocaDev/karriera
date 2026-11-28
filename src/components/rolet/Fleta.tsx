// Fleta e sistemit (AGENTS.md "Native feel" #2) për veprimet e punëdhënësit, qendrës dhe ftesave: në iPhone pageSheet
// i vërtetë (rrëshqet poshtë për ta mbyllur), në Android faqe e plotë me butonin mbrapa të sistemit. Mbyllet me X të rrumbullakët.
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Prekshme from "@/components/Prekshme";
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
  const kufijte = useSafeAreaInsets();
  return (
    <Modal
      visible={hapur}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : undefined}
      onRequestClose={onMbyll}
    >
      <KeyboardAvoidingView
        style={[styles.flex, { backgroundColor: t.sfondi }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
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
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.permbajtja}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {children}
        </ScrollView>
        {poshte ? <View style={[styles.poshte, { paddingBottom: Math.max(kufijte.bottom, 16) }]}>{poshte}</View> : null}
      </KeyboardAvoidingView>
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
