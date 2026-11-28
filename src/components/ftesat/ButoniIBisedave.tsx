// Butoni i bisedave lart djathtas te Kreu dhe Punët (Genti, 28.11): flluska e bisedës me numrin e ftesave/mesazheve të
// reja; hap /ftesat. Vetëm kërkuesi me llogari (mysafiri s'ka ftesa). Njoftimet push vijnë më vonë.
import { useRouter, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { Ikona, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

import { useFtesatETeReja } from "./useFtesatETeReja";

export const IKONA_BISEDA = { ios: "bubble.left.and.bubble.right", android: "forum" } as const;

export default function ButoniIBisedave() {
  const t = useTema();
  const router = useRouter();
  const n = useFtesatETeReja();
  const { mysafir, profili } = useSesioni();
  if (mysafir || profili?.lloji !== "kerkues") return null;
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={n > 0 ? `Ftesat dhe bisedat, ${n} të reja` : "Ftesat dhe bisedat"}
      hitSlop={8}
      shkalla={0.9}
      onPress={() => {
        prekja.zgjedhje();
        router.push("/ftesat" as Href);
      }}
      style={styles.butoni}
    >
      <Ikona emri={IKONA_BISEDA} madhesia={22} ngjyra={t.teksti} />
      {n > 0 && (
        <View style={[styles.shenja, { backgroundColor: t.keq }]}>
          <T pesha="trashe" madhesia={11} ngjyra="#FFFFFF" maxFontSizeMultiplier={1.2}>
            {n > 9 ? "9+" : n}
          </T>
        </View>
      )}
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  butoni: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  shenja: {
    position: "absolute",
    top: 4,
    right: 2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
});
