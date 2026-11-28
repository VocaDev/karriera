import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import Prekshme from "@/components/Prekshme";
import { hapetVecoria } from "@/components/RreshtiVecorise";
import { TabScroll } from "@/components/TabEkrani";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { kontrolletEFundit, type KontrollEFundit } from "@/lib/gati";
import { lexoHistorikun, type RreshtiIHistorikut } from "@/lib/intervista/klienti";
import { EMRAT_E_GJUHEVE, GJATESITE, GJUHET_E_INTERVISTES, SHENIMI_I_GJUHEVE } from "@/lib/intervista/tipet";
import { useDridhja } from "@/lib/levizja";
import { useKycja } from "@/lib/mysafiri";
import { rrugaPraktikes } from "@/lib/praktika";
import { prekja } from "@/lib/prekja";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";
import { tekstiIGjendjes, VECORITE } from "@/lib/vecorite";

const IKONA_KESHILLAT = { ios: "lightbulb.fill", android: "lightbulb" } as const;
const IKONA_HISTORIKU = { ios: "clock.arrow.circlepath", android: "history" } as const;

// Stërvitja (bordi, ekrani 44), vetëm praktika e intervistës (Genti, 28.11: Mëso ka tab-in e vet). Tri pjesë, pa mure
// teksti: 1) një kartë kryesore "Fillo intervistën" me punën e rrugës tënde të zgjedhur; 2) praktika dhe këshillat;
// 3) historiku. Mysafiri: intervista kërkon llogari; praktika pa internet dhe këshillat janë të hapura.
export default function Stervitja() {
  const t = useTema();
  const router = useRouter();
  const { mysafir } = useSesioni();
  const dridhja = useDridhja();
  const kycja = useKycja();
  const stili = mysafir ? kycja.stili : dridhja.stili;
  const [puna, setPuna] = useState<KontrollEFundit | null>(null); // puna e fundit me "A jam gati?" = puna e rrugës
  const [eFundit, setEFundit] = useState<RreshtiIHistorikut | null | undefined>(undefined); // undefined = pa lexuar

  useFocusEffect(
    useCallback(() => {
      if (mysafir) return;
      let aktiv = true;
      meKohe(kontrolletEFundit(1), KOHA_E_LEXIMIT)
        .then((k) => aktiv && setPuna(k[0] ?? null))
        .catch(() => {}); // pa lexim: intervista niset pa punë të zgjedhur (zgjidhet te ekrani tjetër)
      meKohe(lexoHistorikun(1), KOHA_E_LEXIMIT)
        .then((r) => aktiv && setEFundit(r[0] ?? null))
        .catch(() => {});
      return () => {
        aktiv = false;
      };
    }, [mysafir]),
  );

  const intervista = VECORITE.find((v) => v.celesi === "intervista");
  const hapet = intervista !== undefined && hapetVecoria(intervista);
  const gjuha = GJUHET_E_INTERVISTES[0];

  function nis() {
    if (mysafir) {
      kycja.kyc("intervista", "/intervista");
      return;
    }
    if (!hapet) {
      prekja.lehte();
      dridhja.dridhu();
      return;
    }
    prekja.zgjedhje();
    router.push((puna ? { pathname: "/intervista", params: { puna: puna.puna_id } } : "/intervista") as unknown as Href);
  }

  return (
    <TabScroll>
      {/* 1 · Kryesorja */}
      <Karta style={styles.hero}>
        <View style={styles.rresht}>
          <View style={[styles.ikona, { backgroundColor: t.karta2 }]}>
            <Ikona emri={IKONAT.mikrofoni} madhesia={20} ngjyra={t.teksti} />
          </View>
          <View style={styles.flex}>
            <T pesha="trashe" madhesia={18}>
              Intervistë praktike
            </T>
            <T zbehur madhesia={13.5} numberOfLines={2}>
              {puna ? `për: ${puna.titulli} · ${puna.kompania}` : "Zgjidh punën në hapin tjetër."}
            </T>
          </View>
        </View>
        <View style={styles.faktet}>
          <Fakti teksti={EMRAT_E_GJUHEVE[gjuha]} />
          <Fakti teksti={`${GJATESITE.shkurter.min}–${GJATESITE.plote.max} pyetje`} />
          {eFundit?.nota != null && <Fakti teksti={`Hera e fundit: ${eFundit.nota}/100`} />}
        </View>
        <Animated.View style={stili}>
          <Prekshme
            onPress={nis}
            accessibilityRole="button"
            accessibilityLabel={
              hapet
                ? `Fillo intervistën${puna ? ` për ${puna.titulli}` : ""}`
                : `Fillo intervistën, ${tekstiIGjendjes(intervista?.gjendja ?? { lloji: "vjen", kur: "më vonë" })}`
            }
            accessibilityHint={mysafir ? "Kërkon llogari" : undefined}
            accessibilityState={{ disabled: !hapet }}
            style={StyleSheet.flatten([styles.butoni, { backgroundColor: t.teksti }, !hapet && styles.iKycur])}
          >
            {(!hapet || mysafir) && <Ikona emri={IKONAT.kycja} madhesia={14} ngjyra={t.sfondi} />}
            <T pesha="trashe" madhesia={16} ngjyra={t.sfondi}>
              Fillo intervistën
            </T>
          </Prekshme>
        </Animated.View>
        <T zbehur madhesia={12.5} style={styles.qendroj}>
          {mysafir ? "Kërkon llogari · praktika më poshtë është e hapur" : SHENIMI_I_GJUHEVE}
        </T>
      </Karta>

      {/* 2 · Praktiko */}
      <T pesha="trashe" madhesia={17} accessibilityRole="header" style={styles.seksioni}>
        Praktiko
      </T>
      <Karta style={styles.lista}>
        <Rreshti
          ikona={IKONAT.shkolla}
          titulli="Pyetje pa internet"
          teksti="Karta me pyetje dhe kohëmatës, edhe në aeroplan"
          onPress={() => router.push(rrugaPraktikes("/praktika"))}
        />
        <Rreshti
          ikona={IKONA_KESHILLAT}
          titulli="Këshilla për intervistën"
          teksti="Gabimet e zakonshme dhe si t'i shmangësh"
          onPress={() => router.push(rrugaPraktikes("/praktika/keshillat"))}
          kufi
        />
      </Karta>

      {/* 3 · Historiku */}
      {!mysafir && (
        <>
          <T pesha="trashe" madhesia={17} accessibilityRole="header" style={styles.seksioni}>
            Progresi
          </T>
          <Karta style={styles.lista}>
            <Rreshti
              ikona={IKONA_HISTORIKU}
              titulli="Intervistat e tua"
              teksti={
                eFundit === undefined
                  ? "Notat, feedback-u dhe ndryshimi i gatishmërisë"
                  : eFundit === null
                    ? "Ende asnjë: bëj të parën lart"
                    : `E fundit: ${eFundit.puna ?? "punë e hequr"}`
              }
              onPress={() => router.push("/intervista/historiku" as Href)}
            />
            <Rreshti
              ikona={IKONAT.grafiku}
              titulli="Rezultatet e fundit"
              teksti="Feedback për çdo përgjigje"
              onPress={() => router.push("/intervista/rezultatet" as Href)}
              kufi
            />
          </Karta>
        </>
      )}
    </TabScroll>
  );
}

