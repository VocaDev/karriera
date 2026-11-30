import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import Prekshme from "@/components/Prekshme";
import { hapetVecoria } from "@/components/RreshtiVecorise";
import { TabScroll } from "@/components/TabEkrani";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { kontrolletEFundit, type KontrollEFundit } from "@/lib/gati";
import { minutatERreth, rreshtiIIntervistuesit } from "@/lib/intervista/heroi";
import { useIntervistuesiIZgjedhur } from "@/lib/intervista/intervistuesi";
import { lexoHistorikun, type RreshtiIHistorikut } from "@/lib/intervista/klienti";
import {
  EMRAT_E_GJUHEVE,
  GJATESITE,
  GJUHET_E_INTERVISTES,
  PAMJA_E_INTERVISTUESIT,
  SHENIMI_I_GJUHEVE,
} from "@/lib/intervista/tipet";
import { useDridhja } from "@/lib/levizja";
import { useKycja } from "@/lib/mysafiri";
import { rrugaPraktikes } from "@/lib/praktika";
import { listoTeRuajturatMePune } from "@/lib/ruajtura";
import { prekja } from "@/lib/prekja";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { rrugaMeso } from "@/lib/meso";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";
import { tekstiIGjendjes, VECORITE } from "@/lib/vecorite";

const IKONA_KESHILLAT = { ios: "lightbulb.fill", android: "lightbulb" } as const;
const IKONA_HISTORIKU = { ios: "clock.arrow.circlepath", android: "history" } as const;
const IKONA_GJUHA = { ios: "globe", android: "language" } as const;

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
  // Puna e intervistës: e para e ruajtur (për to po përgatitesh), përndryshe e fundit me "A jam gati?".
  const [puna, setPuna] = useState<{ puna_id: string; titulli: string; kompania: string } | null>(null);
  const { intervistuesi } = useIntervistuesiIZgjedhur();
  const pamja = PAMJA_E_INTERVISTUESIT[intervistuesi];
  const [eFundit, setEFundit] = useState<RreshtiIHistorikut | null | undefined>(undefined); // undefined = pa lexuar

  useFocusEffect(
    useCallback(() => {
      if (mysafir) return;
      let aktiv = true;
      Promise.all([
        meKohe(listoTeRuajturatMePune(), KOHA_E_LEXIMIT).catch(() => []),
        meKohe(kontrolletEFundit(1), KOHA_E_LEXIMIT).catch((): KontrollEFundit[] => []),
      ])
        .then(([ruajtura, kontrollet]) => {
          if (!aktiv) return;
          const r = ruajtura[0];
          setPuna(r ? { puna_id: r.puna_id, titulli: r.titulli, kompania: r.kompania } : (kontrollet[0] ?? null));
        })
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
      {/* 1 · Intervistuesi si person (UX #11): portreti (inicialja, pa imazh të ri), emri, për çfarë pyet, "Fillo". */}
      <Karta style={styles.hero}>
        <View style={styles.rresht}>
          <View style={[styles.portreti, { backgroundColor: t.karta2 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <T pesha="shumeTrashe" madhesia={26} maxFontSizeMultiplier={1.1}>
              {pamja.inicialja}
            </T>
          </View>
          <View style={styles.flex}>
            <T pesha="trashe" madhesia={20}>
              {pamja.emri}
            </T>
            <T zbehur madhesia={14} numberOfLines={3}>
              {rreshtiIIntervistuesit({
                emri: pamja.emri,
                titulli: mysafir ? null : (puna?.titulli ?? null),
                min: GJATESITE.shkurter.min,
                max: GJATESITE.shkurter.max,
              })}
            </T>
          </View>
        </View>
        {eFundit === null && (
          <T madhesia={14}>
            Intervista e parë zgjat rreth {minutatERreth(GJATESITE.shkurter.max)} minuta. Pyetjet janë për punën që zgjedh ti.
          </T>
        )}
        {eFundit?.nota != null && (
          <T zbehur madhesia={13.5}>
            Hera e fundit: {eFundit.nota}/100
          </T>
        )}
        <Animated.View style={stili}>
          <Prekshme
            onPress={nis}
            accessibilityRole="button"
            accessibilityLabel={
              hapet
                ? `Fillo intervistën me ${pamja.emri}${puna ? ` për ${puna.titulli}` : ""}`
                : `Fillo intervistën, ${tekstiIGjendjes(intervista?.gjendja ?? { lloji: "vjen", kur: "më vonë" })}`
            }
            accessibilityHint={mysafir ? "Kërkon llogari" : undefined}
            accessibilityState={{ disabled: !hapet }}
            style={StyleSheet.flatten([styles.butoni, { backgroundColor: t.teksti }, !hapet && styles.iKycur])}
          >
            {(!hapet || mysafir) && <Ikona emri={IKONAT.kycja} madhesia={14} ngjyra={t.sfondi} />}
            <T pesha="trashe" madhesia={16} ngjyra={t.sfondi}>
              {eFundit === null ? "Fillo të parën" : "Fillo"}
            </T>
          </Prekshme>
        </Animated.View>
        <T zbehur madhesia={12.5} style={styles.qendroj}>
          {mysafir ? "Kërkon llogari · praktika më poshtë është e hapur" : "Mund të flasësh ose të shkruash"}
        </T>
      </Karta>

      {/* 2 · Gjithçka tjetër si një listë e grupuar (UX #7): navigim, jo karta të veçanta. */}
      <Karta style={styles.lista}>
        {/* Mëso jeton brenda Stërvitjes (bordi 44, 4 tab-at e bordit; Genti, 30.11). */}
        <Rreshti
          ikona={IKONA_MESO}
          titulli="Mëso"
          teksti="Burime falas për aftësitë që të mungojnë"
          onPress={() => router.push(rrugaMeso("/stervitja/meso"))}
        />
        {!mysafir && (
          <>
            <Rreshti
              kufi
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
          </>
        )}
        <Rreshti
          ikona={IKONAT.shkolla}
          titulli="Pyetje pa internet"
          teksti="Karta me pyetje dhe kohëmatës, edhe në aeroplan"
          onPress={() => router.push(rrugaPraktikes("/praktika"))}
          kufi
        />
        <Rreshti
          ikona={IKONA_KESHILLAT}
          titulli="Këshilla për intervistën"
          teksti="Gabimet e zakonshme dhe si t'i shmangësh"
          onPress={() => router.push(rrugaPraktikes("/praktika/keshillat"))}
          kufi
        />
        <View
          style={[styles.rreshti, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}
          accessible
          accessibilityLabel={`Gjuha e intervistës: ${EMRAT_E_GJUHEVE[gjuha]}. ${SHENIMI_I_GJUHEVE}`}
        >
          <View style={[styles.ikonaEVogel, { backgroundColor: t.karta2 }]}>
            <Ikona emri={IKONA_GJUHA} madhesia={17} ngjyra={t.teksti} />
          </View>
          <View style={styles.flex}>
            <T pesha="trashe" madhesia={15.5}>
              Gjuha: {EMRAT_E_GJUHEVE[gjuha]}
            </T>
            <T zbehur madhesia={13} numberOfLines={2}>
              {SHENIMI_I_GJUHEVE}
            </T>
          </View>
        </View>
      </Karta>
    </TabScroll>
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

const IKONA_MESO = { ios: "book.fill", android: "menu_book" } as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { gap: 14 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 12 },
  portreti: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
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
  lista: { padding: 0, overflow: "hidden", borderRadius: 14 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 13, minHeight: 60 },
  ikonaEVogel: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
