// Fotoja e rrumbullakët e profilit, me inicialet kur s'ka foto. Gati për t'u vendosur te Profili (ProfiliIm.tsx) pasi
// të bashkohet degë e Codex-it: <FotoEProfilit uid={uid} emri={emri} madhesia={64} />. Vetëm pronari e sheh (RLS).
import { useRef, useState } from "react";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { T } from "@/components/ui";
import { useFotoEProfilit } from "@/lib/foto";
import { inicialet } from "@/lib/foto-logjika";
import { useTema } from "@/lib/tema";

export default function FotoEProfilit({ uid, emri, madhesia = 64 }: { uid: string | null; emri?: string | null; madhesia?: number }) {
  const t = useTema();
  const { url, rilexo } = useFotoEProfilit(uid);
  const [deshtoi, setDeshtoi] = useState<string | null>(null);
  const riprovuarMe = useRef(0);
  const duket = url !== null && url !== deshtoi;
  const rrethi = { width: madhesia, height: madhesia, borderRadius: madhesia / 2 };
  return (
    <View
      style={[styles.rrethi, rrethi, { backgroundColor: t.karta2, borderColor: t.vija }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={duket ? "Fotoja jote e profilit" : `Pa foto. Inicialet ${inicialet(emri)}`}
    >
      {duket ? (
        <Image
          source={{ uri: url }}
          style={rrethi}
          contentFit="cover"
          transition={160}
          onError={() => {
            setDeshtoi(url);
            if (Date.now() - riprovuarMe.current < 30_000) return;
            riprovuarMe.current = Date.now();
            rilexo();
          }}
        />
      ) : (
        <T pesha="trashe" madhesia={Math.round(madhesia * 0.36)} maxFontSizeMultiplier={1.2}>
          {inicialet(emri)}
        </T>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rrethi: { alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
});
