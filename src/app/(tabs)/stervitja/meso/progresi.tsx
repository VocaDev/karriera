// Mëso: "Progresi im": burimet që ke nisur dhe ato që ke mbaruar (i shënon vetë).
import { Stack, useRouter } from "expo-router";
import { useCallback } from "react";
import { StyleSheet } from "react-native";

import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { TabScroll } from "@/components/TabEkrani";
import { ButoniIVogel, KartaEGabimit, KartaPerMysafirin, SkeletiIBurimeve } from "@/components/meso/Gjendjet";
import { PaBurimeShtese } from "@/components/meso/ListaEBurimeve";
import RreshtiBurimit from "@/components/meso/RreshtiBurimit";
import { Karta, T, Titulli } from "@/components/ui";
import { KATALOGU } from "@/data/meso/katalogu";
import { lexoProgresinMeso, rrugaMeso } from "@/lib/meso";
import { eshteIdEKatalogut, lexoArtikujtEKatalogut } from "@/lib/meso-katalogu";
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
  const uid = sesioni?.user.id ?? "mysafir";
  const progresi = useLeximin(lexoProgresinMeso, uid, !mysafir);
  const teDhenat = progresi.teDhenat;
  // Artikujt e katalogut që kam shënuar lexohen nga serveri; të zgjedhurat janë në app.
  const idtEKatalogut = [...(teDhenat?.keys() ?? [])].filter(eshteIdEKatalogut).sort().join(",");
  const lexoArtikujt = useCallback(() => lexoArtikujtEKatalogut(idtEKatalogut ? idtEKatalogut.split(",") : []), [idtEKatalogut]);
  const artikujt = useLeximin(lexoArtikujt, `${uid}:${idtEKatalogut}`, !mysafir && idtEKatalogut !== "");
  const duke_pritur = idtEKatalogut !== "" && artikujt.teDhenat === null && artikujt.gabimi === null;
  const ime = teDhenat ? [...KATALOGU.burimet, ...(artikujt.teDhenat ?? [])].filter((b) => teDhenat.has(b.id)) : [];
  // Një artikull i hequr nga katalogu (link i vdekur, video e vjetruar) s'ka më titull për t'u shfaqur.
  const pa_artikull = teDhenat && !duke_pritur && artikujt.gabimi === null ? teDhenat.size - ime.length : 0;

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
      ) : duke_pritur ? (
        <SkeletiIBurimeve etiketa="Po lexohen burimet e tua" />
      ) : teDhenat.size === 0 ? (
        <Karta style={styles.bosh}>
          <T pesha="trashe" madhesia={16}>
            Ende s&apos;ke nisur asnjë burim
          </T>
          <T zbehur madhesia={13.5}>
            Hap një burim dhe shënoje &quot;E nisa&quot; ose &quot;E mbarova&quot;. Del këtu.
          </T>
          <ButoniIVogel teksti="Gjej një burim" onPress={() => router.push(rrugaMeso("/stervitja/meso"))} />
        </Karta>
      ) : (
        <>
          {artikujt.gabimi !== null && <PaBurimeShtese gabimi={artikujt.gabimi} provo={artikujt.rifresko} />}
          {GRUPET.map((g) => {
            const lista = ime.filter((b) => teDhenat.get(b.id) === g.gjendja);
            if (lista.length === 0) return null;
            return [
              <T key={g.gjendja} pesha="trashe" madhesia={17} accessibilityRole="header" style={styles.titulli}>
                {g.titulli} ({lista.length})
              </T>,
              ...lista.map((b) => <RreshtiBurimit key={b.id} burimi={b} gjendja={g.gjendja} />),
            ];
          })}
          {pa_artikull > 0 && (
            <T zbehur madhesia={13}>
              Edhe {pa_artikull === 1 ? "1 burim i shënuar s'është" : `${pa_artikull} burime të shënuara s'janë`} më te lista. Shenja
              jote mbetet te hapi Mëso.
            </T>
          )}
        </>
      )}
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  bosh: { gap: 10 },
  titulli: { marginTop: 10 },
});
