// Lista e ngushtë për një pozitë (bordi 61, PP11): numrat, veprimet e pozitës (ndrysho, mbyll / rihap, shpallja),
// kandidatët anonimë të renditur (renditKandidatet) me filtrat, "Fto" dhe faza e ftesës për secilin.
// Pa verifikim: pozita ndryshohet dhe mbyllet, por kandidatët s'shfaqen (serveri: KRV01).
import { Link, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

import { MesazhiNeQender, ShenimiIPrivatesise, SkeletiIKandidateve, TEKSTI_PA_KANDIDATE } from "@/components/Kandidatet";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import FletaEFteses from "@/components/rolet/FletaEFteses";
import KartaEKandidatit from "@/components/rolet/KartaEKandidatit";
import { FletaEOrganizates, KartaEOrganizates, useOrganizata } from "@/components/rolet/Verifikimi";
import { TabScroll } from "@/components/TabEkrani";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { merrKandidatetEPozites, type KandidatIPozites } from "@/lib/ftesat";
import { MAS_PAK_SE_K, merrNumratEPozitave, type NumratEPozites } from "@/lib/kandidatet";
import { GabimVerifikimi, mbyllPoziten } from "@/lib/organizata";
import { prekja } from "@/lib/prekja";
import { listoPunetEMia, type Puna } from "@/lib/punet";
import { renditKandidatet, type FiltratEKandidateve } from "@/lib/renditja";
import { useTema } from "@/lib/tema";

const FILTRAT: { emri: string; filtrat: FiltratEKandidateve }[] = [
  { emri: "Të gjithë", filtrat: {} },
  { emri: "≥ 80%", filtrat: { minPerqindja: 80 } },
  { emri: "Me intervistë", filtrat: { meIntervisten: true } },
  { emri: "Pa ftesë", filtrat: { paFtese: true } },
];

export default function Pozita() {
  const t = useTema();
  const njofto = useNjoftim();
  const { id } = useLocalSearchParams<{ id: string }>();
  const org = useOrganizata();
  const [puna, setPuna] = useState<Puna | null | undefined>(undefined);
  const [numrat, setNumrat] = useState<NumratEPozites | null>(null);
  const [kandidatet, setKandidatet] = useState<KandidatIPozites[] | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [neVerifikim, setNeVerifikim] = useState(false);
  const [iFiltrit, setIFiltrit] = useState(0);
  const [rifreskim, setRifreskim] = useState(false);
  const [fto, setFto] = useState<KandidatIPozites | null>(null);
  const [fletaOrg, setFletaOrg] = useState(false);

  const ngarko = useCallback(async () => {
    const [p, n, k] = await Promise.allSettled([listoPunetEMia(), merrNumratEPozitave(), merrKandidatetEPozites(id)]);
    if (p.status === "fulfilled") setPuna(p.value.find((x) => x.id === id) ?? null);
    if (n.status === "fulfilled") setNumrat(n.value.get(id) ?? null);
    if (k.status === "fulfilled") {
      setKandidatet(k.value);
      setNeVerifikim(false);
      setGabimi(null);
    } else if (k.reason instanceof GabimVerifikimi) {
      setNeVerifikim(true);
    } else {
      setGabimi(k.reason instanceof Error ? k.reason.message : "S'u lexuan kandidatët");
    }
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );

  const lista = useMemo(() => (kandidatet ? renditKandidatet(kandidatet, FILTRAT[iFiltrit].filtrat) : null), [kandidatet, iFiltrit]);

  function mbyllOseRihap() {
    if (!puna) return;
    const mbyll = puna.aktive;
    Alert.alert(
      mbyll ? "Ta mbyllni pozitën?" : "Ta rihapni pozitën?",
      mbyll
        ? "Kandidatët e rinj s'e shohin më dhe s'mund të ftosh të tjerë. Ftesat e hapura vazhdojnë."
        : "Pozita del sërish te kandidatët dhe mund të ftosh.",
      [
        { text: "Anulo", style: "cancel" },
        {
          text: mbyll ? "Mbyll" : "Rihap",
          style: mbyll ? "destructive" : "default",
          onPress: async () => {
            try {
              await mbyllPoziten(puna.id, mbyll);
              prekja.sukses();
              njofto(mbyll ? "Pozita u mbyll" : "Pozita u rihap", "sukses");
              ngarko();
            } catch (e) {
              prekja.gabim();
              njofto(e instanceof Error ? e.message : "S'u ndryshua", "gabim");
            }
          },
        },
      ],
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: puna?.titulli ?? "" }} />
      <TabScroll
        refreshing={rifreskim}
        onRefresh={async () => {
          setRifreskim(true);
          await ngarko();
          setRifreskim(false);
        }}
      >
        <View style={styles.koka}>
          <T zbehur madhesia={13.5}>
            {puna ? (puna.aktive ? "Pozitë e hapur" : "Pozitë e mbyllur") : "Pozita"}
          </T>
          <T pesha="trashe" madhesia={24} style={styles.titulli}>
            {puna?.titulli ?? " "}
          </T>
          {puna && (
            <T zbehur madhesia={13.5}>
              {puna.kompania}, {puna.qyteti}
            </T>
          )}
        </View>

        {puna === null && <MesazhiNeQender titulli="Pozita s'u gjet" teksti="Ndoshta u fshi, ose s'është e jotja." />}

        {numrat && (
          <Karta style={styles.numrat}>
            <View style={styles.rrjeta}>
              {(
                [
                  ["gati", numrat.gati],
                  ["⭐ të ruajtura", numrat.ruajtur],
                  ['kontrolle "A jam gati?"', numrat.kontrolluan],
                ] as const
              ).map(([emri, vlera]) => (
                <View key={emri} style={styles.numri} accessible accessibilityLabel={`${vlera ?? MAS_PAK_SE_K} ${emri}`}>
                  {vlera === null ? (
                    <T pesha="trashe" madhesia={14} style={styles.qendra}>
                      {MAS_PAK_SE_K}
                    </T>
                  ) : (
                    <T pesha="shumeTrashe" madhesia={24} maxFontSizeMultiplier={1.3}>
                      {vlera}
                    </T>
                  )}
                  <T zbehur madhesia={12} style={styles.qendra}>
                    {emri}
                  </T>
                </View>
              ))}
            </View>
          </Karta>
        )}

        {puna && (
          <View style={styles.veprimet}>
            <Link href={{ pathname: "/organizata/pozitat/ndrysho", params: { id: puna.id } }} asChild>
              <Prekshme accessibilityRole="button" style={StyleSheet.flatten([styles.veprimi, { backgroundColor: t.karta }])}>
                <Ikona emri={{ ios: "pencil", android: "edit" }} madhesia={16} ngjyra={t.zbehur} />
                <T pesha="gjysme" madhesia={14}>
                  Ndrysho
                </T>
              </Prekshme>
            </Link>
            <Prekshme onPress={mbyllOseRihap} accessibilityRole="button" style={[styles.veprimi, { backgroundColor: t.karta }]}>
              <Ikona emri={puna.aktive ? IKONAT.kycja : { ios: "lock.open.fill", android: "lock_open" }} madhesia={16} ngjyra={t.zbehur} />
              <T pesha="gjysme" madhesia={14}>
                {puna.aktive ? "Mbyll" : "Rihap"}
              </T>
            </Prekshme>
            <Link href={`/pune/${puna.id}`} asChild>
              <Prekshme accessibilityRole="button" style={StyleSheet.flatten([styles.veprimi, { backgroundColor: t.karta }])}>
                <Ikona emri={IKONAT.dokumenti} madhesia={16} ngjyra={t.zbehur} />
                <T pesha="gjysme" madhesia={14}>
                  Shpallja
                </T>
              </Prekshme>
            </Link>
          </View>
        )}

        {neVerifikim ? (
          <KartaEOrganizates organizata={org.organizata} lloji="kompani" onNdrysho={() => setFletaOrg(true)} />
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipet}>
              {FILTRAT.map((f, i) => (
                <Prekshme
                  key={f.emri}
                  onPress={() => {
                    prekja.zgjedhje();
                    setIFiltrit(i);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: iFiltrit === i }}
                  style={[styles.chip, { backgroundColor: iFiltrit === i ? t.teksti : t.karta2 }]}
                >
                  <T pesha="gjysme" madhesia={13} ngjyra={iFiltrit === i ? t.sfondi : t.teksti}>
                    {f.emri}
                  </T>
                </Prekshme>
              ))}
            </ScrollView>
            {lista === null ? (
              gabimi ? (
                <MesazhiNeQender titulli="S'u lexuan kandidatët" teksti={gabimi} butoni="Provo përsëri" onPress={ngarko} />
              ) : (
                <SkeletiIKandidateve />
              )
            ) : kandidatet?.length === 0 ? (
              <MesazhiNeQender titulli="Ende asnjë kandidat i dukshëm për këtë pozitë" teksti={TEKSTI_PA_KANDIDATE} />
            ) : lista.length === 0 ? (
              <T zbehur madhesia={14} style={styles.qendra}>
                Asnjë kandidat me këtë filtër.
              </T>
            ) : (
              <View style={styles.lista}>
                {lista.map((k, i) => (
                  <KartaEKandidatit key={k.kodi} kandidati={k} renditja={i + 1} onFto={() => (puna?.aktive ? setFto(k) : mbyllOseRihap())} />
                ))}
              </View>
            )}
          </>
        )}

        <ShenimiIPrivatesise />
      </TabScroll>

      {fto && puna && (
        <FletaEFteses
          punaId={puna.id}
          titulliIPunes={puna.titulli}
          kodi={fto.kodi}
          etiketa={fto.etiketa}
          onMbyll={() => setFto(null)}
          onFtuar={() => {
            setFto(null);
            ngarko();
          }}
        />
      )}
      {fletaOrg && (
        <FletaEOrganizates
          hapur
          lloji="kompani"
          organizata={org.organizata}
          onMbyll={() => setFletaOrg(false)}
          onRuajtur={(o) => {
            org.setOrganizata(o);
            setFletaOrg(false);
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  koka: { gap: 2 },
  titulli: { letterSpacing: -0.5 },
  numrat: { paddingVertical: 14 },
  rrjeta: { flexDirection: "row", gap: 8 },
  numri: { flex: 1, gap: 2, alignItems: "center" },
  qendra: { textAlign: "center" },
  veprimet: { flexDirection: "row", gap: 8 },
  veprimi: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 16, minHeight: 48 },
  chipet: { gap: 8, paddingVertical: 2 },
  chip: { borderRadius: 999, paddingHorizontal: 14, minHeight: 36, justifyContent: "center" },
  lista: { gap: 10 },
});
