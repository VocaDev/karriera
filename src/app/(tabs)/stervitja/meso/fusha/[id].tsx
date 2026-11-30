// Mëso: burimet e një fushe (të njëjtat fusha si WP7), të grupuara sipas aftësisë. Së pari aftësitë që të mungojnë
// te punët e synuara. Të zgjedhurat janë në app; me llogari u shtohen artikujt e meso_katalogu.
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { TabScroll } from "@/components/TabEkrani";
import Atribuimi from "@/components/meso/Atribuimi";
import { ButoniIVogel } from "@/components/meso/Gjendjet";
import ListaEBurimeve, { PaBurimeShtese } from "@/components/meso/ListaEBurimeve";
import { useKatalogun, useKontekstinERenditjes } from "@/components/meso/useKatalogun";
import { Chip, T, Titulli } from "@/components/ui";
import { KATALOGU } from "@/data/meso/katalogu";
import { gjejFushen } from "@/data/meso/kategorite";
import { lexoProgresinMeso, punetESynuara, rrugaMeso } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import { renditSipasMungesave, seksionetEFushes } from "@/lib/meso-logjika";
import { useSesioni } from "@/lib/sesioni";

const lexoPunet = () => punetESynuara();

export default function FushaEMesos() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { sesioni, mysafir } = useSesioni();
  const uid = sesioni?.user.id ?? "mysafir";
  // Vetëm për shenjat dhe renditjen: pa to lista punon njëlloj, ndaj gabimi i tyre s'zë vend këtu.
  const progresi = useLeximin(lexoProgresinMeso, uid, !mysafir);
  const punet = useLeximin(lexoPunet, uid, !mysafir);
  const konteksti = useKontekstinERenditjes(punet.teDhenat, sesioni?.user.id ?? null);
  const fusha = gjejFushen(id);
  const aftesiteEFushes = fusha ? KATALOGU.aftesite.filter((a) => a.kategorite.includes(fusha.id)).map((a) => a.id) : [];
  const { katalogu, leximi } = useKatalogun(aftesiteEFushes, uid, !mysafir);

  if (!fusha) {
    return (
      <TabScroll>
        <Stack.Screen options={{ title: "" }} />
        <Titulli>Fusha s&apos;u gjet</Titulli>
        <ButoniIVogel teksti="Kthehu te Mëso" onPress={() => router.replace(rrugaMeso("/stervitja/meso"))} />
      </TabScroll>
    );
  }

  const seksionet = renditSipasMungesave(seksionetEFushes(fusha.id, katalogu), (s) => s.aftesia.id, konteksti);

  return (
    <TabScroll
      onRefresh={
        mysafir
          ? undefined
          : () => {
              leximi.rifresko();
              progresi.rifresko();
            }
      }
      refreshing={leximi.rifreskon || progresi.rifreskon}
    >
      <Stack.Screen options={{ title: "" }} />
      <ShiritiPaInternet teksti="Të zgjedhurat janë në telefon; për t'i hapur burimet duhet internet" />
      <Titulli>{fusha.emri}</Titulli>
      {leximi.gabimi !== null && <PaBurimeShtese gabimi={leximi.gabimi} provo={leximi.rifresko} />}
      {seksionet.map((s) => (
        <View key={s.aftesia.id} style={styles.seksioni}>
          <View style={styles.koka}>
            <T pesha="trashe" madhesia={17} accessibilityRole="header" style={styles.flex}>
              {s.aftesia.emri}
            </T>
            {konteksti.mungesat.has(s.aftesia.id) && <Chip teksti="Të mungon" theks />}
          </View>
          <ListaEBurimeve burimet={s.burimet} progresi={progresi.teDhenat} sa={5} />
        </View>
      ))}
      <Atribuimi />
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  seksioni: { gap: 12, marginTop: 10 },
  koka: { flexDirection: "row", alignItems: "center", gap: 8 },
});
