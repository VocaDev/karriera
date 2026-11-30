import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import DhomaEIntervistuesit from "@/components/intervista/DhomaEIntervistuesit";
import { hapetVecoria } from "@/components/RreshtiVecorise";
import { TabScroll } from "@/components/TabEkrani";
import { Butoni, GatiVogel, IKONAT, Ikona, Lista, Rreshti, T } from "@/components/ui";
import { gatishmeriaPerPune, kontrolletEFundit, type KontrollEFundit } from "@/lib/gati";
import { minutatERreth, theniaEIntervistuesit } from "@/lib/intervista/heroi";
import { useIntervistuesiIZgjedhur } from "@/lib/intervista/intervistuesi";
import { lexoHistorikun, type RreshtiIHistorikut } from "@/lib/intervista/klienti";
import { EMRAT_E_GJUHEVE, GJATESITE, GJUHET_E_INTERVISTES, PAMJA_E_INTERVISTUESIT } from "@/lib/intervista/tipet";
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
const IKONA_KOHA = { ios: "clock", android: "schedule" } as const;
const IKONA_MESO = { ios: "book.fill", android: "menu_book" } as const;

// Stërvitja (bordi, ekrani 44), vetëm praktika e intervistës (Genti, 28.11: Mëso ka tab-in e vet). Drejtimi A "Dhoma"
// (Genti, 30.11): 1) intervistuesi të pret në zyrën e vet dhe thotë për çfarë pune pyet, me faktet dhe "Hyr";
// 2) lista: Mëso, historiku, praktika dhe këshillat. Mysafiri: intervista kërkon llogari; praktika dhe këshillat janë të hapura.
export default function Stervitja() {
  const t = useTema();
  const router = useRouter();
  const { mysafir } = useSesioni();
  const dridhja = useDridhja();
  const kycja = useKycja();
  const stili = mysafir ? kycja.stili : dridhja.stili;
  // Puna e intervistës: e para e ruajtur (për to po përgatitesh), përndryshe e fundit me "A jam gati?".
  // `perqindja`: kontrolli i fundit i asaj pune; null = pa kontroll, ndaj s'shfaqet asnjë numër.
  const [puna, setPuna] = useState<{ puna_id: string; titulli: string; kompania: string; perqindja: number | null } | null>(
    null,
  );
  const { intervistuesi } = useIntervistuesiIZgjedhur();
  const [eFundit, setEFundit] = useState<RreshtiIHistorikut | null | undefined>(undefined); // undefined = pa lexuar

  useFocusEffect(
    useCallback(() => {
      if (mysafir) return;
      let aktiv = true;
      Promise.all([
        meKohe(listoTeRuajturatMePune(), KOHA_E_LEXIMIT).catch(() => []),
        meKohe(kontrolletEFundit(1), KOHA_E_LEXIMIT).catch((): KontrollEFundit[] => []),
        meKohe(gatishmeriaPerPune(), KOHA_E_LEXIMIT).catch(() => new Map<string, number>()),
      ])
        .then(([ruajtura, kontrollet, gatishmeria]) => {
          if (!aktiv) return;
          const p = ruajtura[0] ?? kontrollet[0];
          setPuna(
            p
              ? { puna_id: p.puna_id, titulli: p.titulli, kompania: p.kompania, perqindja: gatishmeria.get(p.puna_id) ?? null }
              : null,
          );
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
  // Mysafiri s'sheh asgjë nga një llogari: gjendja mund të mbetet nga përpara daljes.
  const eZgjedhura = mysafir ? null : puna;
  const { min, max } = GJATESITE.shkurter;
  const faktet = [
    { ikona: IKONAT.mikrofoni, teksti: `${min}–${max} pyetje` },
    { ikona: IKONA_KOHA, teksti: `rreth ${minutatERreth(max)} min` },
    { ikona: IKONA_GJUHA, teksti: EMRAT_E_GJUHEVE[GJUHET_E_INTERVISTES[0]] },
  ];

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
      {/* 1 · Dhoma: kush të pyet dhe për çfarë, sa zgjat, sa gati je dhe "Hyr". */}
      <View style={styles.dhoma}>
        <DhomaEIntervistuesit intervistuesi={intervistuesi} thenia={theniaEIntervistuesit(eZgjedhura?.titulli ?? null)} />
        <View style={styles.faktet} accessible accessibilityLabel={faktet.map((f) => f.teksti).join(", ")}>
          {faktet.map((f) => (
            <View key={f.teksti} style={styles.fakti}>
              <Ikona emri={f.ikona} madhesia={16} ngjyra={t.zbehur} />
              <T zbehur pesha="mesme" madhesia={14}>
                {f.teksti}
              </T>
            </View>
          ))}
        </View>
        {eZgjedhura && eZgjedhura.perqindja !== null && (
          <View style={styles.gatishmeria}>
            <T zbehur madhesia={14} numberOfLines={2} style={styles.flex}>
              {eZgjedhura.kompania} · sa gati je
            </T>
            <GatiVogel perqindja={eZgjedhura.perqindja} />
          </View>
        )}
        {/* VENDI PËR "Vazhdo intervistën e fundit / Fillo një të re" (zeri-ios-fix, bordi 34b): këtu, mbi butonin. */}
        <Animated.View style={stili}>
          <Butoni
            teksti={eFundit === null ? "Fillo të parën" : "Hyr te intervista"}
            ikona={!hapet || mysafir ? IKONAT.kycja : IKONAT.mikrofoni}
            jashtePune={!hapet}
            hint={
              mysafir
                ? "Kërkon llogari"
                : !hapet
                  ? tekstiIGjendjes(intervista?.gjendja ?? { lloji: "vjen", kur: "më vonë" })
                  : `Intervista me ${PAMJA_E_INTERVISTUESIT[intervistuesi].emri}${eZgjedhura ? ` për ${eZgjedhura.titulli}` : ""}`
            }
            onPress={nis}
          />
        </Animated.View>
        {mysafir && (
          <T zbehur madhesia={12.5} style={styles.qendroj}>
            Kërkon llogari · praktika më poshtë është e hapur
          </T>
        )}
      </View>

      {/* 2 · Gjithçka tjetër si lista e grupuar e bordit: ikona neutrale (portokallia është vetëm për progres). */}
      <Lista>
        {/* Mëso jeton brenda Stërvitjes (bordi 44, 4 tab-at e bordit; Genti, 30.11). */}
        <Rreshti {...rreshti(IKONA_MESO, "Mëso", "Burime falas për aftësitë që të mungojnë", () => router.push(rrugaMeso("/stervitja/meso")))} />
        {!mysafir && (
          <>
            <Rreshti
              ndares
              {...rreshti(
                IKONA_HISTORIKU,
                "Intervistat e tua",
                eFundit === undefined
                  ? "Notat, feedback-u dhe ndryshimi i gatishmërisë"
                  : eFundit === null
                    ? "Ende asnjë: bëj të parën lart"
                    : `E fundit: ${eFundit.nota !== null ? `${eFundit.nota}/100 · ` : ""}${eFundit.puna ?? "punë e hequr"}`,
                () => router.push("/intervista/historiku" as Href),
              )}
            />
            <Rreshti
              ndares
              {...rreshti(IKONAT.grafiku, "Rezultatet e fundit", "Feedback për çdo përgjigje", () =>
                router.push("/intervista/rezultatet" as Href),
              )}
            />
          </>
        )}
        <Rreshti
          ndares
          {...rreshti(IKONAT.shkolla, "Pyetje pa internet", "Karta me pyetje dhe kohëmatës, edhe në aeroplan", () =>
            router.push(rrugaPraktikes("/praktika")),
          )}
        />
        <Rreshti
          ndares
          {...rreshti(IKONA_KESHILLAT, "Këshilla për intervistën", "Gabimet e zakonshme dhe si t'i shmangësh", () =>
            router.push(rrugaPraktikes("/praktika/keshillat")),
          )}
        />
      </Lista>
    </TabScroll>
  );
}

/** Vetitë e një rreshti të listës: titulli i trashë, prekja me haptikë dhe etiketa për lexuesin e ekranit. */
function rreshti(ikona: { ios: string; android: string }, titulli: string, nentitulli: string, hap: () => void) {
  return {
    ikona,
    titulli: (
      <T pesha="trashe" madhesia={16}>
        {titulli}
      </T>
    ),
    nentitulli,
    etiketa: `${titulli}. ${nentitulli}`,
    onPress: () => {
      prekja.zgjedhje();
      hap();
    },
  };
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dhoma: { gap: 12 },
  faktet: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 6, paddingHorizontal: 4 },
  fakti: { flexDirection: "row", alignItems: "center", gap: 6 },
  gatishmeria: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 4 },
  qendroj: { textAlign: "center", marginTop: -4 },
});
