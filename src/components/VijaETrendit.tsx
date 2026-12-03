// Vija e vogël e kontrolleve të një pune (Shkëndija, Genti 03.12; bordi 08): një pikë për çdo kontroll të "A jam gati?",
// portokallia vetëm për progres, datat e para, të mesit dhe të fundit nën vijë. Del vetëm me të paktën dy kontrolle (me një
// s'ka trend). Hyn me një zbehje të shkurtër; me Reduce Motion del e gatshme. Numrin e shkruan karta pranë saj.
import { StyleSheet } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import Svg, { Circle, Polygon, Polyline } from "react-native-svg";

import { dataEShkurter } from "@/components/GatiPjeset";
import { T } from "@/components/ui";
import { KOHA } from "@/lib/levizja";
import { useTema } from "@/lib/tema";
import { etiketatEDatave, piketEGrafikut, renditKohore, type PikaETrendit } from "@/lib/trendi-logjika";

export const GJERESIA_E_VIJES = 168;
const LARTESIA_E_VIJES = 54;
const HAPESIRA = 8;
/** Lartësia e plotë (vija + datat): thirrësi e rezervon kur historia ende po vjen, që karta të mos kërcejë. */
export const LARTESIA_E_TRENDIT = LARTESIA_E_VIJES + 18;
const GJERESIA_E_DATES = 36;

export default function VijaETrendit({ pikat }: { pikat: readonly PikaETrendit[] }) {
  const t = useTema();
  const qetesi = useReducedMotion();
  const r = renditKohore(pikat);
  if (r.length < 2) return null;
  const ekran = piketEGrafikut(r, GJERESIA_E_VIJES, LARTESIA_E_VIJES, HAPESIRA);
  const fundi = ekran[ekran.length - 1];
  const para = ekran[0];
  if (!fundi || !para) return null;
  const bazaY = LARTESIA_E_VIJES - HAPESIRA;
  return (
    <Animated.View
      entering={qetesi ? undefined : FadeIn.duration(KOHA.mesme)}
      style={styles.mbajtesi}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Gatishmëria sipas kontrolleve: ${r.map((p) => `${p.perqindja} për qind më ${dataEShkurter(p.krijuar_me)}`).join(", ")}`}
    >
      <Svg width={GJERESIA_E_VIJES} height={LARTESIA_E_VIJES}>
        <Polygon
          points={`${para.x},${para.y} ${ekran.map((p) => `${p.x},${p.y}`).join(" ")} ${fundi.x},${bazaY} ${para.x},${bazaY}`}
          fill={t.theksi}
          fillOpacity={0.1}
        />
        <Polyline
          points={ekran.map((p) => `${p.x},${p.y}`).join(" ")}
          stroke={t.theksi}
          strokeWidth={2.5}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {ekran.map((p, i) => (
          <Circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={i === ekran.length - 1 ? 6 : 3.5}
            fill={i === ekran.length - 1 ? t.theksi : t.karta}
            stroke={t.theksi}
            strokeWidth={2}
          />
        ))}
      </Svg>
      {etiketatEDatave(r).map(({ index, etiketa }) => {
        const x = ekran[index]?.x ?? 0;
        return (
          <T
            key={index}
            pesha="gjysme"
            madhesia={10.5}
            zbehur
            maxFontSizeMultiplier={1.2}
            style={[styles.data, { left: Math.max(0, Math.min(GJERESIA_E_VIJES - GJERESIA_E_DATES, x - GJERESIA_E_DATES / 2)) }]}
          >
            {etiketa}
          </T>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  mbajtesi: { width: GJERESIA_E_VIJES, height: LARTESIA_E_TRENDIT },
  data: { position: "absolute", top: LARTESIA_E_VIJES + 2, width: GJERESIA_E_DATES, textAlign: "center" },
});
