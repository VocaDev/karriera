// Mëso: burimet e një fushe (të njëjtat fusha si WP7), të grupuara sipas aftësisë. Të paketuara në app.
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet } from "react-native";

import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { TabScroll } from "@/components/TabEkrani";
import { ButoniIVogel } from "@/components/meso/Gjendjet";
import RreshtiBurimit from "@/components/meso/RreshtiBurimit";
import { T, Titulli } from "@/components/ui";
import { KATALOGU } from "@/data/meso/katalogu";
import { gjejFushen } from "@/data/meso/kategorite";
import { lexoProgresinMeso, rrugaMeso } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import { seksionetEFushes } from "@/lib/meso-logjika";
import { useSesioni } from "@/lib/sesioni";

export default function FushaEMesos() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { sesioni, mysafir } = useSesioni();
  // Vetëm për shenjat "e nisur / e mbarove": pa to lista punon njëlloj, ndaj gabimi s'zë vend këtu.
  const progresi = useLeximin(lexoProgresinMeso, sesioni?.user.id ?? "mysafir", !mysafir);
  const fusha = gjejFushen(id);

  if (!fusha) {
    return (
      <TabScroll>
        <Stack.Screen options={{ title: "" }} />
        <Titulli>Fusha s&apos;u gjet</Titulli>
        <ButoniIVogel teksti="Kthehu te Mëso" onPress={() => router.replace(rrugaMeso("/meso"))} />
      </TabScroll>
    );
  }

  return (
    <TabScroll onRefresh={mysafir ? undefined : progresi.rifresko} refreshing={progresi.rifreskon}>
      <Stack.Screen options={{ title: "" }} />
      <ShiritiPaInternet teksti="Lista është në telefon; për t'i hapur burimet duhet internet" />
      <Titulli>{fusha.emri}</Titulli>
      {seksionetEFushes(fusha.id, KATALOGU).map((s) => (
        <Seksioni key={s.aftesia.id} titulli={s.aftesia.emri}>
          {s.burimet.map((b) => (
            <RreshtiBurimit key={b.id} burimi={b} gjendja={progresi.teDhenat?.get(b.id)} />
          ))}
        </Seksioni>
      ))}
    </TabScroll>
  );
}

function Seksioni({ titulli, children }: { titulli: string; children: React.ReactNode }) {
  return (
    <>
      <T pesha="trashe" madhesia={17} accessibilityRole="header" style={styles.titulli}>
        {titulli}
      </T>
      {children}
    </>
  );
}

const styles = StyleSheet.create({ titulli: { marginTop: 10 } });
