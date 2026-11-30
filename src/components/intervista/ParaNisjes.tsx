// Pjesët e ekranit "Para nisjes" (bordi 34): intervistuesi me fytyrë, puna e zgjedhur dhe "Çka ndodh" si rrugë.
import { Image } from "expo-image";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { INTERVISTUESIT, PAMJA_E_INTERVISTUESIT, type Intervistuesi } from "@/lib/intervista/tipet";
import { prekja } from "@/lib/prekja";
import { SHKALLA_TEKSTIT, hijaEKartes, useTema } from "@/lib/tema";

import { figuraEArtes } from "./DhomaEIntervistuesit";

/** Arta (me fytyrë) ose Arbër (unaza, pa model ende). Dy karta, njëra e zgjedhur. */
export function ZgjedhjaMeFytyre({ vlera, onZgjidh }: { vlera: Intervistuesi; onZgjidh: (i: Intervistuesi) => void }) {
  const t = useTema();
  // Me shkronja të mëdha emri s'hyn pranë fytyrës ("intervistues|ja", QA 130%): fytyra shkon sipër tij.
  const { fontScale } = useWindowDimensions();
  const shtylle = fontScale > 1.15;
  return (
    <View style={styles.zgjedhja} accessibilityRole="radiogroup" accessibilityLabel="Kush të interviston">
      {INTERVISTUESIT.map((i) => {
        const zgjedhur = i === vlera;
        const { emri, roli } = PAMJA_E_INTERVISTUESIT[i];
        return (
          <Prekshme
            key={i}
            accessibilityRole="radio"
            accessibilityState={{ checked: zgjedhur }}
            accessibilityLabel={`${emri}, ${roli}`}
            onPress={() => {
              if (zgjedhur) return;
              prekja.zgjedhje();
              onZgjidh(i);
            }}
            style={StyleSheet.flatten([
              styles.karta,
              { backgroundColor: t.karta, borderColor: zgjedhur ? t.teksti : "transparent" },
              !zgjedhur && { boxShadow: hijaEKartes(t) },
              shtylle && styles.kartaShtylle,
            ])}
          >
            {i === "arta" ? (
              <View style={[styles.fytyra, { backgroundColor: t.karta2 }]}>
                {/* Pjesa e kokës nga figura e dhomës (780 × 816), e zvogëluar 0.148 herë (bordi `.dh-fytyra`). */}
                <Image source={figuraEArtes(t.errët)} style={styles.koka} contentFit="fill" />
              </View>
            ) : (
              <View style={styles.unaza} />
            )}
            <View style={shtylle ? styles.emriPoshte : styles.flex}>
              <T pesha="trashe" madhesia={14.5}>
                {emri}
              </T>
              <T zbehur madhesia={11.5}>
                {roli}
              </T>
            </View>
          </Prekshme>
        );
      })}
    </View>
  );
}

/** Puna e zgjedhur si një kartë e vetme; "Ndrysho" e hap listën në të njëjtin ekran. */
export function PunaEZgjedhur({ titulli, nentitulli, onNdrysho }: { titulli: string; nentitulli: string; onNdrysho: () => void }) {
  const t = useTema();
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={`Puna: ${titulli}, ${nentitulli}`}
      accessibilityHint="Ndrysho punën"
      onPress={() => {
        prekja.zgjedhje();
        onNdrysho();
      }}
      style={StyleSheet.flatten([styles.puna, { backgroundColor: t.karta, boxShadow: hijaEKartes(t) }])}
    >
      <View style={styles.flex}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} numberOfLines={2}>
          {titulli}
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
          {nentitulli}
        </T>
      </View>
      <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
        Ndrysho
      </T>
      <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
    </Prekshme>
  );
}

/** "Çka ndodh": hapat si rrugë vertikale; vetëm i pari (ky që po nis) është portokalli. */
export function CkaNdodh({ hapat }: { hapat: { titulli: string; teksti: string }[] }) {
  const t = useTema();
  return (
    <View style={[styles.cka, { backgroundColor: t.karta, boxShadow: hijaEKartes(t) }]}>
      {hapat.map((h, i) => (
        <View key={h.titulli} style={styles.hapi} accessible accessibilityLabel={`${h.titulli}. ${h.teksti}`}>
          <View style={styles.shina}>
            <View style={[styles.pika, i === 0 ? { backgroundColor: t.theksi, borderColor: t.theksi } : { borderColor: t.zbehur }]} />
            {i < hapat.length - 1 && <View style={[styles.vija, { backgroundColor: t.vija }]} />}
          </View>
          <View style={[styles.flex, i < hapat.length - 1 && styles.hapesira]}>
            <T pesha="trashe" madhesia={14.5}>
              {h.titulli}
            </T>
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
              {h.teksti}
            </T>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  zgjedhja: { flexDirection: "row", gap: 10 },
  karta: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 18, borderWidth: 2, paddingVertical: 8, paddingHorizontal: 10, minHeight: 64 },
  kartaShtylle: { flexDirection: "column", gap: 6 },
  emriPoshte: { alignItems: "center" },
  fytyra: { width: 44, height: 44, borderRadius: 22, overflow: "hidden" },
  koka: { position: "absolute", width: 115, height: 121, left: -47, top: -12 },
  unaza: { width: 44, height: 44, borderRadius: 22, borderWidth: 4, borderColor: "#A8A29E" },
  puna: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 22, paddingVertical: 12, paddingHorizontal: 16, minHeight: 60 },
  cka: { borderRadius: 22, paddingVertical: 14, paddingHorizontal: 16 },
  hapi: { flexDirection: "row", gap: 12 },
  shina: { width: 12, alignItems: "center" },
  pika: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, marginTop: 4 },
  vija: { flex: 1, width: 2, borderRadius: 1, marginVertical: 2 },
  hapesira: { paddingBottom: 12 },
});
