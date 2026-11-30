// Lista e ngushtë për një pozitë (bordi 61, PP11): numrat, veprimet e pozitës (ndrysho, mbyll / rihap, shpallja),
// kandidatët anonimë të renditur (renditKandidatet) me filtrat, "Fto" dhe faza e ftesës për secilin.
// Pa verifikim: pozita ndryshohet dhe mbyllet, por kandidatët s'shfaqen (serveri: KRV01).
import { Link, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

import { MesazhiNeQender, ShenimiIPrivatesise, SkeletiIKandidateve, TEKSTI_PA_KANDIDATE } from "@/components/Kandidatet";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { ChipGjendjeje, KokaEBordit, NumratTre } from "@/components/rolet/Bordi";
import FletaEFteses from "@/components/rolet/FletaEFteses";
import KartaEKandidatit from "@/components/rolet/KartaEKandidatit";
import { FletaEOrganizates, KartaEOrganizates, useOrganizata } from "@/components/rolet/Verifikimi";
import { TabScroll } from "@/components/TabEkrani";
import { dataEShkurter } from "@/components/GatiPjeset";
import { ChipFiltri, IKONAT, Ikona, T } from "@/components/ui";
import { merrKandidatetEPozites, type KandidatIPozites } from "@/lib/ftesat";
import { merrNumratEPozitave, type NumratEPozites } from "@/lib/kandidatet";
import { GabimVerifikimi, mbyllPoziten } from "@/lib/organizata";
import { prekja } from "@/lib/prekja";
import { listoPunetEMia, type Puna } from "@/lib/punet";
import { renditKandidatet, type FiltratEKandidateve } from "@/lib/renditja";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { hijaELehte, MIN_PREKJA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const IKONA_ORA = { ios: "clock", android: "schedule" };

const FILTRAT: { emri: string; filtrat: FiltratEKandidateve }[] = [
  { emri: "Të gjithë", filtrat: {} },
  { emri: "≥ 80%", filtrat: { minPerqindja: 80 } },
  { emri: "Me intervistë", filtrat: { meIntervisten: true } },
  { emri: "Pa ftesë", filtrat: { paFtese: true } },
];

export default function Pozita() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DetajetEPozites key={id} id={id} />;
}

function DetajetEPozites({ id }: { id: string }) {
  const t = useTema();
  const njofto = useNjoftim();
  const org = useOrganizata();
  const [puna, setPuna] = useState<Puna | null | undefined>(undefined);
  const [numrat, setNumrat] = useState<NumratEPozites | null>(null);
  const [kandidatet, setKandidatet] = useState<KandidatIPozites[] | null>(null);
  const [gabimiIPozites, setGabimiIPozites] = useState<string | null>(null);
  const [gabimiINumrave, setGabimiINumrave] = useState<string | null>(null);
  const leximi = useRef(0);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [neVerifikim, setNeVerifikim] = useState(false);
  const [iFiltrit, setIFiltrit] = useState(0);
  const [rifreskim, setRifreskim] = useState(false);
  const [fto, setFto] = useState<KandidatIPozites | null>(null);
  const [fletaOrg, setFletaOrg] = useState(false);

  const ngarko = useCallback(async () => {
    const radha = ++leximi.current;
    const aktual = () => leximi.current === radha;
    await Promise.all([
      meKohe(listoPunetEMia(), KOHA_E_LEXIMIT).then(
        (punet) => {
          if (!aktual()) return;
          setPuna(punet.find((p) => p.id === id) ?? null);
          setGabimiIPozites(null);
        },
        (e: unknown) => {
          if (aktual()) setGabimiIPozites(e instanceof Error ? e.message : "Provo përsëri për të parë pozitën.");
        },
      ),
      meKohe(merrNumratEPozitave(), KOHA_E_LEXIMIT).then(
        (n) => {
          if (!aktual()) return;
          setNumrat(n.get(id) ?? null);
          setGabimiINumrave(null);
        },
        () => { if (aktual()) setGabimiINumrave("Provo përsëri për të rifreskuar numrat e pozitës."); },
      ),
      meKohe(merrKandidatetEPozites(id), KOHA_E_LEXIMIT).then(
        (k) => {
          if (!aktual()) return;
          setKandidatet(k);
          setNeVerifikim(false);
          setGabimi(null);
        },
        (e: unknown) => {
          if (!aktual()) return;
          setKandidatet(null);
          setNeVerifikim(e instanceof GabimVerifikimi);
          setGabimi(e instanceof Error ? e.message : "S'u lexuan kandidatët.");
        },
      ),
    ]);
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      void ngarko();
      return () => { leximi.current++; };
    }, [ngarko]),
  );

  const lista = useMemo(() => (kandidatet ? renditKandidatet(kandidatet, FILTRAT[iFiltrit].filtrat) : null), [kandidatet, iFiltrit]);

  function mbyllOseRihap() {
    if (!puna) return;
    const mbyll = puna.aktive;
    Alert.alert(
      mbyll ? "Ta mbyllësh pozitën?" : "Ta rihapësh pozitën?",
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
      <Stack.Screen options={{ title: puna?.titulli ?? "Pozita" }} />
      <TabScroll
        refreshing={rifreskim}
        onRefresh={async () => {
          setRifreskim(true);
          await ngarko();
          setRifreskim(false);
        }}
      >
        {/* Bordi 61: "Pozita" e vogël, titulli h-m dhe djathtas afati (ose gjendja kur është e mbyllur). */}
        <KokaEBordit
          mbi={puna ? `Pozita · ${puna.kompania}, ${puna.qyteti}` : "Pozita"}
          titulli={puna?.titulli ?? (gabimiIPozites ? "Pozita" : puna === null ? "Pozita" : "Po lexohet pozita…")}
          madhesia="m"
          djathtas={
            puna && !puna.aktive ? (
              <ChipGjendjeje teksti="E mbyllur" lloji="kujdes" />
            ) : puna?.afati ? (
              <ChipFiltri teksti={dataEShkurter(puna.afati)} ikona={IKONA_ORA} />
            ) : null
          }
        />

        {gabimiIPozites && (
          <MesazhiNeQender
            titulli={puna ? "Po sheh të dhënat e fundit të pozitës" : "S'u lexua pozita"}
            teksti={gabimiIPozites}
            butoni="Provo përsëri"
            onPress={ngarko}
          />
        )}
        {puna === null && !gabimiIPozites && <MesazhiNeQender titulli="Pozita s'u gjet" teksti="Ndoshta u fshi, ose s'është e jotja." />}

        {gabimiINumrave && !neVerifikim && (
          <MesazhiNeQender titulli="S'u lexuan numrat" teksti={gabimiINumrave} butoni="Provo përsëri" onPress={ngarko} />
        )}
        {numrat && (
          // ⭐ dhe kontrollet nën 5 vijnë null nga serveri (k-anonimiteti): "<5", jo numri.
          <NumratTre
            numrat={[
              ["gati", numrat.gati],
              ["⭐ të ruajtura", numrat.ruajtur ?? "<5"],
              ['kontrolle "A jam gati?"', numrat.kontrolluan ?? "<5"],
            ]}
          />
        )}

        {puna && (
          <View style={styles.veprimet}>
            <Link href={{ pathname: "/organizata/pozitat/ndrysho", params: { id: puna.id } }} asChild>
              <Prekshme accessibilityRole="button" style={StyleSheet.flatten([styles.veprimi, { backgroundColor: t.karta, boxShadow: hijaELehte(t) }])}>
                <Ikona emri={{ ios: "pencil", android: "edit" }} madhesia={16} ngjyra={t.zbehur} />
                <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel}>
                  Ndrysho
                </T>
              </Prekshme>
            </Link>
            <Prekshme onPress={mbyllOseRihap} accessibilityRole="button" style={[styles.veprimi, { backgroundColor: t.karta, boxShadow: hijaELehte(t) }]}>
              <Ikona emri={puna.aktive ? IKONAT.kycja : { ios: "lock.open.fill", android: "lock_open" }} madhesia={16} ngjyra={t.zbehur} />
              <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel}>
                {puna.aktive ? "Mbyll" : "Rihap"}
              </T>
            </Prekshme>
            <Link href={`/pune/${puna.id}`} asChild>
              <Prekshme accessibilityRole="button" style={StyleSheet.flatten([styles.veprimi, { backgroundColor: t.karta, boxShadow: hijaELehte(t) }])}>
                <Ikona emri={IKONAT.dokumenti} madhesia={16} ngjyra={t.zbehur} />
                <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel}>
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
                <ChipFiltri
                  key={f.emri}
                  teksti={f.emri}
                  aktiv={iFiltrit === i}
                  numri={kandidatet ? renditKandidatet(kandidatet, f.filtrat).length : undefined}
                  onPress={() => {
                    prekja.zgjedhje();
                    setIFiltrit(i);
                  }}
                />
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
                  <KartaEKandidatit key={k.kodi} kandidati={k} renditja={i + 1} onFto={() => {
                    if (!puna) {
                      njofto("Rilexo pozitën para se të dërgosh ftesën.", "gabim");
                    } else if (puna.aktive) setFto(k);
                    else mbyllOseRihap();
                  }} />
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
  qendra: { textAlign: "center" },
  veprimet: { flexDirection: "row", gap: 8 },
  veprimi: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 999, minHeight: MIN_PREKJA },
  chipet: { gap: 8, paddingVertical: 4, paddingHorizontal: 2 },
  lista: { gap: 10 },
});
