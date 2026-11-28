import { useState } from "react";
import { StyleSheet, View, type PressableProps } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { burimiIPunes, etiketaEAfatit } from "@/components/afati";
import Prekshme from "@/components/Prekshme";
import { RrugaEVogel } from "@/components/RrugaEGatishmerise";
import { IKONA_E_RUAJTUR, IKONA_RUAJ } from "@/components/ikonatERuajtjes";
import { Chip, Ikona, T } from "@/components/ui";
import { LEHTESIMI, useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import type { Puna } from "@/lib/punet";
import { useTema } from "@/lib/tema";

// Karta e punës në stilin D (bordi, ekrani 09): shirit "E RE", roli, titulli, kompania, burimi i vërtetë + afati,
// dhe rruga me emra ("Tani: Intervista · 2 hapa deri te gati"). Pa CV, puna është te hapi CV; me CV, te Përputhja;
// me rezultat "A jam gati?", te Intervista. Një punë që s'pranon më aplikime del "Mbyllur", pa rrugë.
// ⭐ ruhet në Supabase (punet_e_ruajtura): lista mban gjendjen dhe e jep këtu me `ruajtur`.
type Props = {
  puna: Puna;
  ruajtur?: boolean;
  /** Përqindja e fundit e "A jam gati?" për këtë punë, nëse ka; pa të, rruga ndjek vetëm CV-në. */
  gatishmeria?: number | null;
  kaCv?: boolean;
  kurNdryshonRuajtja?: (ruaje: boolean) => void; // pa këtë, ylli s'shfaqet (p.sh. te punëdhënësi)
  /** Mysafiri: ⭐ kërkon llogari. Ylli dridhet; thirrësi jep prekjen e kyçjes dhe fletën. */
  ylliIKycur?: boolean;
  /** Pse të sugjerohet (përputhja me "Na trego për veten"): fusha, vendi, lloji. Bosh = s'shfaqet. */
  arsyet?: string[];
} & Omit<PressableProps, "style">;

const TRE_DITE_MS = 3 * 24 * 60 * 60 * 1000;

export default function KartaPunes({
  puna,
  ruajtur = false,
  gatishmeria = null,
  kaCv = false,
  kurNdryshonRuajtja,
  ylliIKycur = false,
  arsyet,
  ...pressableProps
}: Props) {
  const t = useTema();
  const qetesi = useReducedMotion();
  const [tani] = useState(() => Date.now()); // koha merret një herë, jo në çdo render
  const ylli = useSharedValue(1);
  const stiliIYllit = useAnimatedStyle(() => ({ transform: [{ scale: ylli.get() }] }));
  const dridhja = useDridhja();
  const afati = etiketaEAfatit(puna, new Date(tani));
  const mbyllur = afati?.kaloi === true;
  const eRe = !mbyllur && tani - new Date(puna.krijuar_me).getTime() < TRE_DITE_MS;
  const roli = puna.roli === "Asistent/PR" ? "ZYRË" : puna.roli === "Tjetër" ? "TJETËR" : "SWE";
  const hapi = gatishmeria !== null ? 2 : kaCv ? 1 : 0;

  function ndryshoRuajtjen() {
    if (ylliIKycur) {
      dridhja.dridhu(); // veçori e kyçur (AGENTS.md, "Motion and feedback"): dridhja e yllit, pastaj fleta
      kurNdryshonRuajtja?.(true);
      return;
    }
    prekja.zgjedhje();
    kurNdryshonRuajtja?.(!ruajtur);
    // ylli "kërcen" një herë: momenti i vogël i kënaqësisë, i vetmi vend ku lejohet pak tepri
    if (!qetesi) {
      ylli.set(
        withSequence(
          withTiming(1.3, { duration: 110, easing: LEHTESIMI.hyrje }),
          withTiming(1, { duration: 160, easing: LEHTESIMI.levizje }),
        ),
      );
    }
  }

  return (
    <Prekshme {...pressableProps} style={[styles.karta, { backgroundColor: t.karta, shadowColor: t.hija }]}>
      {eRe && (
        <View style={[styles.shiriti, { backgroundColor: t.theksi }]}>
          <T pesha="shumeTrashe" madhesia={9} ngjyra="#fff" maxFontSizeMultiplier={1.2} style={styles.shiritiTekst}>
            E RE
          </T>
        </View>
      )}

      <View style={styles.koka}>
        <Chip teksti={roli} />
        {mbyllur && <Chip teksti="MBYLLUR" />}
      </View>

      <T pesha="trashe" madhesia={16.5} zbehur={mbyllur} style={styles.titulli}>
        {puna.titulli}
      </T>
      <T zbehur madhesia={14}>
        {puna.kompania}, {puna.qyteti}
      </T>

      <View style={styles.fundi}>
        <View style={styles.flex}>
          <T zbehur madhesia={12.5} style={styles.burimi} accessibilityLabel={`${burimiIPunes(puna)}${afati ? `. ${afati.pershkrimi}` : ""}`}>
            {burimiIPunes(puna)}
            {afati && (
              <T pesha="gjysme" madhesia={12.5} ngjyra={afati.kaloi ? t.keq : t.teksti}>
                {"  ·  "}
                {afati.teksti}
              </T>
            )}
          </T>
        </View>
        {kurNdryshonRuajtja && (
          <Prekshme
            hitSlop={8}
            shkalla={0.85}
            style={styles.ylli}
            accessibilityRole="button"
            accessibilityState={{ selected: ruajtur }}
            accessibilityLabel={ruajtur ? "E ruajtur" : "Ruaje"}
            accessibilityHint={ylliIKycur ? "Kërkon llogari" : ruajtur ? "Prek për ta hequr nga të ruajturat" : undefined}

            onPress={(event) => {
              event.stopPropagation();
              ndryshoRuajtjen();
            }}
          >
            <Animated.View style={[stiliIYllit, dridhja.stili]}>
              <Ikona emri={ruajtur ? IKONA_E_RUAJTUR : IKONA_RUAJ} madhesia={21} ngjyra={ruajtur ? t.teksti : t.zbehur} />
            </Animated.View>
          </Prekshme>
        )}
      </View>

      {!mbyllur && arsyet && arsyet.length > 0 && (
        <T zbehur madhesia={12.5} style={styles.pse} accessibilityLabel={`Pse të sugjerohet: ${arsyet.join(", ")}`}>
          <T pesha="gjysme" madhesia={12.5}>
            Pse të sugjerohet:{" "}
          </T>
          {arsyet.join(" · ")}
        </T>
      )}

      {mbyllur ? (
        <T zbehur madhesia={12.5} style={styles.mbyllur}>
          S&apos;pranon më aplikime. Mund ta përdorësh për praktikë.
        </T>
      ) : (
        <View style={styles.rruga}>
          <View style={styles.flex}>
            <RrugaEVogel tani={hapi} />
          </View>
          {gatishmeria !== null && (
            <View style={styles.perqindja} accessible accessibilityLabel={`${gatishmeria} për qind gati`}>
              <T pesha="shumeTrashe" madhesia={18} ngjyra={t.theksi} maxFontSizeMultiplier={1.2}>
                {gatishmeria}%
              </T>
              <T zbehur madhesia={11} maxFontSizeMultiplier={1.2}>
                gati
              </T>
            </View>
          )}
        </View>
      )}
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  karta: {
    borderRadius: 22,
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 18,
    overflow: "hidden",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  shiriti: {
    position: "absolute",
    top: 12,
    right: -30,
    width: 110,
    paddingVertical: 3,
    transform: [{ rotate: "35deg" }],
    alignItems: "center",
  },
  shiritiTekst: { letterSpacing: 0.8 },
  flex: { flex: 1 },
  koka: { flexDirection: "row", gap: 6, alignItems: "center", paddingRight: 48 },
  titulli: { marginTop: 8, lineHeight: 21 },
  fundi: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  burimi: { marginTop: 2 },
  // ⭐ në skajin e djathtë të kartës, në rreshtin e burimit: 44 pt prekje, i lidhur me kartën, jo pezull.
  ylli: { width: 44, height: 44, marginRight: -10, alignItems: "center", justifyContent: "center" },
  rruga: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  perqindja: { alignItems: "flex-end", paddingBottom: 1 },
  mbyllur: { marginTop: 8 },
  pse: { marginTop: 4 },
});
