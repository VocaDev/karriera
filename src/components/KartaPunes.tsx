
import { useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  Share,
  StyleSheet,
  View,
  type PressableProps,
} from "react-native";
import * as WebBrowser from "expo-web-browser";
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
import { Chip, IKONAT, Ikona, NumriIGatishmerise, Shiriti, T } from "@/components/ui";
import { useNjoftim } from "@/components/Njoftimet";
import { LEHTESIMI, useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { ruajPunen } from "@/lib/ruajtura";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "@/lib/kategorite";
import { paEmoji } from "@/lib/emoji";
import { llojetEPunes } from "@/lib/filtri-punet";
import type { Puna } from "@/lib/punet";
import { RREZJA, SHKALLA_TEKSTIT, hijaEKartes, useTema } from "@/lib/tema";

// Karta e punës në stilin D (bordi, ekrani 09): shirit "E RE", roli, titulli, kompania, burimi i vërtetë + afati,
// dhe rruga me emra ("Tani: Intervista · 2 hapa deri te gati"). Pa CV, puna është te hapi CV; me CV, te Përputhja;
// me rezultat "A jam gati?", te Intervista. Një punë që s'pranon më aplikime del "Mbyllur", pa rrugë.
// ⭐ ruhet në Supabase (punet_e_ruajtura): lista mban gjendjen dhe e jep këtu me `ruajtur`.
type Props = {
  puna: Puna;
  ruajtur?: boolean;
  gatishmeria?: number | null;
  kaCv?: boolean;
  kurNdryshonRuajtja?: (ruaje: boolean) => void; // pa këtë, ylli s'shfaqet (p.sh. te punëdhënësi)
  /** Mysafiri: ⭐ kërkon llogari. Ylli dridhet; thirrësi jep prekjen e kyçjes dhe fletën. */
  ylliIKycur?: boolean;
  /** Pse të sugjerohet (përputhja me "Na trego për veten"): fusha, vendi, lloji. Bosh = s'shfaqet. */
  arsyet?: string[];
  /** Puna është në proces (e ruajtur ose me rezultat): shiriti diagonal "NË PROCES" si në bord. */
  neProces?: boolean;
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
  neProces = false,
  onLongPress,
  ...pressableProps
}: Props) {
  const t = useTema();
  const qetesi = useReducedMotion();
  const njofto = useNjoftim();
  const [tani] = useState(() => Date.now());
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

    if (!qetesi) {
      ylli.set(
        withSequence(
          withTiming(1.3, {
            duration: 110,
            easing: LEHTESIMI.hyrje,
          }),
          withTiming(1, {
            duration: 160,
            easing: LEHTESIMI.levizje,
          }),
        ),
      );
    }
  }

  async function ruajePunen() {
    if (!kurNdryshonRuajtja) return;

    if (ylliIKycur) {
      kurNdryshonRuajtja(true);
      return;
    }

    if (ruajtur) {
      njofto("Puna është tashmë e ruajtur.", "info");
      return;
    }

    try {
      // Ruajtja kryhet fillimisht, që suksesi të konfirmohet.
      await ruajPunen(puna.id);

      // Përditëson edhe gjendjen e listës prind.
      // Kërkesa e përsëritur trajtohet nga ruajPunen (23505).
      kurNdryshonRuajtja(true);

      prekja.sukses();
      njofto("Puna u ruajt", "sukses");
    } catch (e) {
      prekja.gabim();
      njofto(
        e instanceof Error ? e.message : "S'u ruajt puna. Provo përsëri.",
        "gabim",
      );
    }
  }

  async function ndajePunen() {
    const pershkrimi = `${puna.titulli} · ${puna.kompania}, ${puna.qyteti}`;

    try {
      const rezultati = await Share.share(
        puna.linku
          ? {
              title: puna.titulli,
              message: `${pershkrimi}\n${puna.linku}`,
              url: puna.linku,
            }
          : {
              title: puna.titulli,
              message: pershkrimi,
            },
      );

      if (rezultati.action === Share.sharedAction) {
        prekja.sukses();
      }
    } catch {
      prekja.gabim();
      njofto("S'u nda puna. Provo përsëri.", "gabim");
    }
  }

  async function hapeNeShfletues() {
    if (!puna.linku) return;

    try {
      await WebBrowser.openBrowserAsync(puna.linku);
    } catch {
      prekja.gabim();
      njofto("S'u hap shpallja. Provo përsëri.", "gabim");
    }
  }

  function hapMenune() {
    const opsionet = [
      ...(kurNdryshonRuajtja ? [ruajtur ? "E ruajtur" : "Ruaje"] : []),
      "Ndaje",
      ...(puna.linku ? ["Hape në shfletues"] : []),
      "Anulo",
    ];

    const indeksiAnulo = opsionet.length - 1;

    function zgjidh(indeksi: number) {
      let pozita = 0;

      if (kurNdryshonRuajtja) {
        if (indeksi === pozita) {
          if (!ruajtur) void ruajePunen();
          return;
        }
        pozita++;
      }

      if (indeksi === pozita) {
        void ndajePunen();
        return;
      }

      pozita++;

      if (puna.linku && indeksi === pozita) {
        void hapeNeShfletues();
      }
    }

    if (process.env.EXPO_OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: opsionet,
          cancelButtonIndex: indeksiAnulo,
          title: puna.titulli,
          message: `${puna.kompania} · ${puna.qyteti}`,
        },
        zgjidh,
      );
      return;
    }

    Alert.alert(
      puna.titulli,
      `${puna.kompania} · ${puna.qyteti}`,
      [
        ...(kurNdryshonRuajtja
          ? [
              {
                text: ruajtur ? "E ruajtur" : "Ruaje",
                onPress: () => {
                  if (!ruajtur) void ruajePunen();
                },
              },
            ]
          : []),
        {
          text: "Ndaje",
          onPress: () => void ndajePunen(),
        },
        ...(puna.linku
          ? [
              {
                text: "Hape në shfletues",
                onPress: () => void hapeNeShfletues(),
              },
            ]
          : []),
        {
          text: "Anulo",
          style: "cancel",
        },
      ],
    );
  }

  // "E re" është tag i vogël pranë fushës (Flutura/Genti, 30.11); shiriti diagonal mbetet vetëm për "NË PROCES".
  const lloji = mbyllur ? null : neProces ? "proces" : null;
  const filloi = neProces || ruajtur || gatishmeria !== null;
  const remote = llojetEPunes(puna).includes("remote");
  return (
    <Prekshme
      {...pressableProps}
      onLongPress={(event) => {
        onLongPress?.(event);
        hapMenune();
      }}
      delayLongPress={350}
      style={[styles.karta, { backgroundColor: t.karta, boxShadow: hijaEKartes(t) }]}
    >
      {/* Karta e bordit (09): shiriti diagonal, tag-u i fushës, titulli, kompania, burimi + afati, rruga dhe %. */}
      {lloji && <Shiriti lloji={lloji} />}
      <View style={styles.koka}>
        <Chip teksti={fusha} />
        {remote && (
          <View style={[styles.remote, { backgroundColor: t.karta2 }]} accessible accessibilityLabel="Nga distanca">
            <Ikona emri={IKONA_REMOTE} madhesia={11} ngjyra={t.teksti} />
            <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.tag}>
              Remote
            </T>
          </View>
        )}
        {eRe && !neProces && <Chip teksti="E re" theks />}
        {mbyllur && <Chip teksti="Mbyllur" />}
      </View>

      <T
        pesha="trashe"
        madhesia={SHKALLA_TEKSTIT.kartes}
        zbehur={mbyllur}
        style={[styles.titulli, lloji !== null && styles.hapesiraPerShiritin]}
      >
        {paEmoji(puna.titulli)}
      </T>
      <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} numberOfLines={2}>
        {puna.kompania}, {puna.qyteti}
      </T>

      <View style={styles.fundi}>
        <View
          style={[styles.flex, styles.burimiDheAfati]}
          accessible
          accessibilityLabel={`${burimiIPunes(puna)}${afati ? `. ${afati.pershkrimi}` : ""}`}
        >
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            {burimiIPunes(puna)}
          </T>
          {afati && (
            <View style={styles.afati}>
              {/* Gjendja me ikonë dhe fjalë, jo vetëm me ngjyrë: kaloi = keq, ≤ 3 ditë = kujdes. */}
              {(afati.kaloi || afati.afer) && (
                <Ikona emri={afati.kaloi ? IKONAT.mbyll : IKONAT.alarm} madhesia={12} ngjyra={afati.kaloi ? t.keq : t.kujdes} />
              )}
              <T
                pesha={afati.kaloi || afati.afer ? "gjysme" : "normal"}
                madhesia={SHKALLA_TEKSTIT.caption}
                ngjyra={afati.kaloi ? t.keq : afati.afer ? t.kujdes : t.zbehur}
              >
                {afati.teksti}
              </T>
            </View>
          )}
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
              <Ikona emri={ruajtur ? IKONA_E_RUAJTUR : IKONA_RUAJ} madhesia={20} ngjyra={ruajtur ? t.theksi : t.zbehur} />
            </Animated.View>
          </Prekshme>
        )}
      </View>

      {mbyllur ? (
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.mbyllur}>
          S&apos;pranon më aplikime. Mund ta përdorësh për praktikë.
        </T>
      ) : !filloi ? null : (
        // Rruga vetëm te punët e nisura (në proces, e ruajtur ose me rezultat); të rejat s'kanë "4 hapa" (Flutura, 30.11).
        <View style={styles.rruga}>
          <View style={styles.flex}>
            <RrugaEVogel tani={hapi} />
          </View>
          {gatishmeria !== null && (
            <View accessible accessibilityLabel={`${gatishmeria} për qind gati`}>
              <NumriIGatishmerise perqindja={gatishmeria} madhesia={SHKALLA_TEKSTIT.gatiVogel} />
            </View>
          )}
        </View>
      )}

      {!mbyllur && arsyet && arsyet.length > 0 && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.pse} accessibilityLabel={`Pse të sugjerohet: ${arsyet.join(", ")}`}>
          <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption}>
            Pse të sugjerohet:{" "}
          </T>
          {arsyet.join(" · ")}
        </T>
      )}
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  karta: { borderRadius: RREZJA.karta, paddingTop: 16, paddingBottom: 14, paddingHorizontal: 18, overflow: "hidden", gap: 3 },
  koka: { flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap", marginBottom: 5 },
  titulli: { lineHeight: 21 },
  hapesiraPerShiritin: { paddingRight: 34 },
  fundi: { flexDirection: "row", alignItems: "center", marginTop: 1 },
  burimiDheAfati: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 2 },
  afati: { flexDirection: "row", alignItems: "center", gap: 4 },
  flex: { flex: 1 },
  // Ruajtja në skajin e djathtë të rreshtit të burimit: 44 pt prekje, e lidhur me kartën, jo pezull.
  ylli: { width: 44, height: 36, marginRight: -12, alignItems: "center", justifyContent: "center" },
  rruga: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  mbyllur: { marginTop: 8 },
  pse: { marginTop: 6 },
  remote: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: RREZJA.tag, paddingHorizontal: 7, paddingVertical: 2 },
});

const IKONA_REMOTE = { ios: "wifi", android: "wifi" } as const;
