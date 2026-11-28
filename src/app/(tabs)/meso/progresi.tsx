// Mëso: "Progresi im": burimet që ke nisur dhe ato që ke mbaruar (i shënon vetë).
import { Stack, useRouter } from "expo-router";
import { StyleSheet } from "react-native";

import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { TabScroll } from "@/components/TabEkrani";
import { ButoniIVogel, KartaEGabimit, KartaPerMysafirin, SkeletiIBurimeve } from "@/components/meso/Gjendjet";
import RreshtiBurimit from "@/components/meso/RreshtiBurimit";
import { Karta, T, Titulli } from "@/components/ui";
import { KATALOGU } from "@/data/meso/katalogu";
import { lexoProgresinMeso, rrugaMeso } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import type { GjendjaEBurimit } from "@/lib/meso-logjika";
import { paInternet } from "@/lib/mesazhet";
import { useSesioni } from "@/lib/sesioni";

const GRUPET: readonly { gjendja: GjendjaEBurimit; titulli: string }[] = [
  { gjendja: "nisur", titulli: "Të nisura" },
  { gjendja: "mbaruar", titulli: "Të mbaruara" },
];

export default function ProgresiIMesos() {
  const router = useRouter();
  const { sesioni, mysafir } = useSesioni();
  const progresi = useLeximin(lexoProgresinMeso, sesioni?.user.id ?? "mysafir", !mysafir);
  const teDhenat = progresi.teDhenat;
  // Një burim i hequr nga katalogu (link i vdekur) s'shfaqet.
  const ime = teDhenat ? KATALOGU.burimet.filter((b) => teDhenat.has(b.id)) : [];

  return (
    <TabScroll onRefresh={mysafir ? undefined : progresi.rifresko} refreshing={progresi.rifreskon}>
      <Stack.Screen options={{ title: "" }} />
      {teDhenat !== null && <ShiritiPaInternet teksti={paInternet("po e shfaqim progresin e fundit që lexuam", true, "faqja").cfare} />}
      <Titulli>Progresi im</Titulli>

      {mysafir ? (
        <KartaPerMysafirin teksti="Progresi ruhet te llogaria jote, që ta gjesh në çdo telefon." />
      ) : teDhenat === null ? (
        progresi.gabimi !== null ? (
          <KartaEGabimit gabimi={progresi.gabimi} mbetet="progresi yt s'shfaqet tani" provo={progresi.rifresko} />
        ) : (
          <SkeletiIBurimeve etiketa="Po lexohet progresi" />
        )
      ) : ime.length === 0 ? (
        <Karta style={styles.bosh}>
          <T pesha="trashe" madhesia={16}>
            Ende s&apos;ke nisur asnjë burim
          </T>
          <T zbehur madhesia={13.5}>
            Hap një burim dhe shënoje &quot;E nisa&quot; ose &quot;E mbarova&quot;. Del këtu.
          </T>
          <ButoniIVogel teksti="Gjej një burim" onPress={() => router.push(rrugaMeso("/meso"))} />
        </Karta>
      ) : (
        GRUPET.map((g) => {
          const lista = ime.filter((b) => teDhenat.get(b.id) === g.gjendja);
          if (lista.length === 0) return null;
          return [
            <T key={g.gjendja} pesha="trashe" madhesia={17} accessibilityRole="header" style={styles.titulli}>
              {g.titulli} ({lista.length})
            </T>,
            ...lista.map((b) => <RreshtiBurimit key={b.id} burimi={b} gjendja={g.gjendja} />),
          ];
        })
      )}
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  bosh: { gap: 10 },
  titulli: { marginTop: 10 },
});
