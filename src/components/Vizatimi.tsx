// Vizatimet e gjendjeve bosh (UX #9, 29.11): vija të holla nga gjeometria e Unazës (unaza, pikat e rrugës, ✓), në gri
// `vija` dhe vetëm një pikë portokalli. Pa bibliotekë ilustrimesh, pa art stok. 96 pt.
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

import { useTema } from "@/lib/tema";

export type LlojiIVizatimit = "ruajtura" | "intervista" | "ftesat" | "meso" | "kerkimi" | "offline";

export default function Vizatimi({ lloji, madhesia = 96 }: { lloji: LlojiIVizatimit; madhesia?: number }) {
  const t = useTema();
  const v = { stroke: t.zbehur, strokeWidth: 2.5, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const pika = <Circle cx={74} cy={22} r={5} fill={t.theksi} />;
  return (
    <Svg width={madhesia} height={madhesia} viewBox="0 0 96 96" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Unaza: e njëjta formë si ikona e app-it, gjithmonë në sfond. */}
      <Circle cx={48} cy={48} r={38} stroke={t.vija} strokeWidth={6} fill="none" />
      {lloji === "ruajtura" && (
        <>
          {/* bookmark mbi rrugë */}
          <Path d="M36 28 h24 v36 l-12 -9 l-12 9 z" {...v} />
          <Line x1={22} y1={74} x2={74} y2={74} {...v} strokeDasharray="2 7" />
        </>
      )}
      {lloji === "intervista" && (
        <>
          {/* mikrofoni */}
          <Rect x={40} y={26} width={16} height={26} rx={8} {...v} />
          <Path d="M33 46 a15 15 0 0 0 30 0 M48 61 v8 M40 69 h16" {...v} />
        </>
      )}
      {lloji === "ftesat" && (
        <>
          {/* zarfi */}
          <Rect x={28} y={34} width={40} height={28} rx={4} {...v} />
          <Path d="M28 37 l20 14 l20 -14" {...v} />
        </>
      )}
      {lloji === "meso" && (
        <>
          {/* libri i hapur mbi rrugë */}
          <Path d="M48 36 c-6 -5 -14 -6 -20 -4 v28 c6 -2 14 -1 20 4 c6 -5 14 -6 20 -4 v-28 c-6 -2 -14 -1 -20 4 z M48 36 v28" {...v} />
        </>
      )}
      {lloji === "kerkimi" && (
        <>
          {/* xhami zmadhues */}
          <Circle cx={44} cy={44} r={13} {...v} />
          <Line x1={54} y1={54} x2={64} y2={64} {...v} />
        </>
      )}
      {lloji === "offline" && (
        <>
          {/* unaza me një boshllëk: pa lidhje */}
          <Path d="M48 30 a18 18 0 1 1 -16 10" {...v} />
          <Path d="M42 48 l5 5 l9 -11" {...v} />
        </>
      )}
      {pika}
    </Svg>
  );
}