function Fakti({ teksti }: { teksti: string }) {
  const t = useTema();
  return (
    <View style={[styles.fakti, { backgroundColor: t.karta2 }]}>
      <T pesha="gjysme" madhesia={12.5}>
        {teksti}
      </T>
    </View>
  );
}

/** Rresht liste (stili i listave të iPhone-it): ikona, titulli, një rresht shpjegim, shigjeta. Shtypja: sfondi karta2. */
function Rreshti({
  ikona,
  titulli,
  teksti,
  onPress,
  kufi = false,
}: {
  ikona: { ios: string; android: string };
  titulli: string;
  teksti: ReactNode;
  onPress: () => void;
  kufi?: boolean;
}) {
  const t = useTema();
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={`${titulli}. ${typeof teksti === "string" ? teksti : ""}`}
      shkalla={1}
      onPress={() => {
        prekja.zgjedhje();
        onPress();
      }}
      style={[styles.rreshti, kufi && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}
    >
      <View style={[styles.ikonaEVogel, { backgroundColor: t.karta2 }]}>
        <Ikona emri={ikona} madhesia={17} ngjyra={t.teksti} />
      </View>
      <View style={styles.flex}>
        <T pesha="trashe" madhesia={15.5}>
          {titulli}
        </T>
        <T zbehur madhesia={13} numberOfLines={1}>
          {teksti}
        </T>
      </View>
      <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { gap: 14 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 12 },
  ikona: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  faktet: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  fakti: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  butoni: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 999,
    paddingVertical: 15,
    paddingHorizontal: 26,
    minHeight: 52,
  },
  iKycur: { opacity: 0.55 },
  qendroj: { textAlign: "center", marginTop: -4 },
  seksioni: { marginTop: 8 },
  lista: { padding: 0, overflow: "hidden" },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 13, minHeight: 60 },
  ikonaEVogel: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
