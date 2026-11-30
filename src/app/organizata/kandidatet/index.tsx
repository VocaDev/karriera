// Kandidatët (bordi, ekrani 62): renditja e kandidatëve anonimë për pozitat e mia, si listë e grupuar (`.list.lb`).
// "Të gjitha": çdo kandidaturë (kandidat × pozitë) me titullin e pozitës. Ose një pozitë e vetme.
// Serveri i jep secilës pozitë etiketë tjetër, që i njëjti person të mos lidhet mes pozitave: s'i bashkojmë dot, me qëllim.
// (Kërkimi i talenteve pa shpallje, sipas rolit, s'ekziston: gatishmëria llogaritet gjithmonë për një punë konkrete.)
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import {
  gjendjaEGabimit,
  MesazhiNeQender,
  PA_INTERNET_KANDIDATET,
  ShenimiIPrivatesise,
  SkeletiIKandidateve,
  TEKSTI_PA_KANDIDATE,
  useKandidatet,
} from "@/components/Kandidatet";
import { pershkrimiIKandidatit } from "@/components/KreuIPunedhenesit";
import { Renditja } from "@/components/rolet/Bordi";
import { PortaEVerifikimit } from "@/components/rolet/Verifikimi";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { GradientiSiper } from "@/components/TabEkrani";
import { ChipFiltri, Lista, Rreshti, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { HAPESIRA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const TE_GJITHA = "__te_gjitha__";

// Pa verifikim (PP04) serveri s'kthen kandidatë: porta tregon gjendjen "në verifikim" në vend të listës.
export default function Kandidatet() {
  return (
    <PortaEVerifikimit lloji="kompani">
      <RenditjaEKandidateve />
    </PortaEVerifikimit>
  );
}

function RenditjaEKandidateve() {
  const t = useTema();
  const router = useRouter();
  const te_dhenat = useKandidatet();
  const { punet, kandidatet, numrat, rifreskim, rifresko, titulliIPunes } = te_dhenat;
  const [zgjedhur, setZgjedhur] = useState<string>(TE_GJITHA);

  // Vetëm pozitat që kanë kandidatë, që filtrat të mos çojnë në lista bosh.
  const pozitat = useMemo(
    () => (punet && kandidatet ? punet.filter((p) => kandidatet.some((k) => k.puna_id === p.id)) : []),
    [punet, kandidatet],
  );
  // Pozita e zgjedhur mund të zhduket pas një rifreskimi (u fshi, ose s'ka më kandidatë): atëherë "Të gjitha".
  const filtri = zgjedhur !== TE_GJITHA && pozitat.some((p) => p.id === zgjedhur) ? zgjedhur : TE_GJITHA;

  const rreshtat = useMemo(() => {
    if (!kandidatet) return [];
    if (filtri === TE_GJITHA) {
      return [...kandidatet]
        .sort((a, b) => b.perqindja - a.perqindja)
        .map((kandidati) => ({ kandidati, nentitulli: titulliIPunes(kandidati.puna_id) }));
    }
    return kandidatet.filter((k) => k.puna_id === filtri).map((kandidati) => ({ kandidati, nentitulli: undefined }));
  }, [kandidatet, filtri, titulliIPunes]);

  const gabimi = gjendjaEGabimit(te_dhenat);

  function zgjidh(id: string) {
    if (id === filtri) return;
    prekja.zgjedhje();
    setZgjedhur(id);
  }

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.faqja}
      refreshControl={<RefreshControl refreshing={rifreskim} onRefresh={rifresko} tintColor={t.zbehur} />}
    >
      <GradientiSiper />
      {kandidatet !== null && <ShiritiPaInternet teksti={PA_INTERNET_KANDIDATET.cfare} />}

      {pozitat.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtrat}
          style={styles.filtratJashte}
          accessibilityRole="tablist"
        >
          {[{ id: TE_GJITHA, titulli: "Të gjitha" }, ...pozitat].map((p) => {
            const aktiv = p.id === filtri;
            const sa = p.id === TE_GJITHA ? (kandidatet?.length ?? null) : (numrat?.get(p.id)?.gati ?? null);
            return (
              <ChipFiltri
                key={p.id}
                teksti={p.titulli}
                aktiv={aktiv}
                numri={sa ?? undefined}
                onPress={() => zgjidh(p.id)}
              />
            );
          })}
        </ScrollView>
      )}

      {gabimi ??
        (kandidatet === null ? (
          <SkeletiIKandidateve />
        ) : punet?.length === 0 ? (
          <MesazhiNeQender
            titulli="Renditja nis me një pozitë"
            teksti="Kandidatët renditen gjithmonë për një pozitë konkrete, sipas sa gati janë për të."
            butoni="Shto një pozitë"
            onPress={() => router.push("/pune/shto")}
          />
        ) : rreshtat.length === 0 ? (
          <MesazhiNeQender titulli="Ende asnjë kandidat i dukshëm" teksti={TEKSTI_PA_KANDIDATE} />
        ) : (
          // Bordi 62 (`.list.lb`): renditja, etiketa, "pse"-ja e shkurtër dhe përqindja djathtas.
          <Lista>
            {rreshtat.map(({ kandidati, nentitulli }, i) => {
              const pershkrimi = [nentitulli, pershkrimiIKandidatit(kandidati).replace(/^\d+% · /, "")].filter(Boolean).join(" · ");
              return (
                <Rreshti
                  key={`${kandidati.kodi}-${kandidati.puna_id}`}
                  ndares={i > 0}
                  etiketa={`${i + 1}. ${kandidati.etiketa}, ${kandidati.perqindja} për qind. ${pershkrimi}. Hap raportin anonim`}
                  onPress={() =>
                    router.push({ pathname: "/kandidati/[kodi]", params: { kodi: kandidati.kodi, puna: kandidati.puna_id } })
                  }
                  titulli={
                    <View style={styles.rreshti}>
                      <Renditja nr={i + 1} />
                      <View style={styles.flex}>
                        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                          {kandidati.etiketa.replace("Kandidati ", "")}
                        </T>
                        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} numberOfLines={1}>
                          {pershkrimi}
                        </T>
                      </View>
                    </View>
                  }
                  djathtas={
                    <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} style={styles.numri}>
                      {kandidati.perqindja}
                    </T>
                  }
                />
              );
            })}
          </Lista>
        ))}

      <ShenimiIPrivatesise />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { padding: HAPESIRA.ekrani, gap: 12, paddingBottom: 120 },
  filtratJashte: { marginHorizontal: -HAPESIRA.ekrani },
  filtrat: { paddingHorizontal: HAPESIRA.ekrani, gap: 8, paddingVertical: 4 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12 },
  numri: { fontVariant: ["tabular-nums"] },
});
