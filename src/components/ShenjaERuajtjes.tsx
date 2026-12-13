// Shenja e ruajtjes (bookmark): e ruajtur = e mbushur, e paruajtur = vetëm kontur (ikonatERuajtjes.ts).
// Vizatohet me SVG në çdo platformë, që e ruajtura të jetë e njëjta formë, plot portokalli, në iPhone dhe Android.
// (Në Android expo-symbols vizaton Material Symbols, që vijnë vetëm si kontur, prandaj "e ruajtura" dilte bosh.)
import Svg, { Path } from "react-native-svg";

// Material Icons "bookmark" dhe "bookmark_border" (Apache 2.0), viewBox 24.
const E_MBUSHUR = "M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z";
const KONTURI = "M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2zm0 15l-5-2.18L7 18V5h10v13z";

export default function ShenjaERuajtjes({
  ruajtur,
  madhesia = 20,
  ngjyra,
}: {
  ruajtur: boolean;
  madhesia?: number;
  ngjyra: string;
}) {
  return (
    <Svg width={madhesia} height={madhesia} viewBox="0 0 24 24" accessible={false}>
      <Path d={ruajtur ? E_MBUSHUR : KONTURI} fill={ngjyra} />
    </Svg>
  );
}
