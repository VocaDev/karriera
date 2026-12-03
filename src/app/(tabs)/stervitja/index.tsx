import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import DhomaEIntervistuesit from "@/components/intervista/DhomaEIntervistuesit";
import { HapatERadhes, KartaERruges, NotatETua } from "@/components/intervista/Menyja";
import { hapetVecoria } from "@/components/RreshtiVecorise";
import { TabScroll } from "@/components/TabEkrani";
import { Butoni, IKONAT, Lista, Rreshti, T } from "@/components/ui";
import { kontrolletEFundit, type KontrollEFundit } from "@/lib/gati";
import { ecuriaENotave, hapatERadhes, minutatERreth, theniaEIntervistuesit } from "@/lib/intervista/heroi";
import { useIntervistuesiIZgjedhur } from "@/lib/intervista/intervistuesi";
import { lexoHistorikun, type RreshtiIHistorikut } from "@/lib/intervista/klienti";
import { lexoRrugen, type RrugaEPunes } from "@/lib/intervista/rruga";
import { EMRAT_E_GJUHEVE, GJATESITE, GJUHET_E_INTERVISTES, PAMJA_E_INTERVISTUESIT } from "@/lib/intervista/tipet";
import { useDridhja } from "@/lib/levizja";
import { useKycja } from "@/lib/mysafiri";
import { rrugaPraktikes } from "@/lib/praktika";
import { listoTeRuajturatMePune } from "@/lib/ruajtura";
import { prekja } from "@/lib/prekja";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { rrugaMeso } from "@/lib/meso";
import { useSesioni } from "@/lib/sesioni";
import { tekstiIGjendjes, VECORITE } from "@/lib/vecorite";

const IKONA_KESHILLAT = { ios: "lightbulb.fill", android: "lightbulb" } as const;
const IKONA_HISTORIKU = { ios: "clock.arrow.circlepath", android: "history" } as const;
const IKONA_MESO = { ios: "book.fill", android: "menu_book" } as const;

// Sa intervista lexohen për trendin: katër me notë, me pak vend për ato që ende po vlerësohen.
const SA_NGA_HISTORIKU = 12;

type Puna = { puna_id: string; titulli: string; kompania: string };

// Stërvitja (bordi 44 dhe 44b), menyja e intervistës "Dhoma" (përzierja finale, Genti 30.11):
// 1) intervistuesi të pret dhe thotë për çfarë pune pyet; rruga e asaj pune; NJË veprim; sfida me notën e fundit;
// 2) poshtë: trendi i notave dhe tri hapat e radhës; 3) lista e stërvitjes. Çdo numër vjen nga të dhënat e ruajtura:
// pa kontroll s'ka kartë rruge, pa notë s'ka sfidë, me më pak se dy nota s'ka grafik.
// "Vazhdo intervistën e fundit / Fillo një të re" zgjidhet te ekrani tjetër (34b); këtu mbetet një buton.
// Mysafiri: intervista kërkon llogari; praktika dhe këshillat janë të hapura.
export default function Stervitja() {
  const router = useRouter();
  const { mysafir } = useSesioni();
  const dridhja = useDridhja();
  const kycja = useKycja();
  const stili = mysafir ? kycja.stili : dridhja.stili;
  // Puna e intervistës: e para e ruajtur (për to po përgatitesh), përndryshe e fundit me "A jam gati?".
  const [puna, setPuna] = useState<Puna | null>(null);
  // Rruga mbahet me punën që e kërkoi: kur puna ndërrohet, e vjetra s'shfaqet as për një çast.
  const [rruga, setRruga] = useState<{ punaId: string; r: RrugaEPunes | null } | null>(null);
  const [historiku, setHistoriku] = useState<RreshtiIHistorikut[] | undefined>(undefined); // undefined = pa lexuar
  const { intervistuesi } = useIntervistuesiIZgjedhur();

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
          const p = ruajtura[0] ?? kontrollet[0];
          setPuna(p ? { puna_id: p.puna_id, titulli: p.titulli, kompania: p.kompania } : null);
          if (!p) return;
          meKohe(lexoRrugen(p.puna_id), KOHA_E_LEXIMIT)
            .then((r) => aktiv && setRruga({ punaId: p.puna_id, r }))
            .catch(() => {}); // pa lexim: s'ka kartë rruge (kurrë një hap i hamendësuar)
        })
        .catch(() => {}); // pa lexim: intervista niset pa punë të zgjedhur (zgjidhet te ekrani tjetër)
      meKohe(lexoHistorikun(SA_NGA_HISTORIKU), KOHA_E_LEXIMIT)
        .then((r) => aktiv && setHistoriku(r))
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
  const rrugaEPunes = eZgjedhura && rruga?.punaId === eZgjedhura.puna_id ? rruga.r : null;
  const rreshtat = mysafir ? undefined : historiku;
  const ecuria = ecuriaENotave(rreshtat ?? []);
  const hapat = hapatERadhes(rreshtat ?? []);
  const eFundit = rreshtat?.[0];
  const { min, max } = GJATESITE.shkurter;
  const faktet = `${min}–${max} pyetje · rreth ${minutatERreth(max)} min · ${EMRAT_E_GJUHEVE[GJUHET_E_INTERVISTES[0]]}`;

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
      <View style={styles.dhoma}>
        <DhomaEIntervistuesit
          intervistuesi={intervistuesi}
          thenia={theniaEIntervistuesit(eZgjedhura?.titulli ?? null)}
          faktet={faktet}
        />
        {eZgjedhura && rrugaEPunes && <KartaERruges kompania={eZgjedhura.kompania} rruga={rrugaEPunes} />}
        <Animated.View style={stili}>
          <Butoni
            teksti={rreshtat?.length === 0 ? "Fillo të parën" : "Hyr te intervista"}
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
        {ecuria.eFundit !== null && (
          <T zbehur madhesia={13.5} style={styles.qendroj}>
            Hera e fundit{" "}
            <T pesha="trashe" madhesia={13.5}>
              {ecuria.eFundit}/100
            </T>
            .{ecuria.eFundit < 100 ? " Kaloje sot." : ""}
          </T>
        )}
      </View>

      <NotatETua ecuria={ecuria} />
      <HapatERadhes hapat={hapat} burimi={eFundit && eFundit.nota !== null ? "Nga raporti i intervistës së fundit." : "Nga raporti i fundit."} />

      {/* Lista e grupuar e bordit: ikona neutrale (portokallia është vetëm për progres). */}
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
                rreshtat === undefined
                  ? "Notat, feedback-u dhe ndryshimi i gatishmërisë"
                  : !eFundit
                    ? "Ende asnjë: bëj të parën lart"
                    : eFundit.nota !== null
                      ? `E fundit: ${eFundit.nota}/100`
                      : `E fundit: ${eFundit.puna ?? "punë e hequr"}`,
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
  dhoma: { gap: 12 },
  qendroj: { textAlign: "center", marginTop: -4 },
});
