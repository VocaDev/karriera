// C1 · Ftesat dhe bisedat e kërkuesit: "Kërkesat" (ftesa që presin përgjigje) dhe "Bisedat". Ti mbetesh anonim.
import { Stack, useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import KartaENjoftimeve from "@/components/KartaENjoftimeve";
import { MesazhiNeQender } from "@/components/Kandidatet";
import RreshtiIFteses, { oraERreshtit } from "@/components/rolet/RreshtiIFteses";
import VetemKerkuesi from "@/components/rolet/VetemKerkuesi";
import Prekshme from "@/components/Prekshme";
import { KartaSkelet } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { IKONAT, Ikona, T } from "@/components/ui";
import Vizatimi from "@/components/Vizatimi";
import { ftesatEMia, type FtesaIme } from "@/lib/ftesat";
import { GabimPaAktivizim } from "@/lib/organizata";
import { pershkrimiIFazes } from "@/lib/pipeline";
import { prekja } from "@/lib/prekja";
import { useRrjeti } from "@/lib/rrjeti";
import { useTema } from "@/lib/tema";

export default function Ftesat() {
  return (
    <VetemKerkuesi>
      <Stack.Screen options={{ title: "Ftesat dhe bisedat" }} />
      <FtesatEMia />
    </VetemKerkuesi>
  );
}

function FtesatEMia() {
  const t = useTema();
  const router = useRouter();
  const [ftesat, setFtesat] = useState<FtesaIme[] | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [rifreskim, setRifreskim] = useState(false);

  const ngarko = useCallback(async () => {
    try {
      setFtesat(await ftesatEMia());
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof GabimPaAktivizim ? "Ftesat s'janë aktivizuar ende në server." : e instanceof Error ? e.message : "S'u lexuan ftesat");
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );
  useRrjeti(() => {
    ngarko();
  });

  const kerkesat = ftesat?.filter((f) => f.faza === "ftuar" && !f.bllokuar) ?? [];
  const bisedat = ftesat?.filter((f) => !(f.faza === "ftuar" && !f.bllokuar)) ?? [];

  return (
    <TabScroll
      refreshing={rifreskim}
      onRefresh={async () => {
        setRifreskim(true);
        await ngarko();
        setRifreskim(false);
      }}
    >
      <View style={[styles.shiriti, { backgroundColor: t.karta2 }]}>
        <Ikona emri={IKONAT.kycja} madhesia={15} ngjyra={t.zbehur} />
        <T zbehur madhesia={13} style={styles.flex}>
          Kompanitë të shohin si &quot;Kandidati #…&quot;. Emrin dhe kontaktin i ndan vetëm ti, kur të duash.
        </T>
      </View>

      {/* Pas ftesës së parë, një herë: a të njoftojmë kur të shkruan një kompani (leja kërkohet vetëm me prekje). */}
      {ftesat !== null && <KartaENjoftimeve ftesat={ftesat.length} />}

      {ftesat === null ? (
        gabimi ? (
          <MesazhiNeQender titulli="S'u lexuan ftesat" teksti={gabimi} butoni="Provo përsëri" onPress={ngarko} />
        ) : (
          <View style={styles.lista} accessible accessibilityLabel="Po lexohen ftesat">
            <KartaSkelet />
            <KartaSkelet />
          </View>
        )
      ) : ftesat.length === 0 ? (
        // Gjendja bosh (UX #9): vizatimi, çka është ky vend, dhe një veprim. Dukshmëria ndizet te Profili.
        <View style={styles.bosh}>
          <Vizatimi lloji="ftesat" />
          <T pesha="trashe" madhesia={16} style={styles.qendroj}>
            Kur një kompani e verifikuar të fton, e sheh këtu. Ti mbetesh anonim.
          </T>
          <T zbehur madhesia={14} style={styles.qendroj}>
            Kompanitë të gjejnë vetëm kur e lejon te Profili: &quot;Lejo punëdhënësit të më shohin anonimisht&quot;.
          </T>
          <Prekshme
            accessibilityRole="button"
            accessibilityHint="Hap Profilin, ku e ndez dukshmërinë"
            onPress={() => {
              prekja.zgjedhje();
              router.push("/profili" as Href);
            }}
            style={[styles.butoni, { backgroundColor: t.teksti }]}
          >
            <T pesha="trashe" madhesia={15} ngjyra={t.sfondi}>
              Lejo kompanitë të më gjejnë
            </T>
          </Prekshme>
        </View>
      ) : (
        <>
          {kerkesat.length > 0 && (
            <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
              Kërkesat ({kerkesat.length})
            </T>
          )}
          {kerkesat.map((f) => (
            <RreshtiIFteses
              key={f.id}
              href={{ pathname: "/ftesat/[id]", params: { id: f.id } }}
              titulli={`${f.kompania}${f.kompania_verifikuar ? " ✓" : ""}`}
              nentitulli={`${f.titulli} · ${f.lloji === "apliko" ? "ftesë për të aplikuar" : "ftesë për bisedë"}`}
              faza={f.faza}
              ora={oraERreshtit(f.mesazhi_fundit_me)}
              tePalexuara={f.te_palexuara}
              inicialetNga={f.kompania}
            />
          ))}
          {bisedat.length > 0 && (
            <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
              Bisedat
            </T>
          )}
          {bisedat.map((f) => (
            <RreshtiIFteses
              key={f.id}
              href={{ pathname: "/ftesat/[id]", params: { id: f.id } }}
              titulli={`${f.kompania}${f.kompania_verifikuar ? " ✓" : ""}`}
              nentitulli={f.mesazhi_fundit ? `${f.titulli} · ${f.mesazhi_fundit}` : f.titulli}
              faza={f.faza}
              mbyllur={f.bllokuar ? "Mbyllur" : f.faza === "refuzuar" ? pershkrimiIFazes("refuzuar", "kandidati", f.refuzoi) : null}
              ora={oraERreshtit(f.mesazhi_fundit_me)}
              tePalexuara={f.te_palexuara}
              inicialetNga={f.kompania}
            />
          ))}
        </>
      )}
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shiriti: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, padding: 12 },
  lista: { gap: 10 },
  bosh: { alignItems: "center", gap: 8, paddingTop: 24, paddingHorizontal: 8 },
  qendroj: { textAlign: "center" },
  butoni: { marginTop: 8, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 26, minHeight: 44, justifyContent: "center" },
  grupi: { paddingHorizontal: 6, marginTop: 6 },
});
