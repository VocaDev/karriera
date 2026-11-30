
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

import Prekshme from "@/components/Prekshme";
import { Chip, Rruga, T } from "@/components/ui";
import { useNjoftim } from "@/components/Njoftimet";
import { LEHTESIMI } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { ruajPunen } from "@/lib/ruajtura";
import type { Puna } from "@/lib/punet";
import { useTema } from "@/lib/tema";

// Karta e punës në stilin D (bordi, ekrani 09).
type Props = {
  puna: Puna;
  ruajtur?: boolean;
  gatishmeria?: number | null;
  kaCv?: boolean;
  kurNdryshonRuajtja?: (ruaje: boolean) => void;
  ylliIKycur?: boolean;
} & Omit<PressableProps, "style">;

const TRE_DITE_MS = 3 * 24 * 60 * 60 * 1000;

export default function KartaPunes({
  puna,
  ruajtur = false,
  gatishmeria = null,
  kaCv = false,
  kurNdryshonRuajtja,
  ylliIKycur = false,
  onLongPress,
  ...pressableProps
}: Props) {
  const t = useTema();
  const qetesi = useReducedMotion();
  const njofto = useNjoftim();
  const [tani] = useState(() => Date.now());
  const ylli = useSharedValue(1);
  const stiliIYllit = useAnimatedStyle(() => ({
    transform: [{ scale: ylli.get() }],
  }));

  const eRe = tani - new Date(puna.krijuar_me).getTime() < TRE_DITE_MS;
  const roli =
    puna.roli === "Asistent/PR"
      ? "ZYRË"
      : puna.roli === "Tjetër"
        ? "TJETËR"
        : "SWE";

  function ndryshoRuajtjen() {
    if (ylliIKycur) {
      kurNdryshonRuajtja?.(true);
      return;
    }

    prekja.zgjedhje();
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

  return (
    <Prekshme
      {...pressableProps}
      onLongPress={(event) => {
        onLongPress?.(event);
        hapMenune();
      }}
      delayLongPress={350}
      style={[
        styles.karta,
        { backgroundColor: t.karta, shadowColor: t.hija },
      ]}
    >
      {eRe && (
        <View style={[styles.shiriti, { backgroundColor: t.theksi }]}>
          <T
            pesha="shumeTrashe"
            madhesia={9}
            ngjyra="#fff"
            style={styles.shiritiTekst}
          >
            E RE
          </T>
        </View>
      )}

      <View style={styles.koka}>
        <Chip teksti={roli} />
        {kurNdryshonRuajtja && (
          <Prekshme
            hitSlop={12}
            shkalla={0.85}
            accessibilityRole="button"
            accessibilityState={{ selected: ruajtur }}
            accessibilityLabel={
              ruajtur ? "Hiqe nga të ruajturat" : "Ruaje punën"
            }
            accessibilityHint={ylliIKycur ? "Kërkon llogari" : undefined}
            onPress={(event) => {
              event.stopPropagation();
              ndryshoRuajtjen();
            }}
          >
            <Animated.View style={stiliIYllit}>
              <T madhesia={20} ngjyra={ruajtur ? t.theksi : t.zbehur}>
                {ruajtur ? "★" : "☆"}
              </T>
            </Animated.View>
          </Prekshme>
        )}
      </View>

      <T pesha="trashe" madhesia={16.5} style={styles.titulli}>
        {puna.titulli}
      </T>
      <T zbehur madhesia={14}>
        {puna.kompania}, {puna.qyteti}
      </T>
      <T zbehur madhesia={12.5} style={styles.burimi}>
        {puna.private
          ? "Vetëm ti e sheh · e shtove me link"
          : puna.burimi === "perdoruesi"
            ? "Nga një punëdhënës në Karriera"
            : "Karriera"}
      </T>

      <Rruga hapi={gatishmeria !== null ? 2 : kaCv ? 1 : 0} />
      <T zbehur madhesia={12.5} style={styles.tani}>
        {gatishmeria !== null && (
          <T pesha="trashe" madhesia={12.5}>
            {gatishmeria}% gati ·{" "}
          </T>
        )}
        Tani:{" "}
        <T pesha="trashe" madhesia={12.5}>
          {gatishmeria !== null
            ? "Intervista"
            : kaCv
              ? "Përputhja"
              : "CV"}
        </T>{" "}
        ·{" "}
        {gatishmeria !== null
          ? "praktiko për ta rritur"
          : kaCv
            ? "hape për të parë sa je gati"
            : "ngarko CV-në për të parë sa je gati"}
      </T>
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  karta: {
    borderRadius: 22,
    paddingVertical: 16,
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
  koka: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingRight: 40,
  },
  titulli: { marginTop: 6, lineHeight: 21 },
  burimi: { marginTop: 4 },
  tani: { marginTop: 6 },
});
