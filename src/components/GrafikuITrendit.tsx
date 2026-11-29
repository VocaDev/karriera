// Grafiku i vogël i trendit (UX #13): një seri, vija portokalli (progres), një pikë për çdo kontroll ose intervistë,
// vlera e fundit e shkruar, pa rrjetë dhe pa mbushje. Pa animacion (numri i madh sipër e mban momentin).
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";

import { T } from "@/components/ui";
import { piketEGrafikut, titulliITrendit, type PikaETrendit } from "@/lib/trendi";
import { useTema } from "@/lib/tema";

const LARTESIA = 72;

export default function GrafikuITrendit({ pikat }: { pikat: readonly PikaETrendit[] }) {
  const t = useTema();
  const [gjeresia, setGjeresia] = useState(0);
  const titulli = titulliITrendit(pikat);
  if (!titulli) return null; // një pikë e vetme s'është trend
  // Hapësirë djathtas për etiketën e vlerës së fundit.
  const ekran = piketEGrafikut(pikat, Math.max(0, gjeresia - 40), LARTESIA);
  const fundi = ekran[ekran.length - 1];
  return (
    <View style={styles.mbajtesi} accessible accessibilityRole="image" accessibilityLabel={`Trendi: ${titulli}, ${pikat.length} kontrolle`}>
      <T pesha="trashe" madhesia={14.5}>
        {titulli}
      </T>
      <View style={{ height: LARTESIA }} onLayout={(e) => setGjeresia(e.nativeEvent.layout.width)}>
        {gjeresia > 0 && fundi && (
          <>
            <Svg width={gjeresia} height={LARTESIA}>
              <Polyline
                points={ekran.map((p) => `${p.x},${p.y}`).join(" ")}
                stroke={t.theksi}
                strokeWidth={2.5}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {ekran.map((p, i) => (
                <Circle key={i} cx={p.x} cy={p.y} r={i === ekran.length - 1 ? 4.5 : 3} fill={i === ekran.length - 1 ? t.theksi : t.karta} stroke={t.theksi} strokeWidth={2} />
              ))}
            </Svg>
            <T pesha="trashe" madhesia={13} style={[styles.etiketa, { left: fundi.x + 8, top: Math.max(0, fundi.y - 9) }]}>
              {fundi.perqindja} %
            </T>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mbajtesi: { gap: 6 },
  etiketa: { position: "absolute" },
});
