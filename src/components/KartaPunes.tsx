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
import Monograma from "@/components/Monograma";
import Prekshme from "@/components/Prekshme";
import { RrugaEVogel } from "@/components/RrugaEGatishmerise";
import { IKONA_E_RUAJTUR, IKONA_RUAJ } from "@/components/ikonatERuajtjes";
import { Chip, IKONAT, Ikona, T } from "@/components/ui";
import { LEHTESIMI, useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "@/lib/kategorite";
import type { Puna } from "@/lib/punet";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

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
  // Fusha me fjalë të thjeshta (UX #15: jo "SWE"), si chip-at e filtrit.
  const fusha = EMRAT_E_KATEGORIVE[kategoriaEPunes(puna.titulli, puna.private ? null : puna.roli)];
  const hapi = gatishmeria !== null ? 2 : kaCv ? 1 : 0;

  function ndryshoRuajtjen() {
    if (ylliIKycur) {
      dridhja.dridhu(); // veçori e kyçur (AGENTS.md, "Motion and feedback"): dridhja e yllit, pastaj fleta
      kurNdryshonRuajtja?.(true);
      return;
    }
    // Ruajtja = sukses (puna u ruajt); heqja = vetëm zgjedhje.
    if (ruajtur) prekja.zgjedhje();
    else prekja.sukses();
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
      {/* Karta kompakte (UX #6): fusha + "E re" · titulli · kompania · burimi, afati dhe ruajtja. Pa shirit të rrotulluar 9 pt. */}
      <View style={styles.koka}>
        <Chip teksti={fusha} />
        {eRe && (
          <View style={[styles.eRe, { backgroundColor: t.theksiButë }]}>
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={t.theksiTekst}>
              E re
            </T>
          </View>
        )}
        {mbyllur && <Chip teksti="Mbyllur" />}
      </View>

      {/* Monogrami i kompanisë (UX #8): spirancë vizuale neutrale, pa logo dhe pa ngjyrë për kompani. */}
      <View style={styles.kompania}>
        <Monograma kompania={puna.kompania} />
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} zbehur={mbyllur} style={styles.titulli}>
            {puna.titulli}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.body}>
            {puna.kompania}, {puna.qyteti}
          </T>
        </View>
      </View>

      <View style={styles.fundi}>
        <View style={styles.flex}>
          <View
            style={styles.burimiDheAfati}
            accessible
            accessibilityLabel={`${burimiIPunes(puna)}${afati ? `. ${afati.pershkrimi}` : ""}`}
          >
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.burimi}>
              {burimiIPunes(puna)}
              {afati ? "  ·" : ""}
            </T>
            {afati && (
              <View style={styles.afati}>
                {/* Gjendja me ikonë dhe fjalë, jo vetëm me ngjyrë: kaloi = keq, ≤ 3 ditë = kujdes. */}
                {(afati.kaloi || afati.afer) && (
                  <Ikona emri={afati.kaloi ? IKONAT.mbyll : IKONAT.alarm} madhesia={12} ngjyra={afati.kaloi ? t.keq : t.kujdes} />
                )}
                <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={afati.kaloi ? t.keq : afati.afer ? t.kujdes : t.teksti}>
                  {afati.teksti}
                </T>
              </View>
            )}
          </View>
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
              <Ikona emri={ruajtur ? IKONA_E_RUAJTUR : IKONA_RUAJ} madhesia={22} ngjyra={ruajtur ? t.theksi : t.zbehur} />
            </Animated.View>
          </Prekshme>
        )}
      </View>

      {!mbyllur && arsyet && arsyet.length > 0 && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.pse} accessibilityLabel={`Pse të sugjerohet: ${arsyet.join(", ")}`}>
          <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption}>
            Pse të sugjerohet:{" "}
          </T>
          {arsyet.join(" · ")}
        </T>
      )}

      {mbyllur ? (
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.mbyllur}>
          S&apos;pranon më aplikime. Mund ta përdorësh për praktikë.
        </T>
      ) : gatishmeria === null ? null : (
        // Rruga dhe % vetëm kur ka një rezultat "A jam gati?" për këtë punë: s'përsëritet e njëjta rrugë te 30 karta.
        <View style={styles.rruga}>
          <View style={styles.flex}>
            <RrugaEVogel tani={hapi} />
          </View>
          {(
            <View style={styles.perqindja} accessible accessibilityLabel={`${gatishmeria} për qind gati`}>
              <T pesha="shumeTrashe" madhesia={SHKALLA_TEKSTIT.headline} ngjyra={t.theksi} maxFontSizeMultiplier={1.2}>
                {gatishmeria}%
              </T>
              <T zbehur madhesia={SHKALLA_TEKSTIT.caption} maxFontSizeMultiplier={1.2}>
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
  kompania: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  burimiDheAfati: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 2 },
  afati: { flexDirection: "row", alignItems: "center", gap: 4 },
  karta: {
    borderRadius: 22,
    paddingTop: 14,
    paddingBottom: 10,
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
  koka: { flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap" },
  eRe: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3 },
  titulli: { lineHeight: 21 },
  fundi: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  burimi: { marginTop: 2 },
  // ⭐ në skajin e djathtë të kartës, në rreshtin e burimit: 44 pt prekje, i lidhur me kartën, jo pezull.
  ylli: { width: 44, height: 44, marginRight: -10, alignItems: "center", justifyContent: "center" },
  rruga: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  perqindja: { alignItems: "flex-end", paddingBottom: 1 },
  mbyllur: { marginTop: 8 },
  pse: { marginTop: 4 },
});
