// Raporti anonim i kandidatit (bordi, ekrani 63), vetëm me të dhënat që kthen serveri (kandidatet_e_pozites):
// përqindja, çka ka, çka i mungon, intervista praktike, përmbledhja anonime e CV-së. Pa emër, CV, kontakt.
// Veprimi: "Fto" (PP11) ose, kur është ftuar, faza dhe biseda. Emri ndahet vetëm kur kandidati vendos vetë.
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { MesazhiNeQender } from "@/components/Kandidatet";
import { Aftesia, Aftesite, IKONA_MBROJTJA, RreshtMeIkone } from "@/components/rolet/Bordi";
import FletaEFteses from "@/components/rolet/FletaEFteses";
import { pershkrimiICV } from "@/components/rolet/KartaEKandidatit";
import { PortaEVerifikimit } from "@/components/rolet/Verifikimi";
import { Pulsi, Vije } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { Butoni, GatiVogel, IKONAT, Karta, Lista, NumriIGatishmerise, T } from "@/components/ui";
import { merrKandidatetEPozites, type KandidatIPozites } from "@/lib/ftesat";
import { EMRAT_E_KOVAVE } from "@/lib/kandidatet";
import { EMRAT_E_FAZAVE } from "@/lib/pipeline";
import { listoPunetEMia, type Puna } from "@/lib/punet";
import { useRrjeti } from "@/lib/rrjeti";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const IKONA_DERGO = { ios: "paperplane.fill", android: "send" };

export default function RaportiIKandidatit() {
  return (
    <PortaEVerifikimit lloji="kompani">
      <Raporti />
    </PortaEVerifikimit>
  );
}

function Raporti() {
  const t = useTema();
  const router = useRouter();
  const { kodi, puna: punaId } = useLocalSearchParams<{ kodi: string; puna?: string }>();
  const [lista, setLista] = useState<KandidatIPozites[] | null>(null);
  const [puna, setPuna] = useState<Puna | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [rifreskim, setRifreskim] = useState(false);
  const [fto, setFto] = useState(false);

  const ngarko = useCallback(async () => {
    if (!punaId) {
      setGabimi("Hape kandidatin nga lista e një pozite.");
      return;
    }
    try {
      const [k, p] = await Promise.all([merrKandidatetEPozites(punaId), listoPunetEMia()]);
      setLista(k);
      setPuna(p.find((x) => x.id === punaId) ?? null);
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : "S'u lexua raporti");
    }
  }, [punaId]);
  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );
  // Interneti u kthye: rilexon vetë.
  useRrjeti(() => {
    void ngarko();
  });

  // Kodi është për punë (serveri s'e lidh të njëjtin person mes pozitave), prandaj kodi + puna japin një rresht.
  const kandidati = useMemo(() => lista?.find((k) => k.kodi === kodi) ?? null, [lista, kodi]);
  const cv = kandidati ? pershkrimiICV(kandidati) : null;

  return (
    <>
      <Stack.Screen options={{ title: kandidati?.etiketa ?? "" }} />
      <TabScroll
        refreshing={rifreskim}
        onRefresh={async () => {
          setRifreskim(true);
          await ngarko();
          setRifreskim(false);
        }}
      >
        {lista === null ? (
          gabimi ? (
            <MesazhiNeQender titulli="S'u lexua raporti" teksti={gabimi} butoni="Provo përsëri" onPress={ngarko} />
          ) : (
            <Karta>
              <Pulsi>
                <View style={styles.skeleti} accessible accessibilityLabel="Po lexohet raporti">
                  <Vije gjeresia="55%" lartesia={14} />
                  <Vije gjeresia="30%" lartesia={40} rrezja={10} />
                  <Vije gjeresia="100%" lartesia={10} rrezja={5} />
                </View>
              </Pulsi>
            </Karta>
          )
        ) : kandidati === null ? (
          <MesazhiNeQender
            titulli="Ky kandidat s'shfaqet më"
            teksti="Ndoshta e ka fikur dukshmërinë, gatishmëria i ka rënë nën pragun, ose kontrolli i tij është më i vjetër se 90 ditë."
          />
        ) : (
          <>
            {/* Bordi 63: karta me përqindjen e madhe majtas dhe `.rd` djathtas. */}
            <Karta style={styles.koka}>
              <View style={styles.flexGap}>
                <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
                  {kandidati.etiketa} · {puna?.titulli ?? "Pozita"}
                </T>
                <NumriIGatishmerise perqindja={kandidati.perqindja} madhesia={40} />
                <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
                  {`Nga ${kandidati.burimi === "intervista" ? "intervista praktike" : "CV-ja"}, ${EMRAT_E_KOVAVE[kandidati.llogaritur_kur]} · vlerësim i AI-së, jo garanci`}
                </T>
              </View>
              <GatiVogel perqindja={kandidati.perqindja} />
            </Karta>

            <Karta style={styles.grupi}>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} accessibilityRole="header">
                Çka ka për këtë pozitë
              </T>
              {kandidati.ke.length === 0 ? (
                <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>Asnjë aftësi e shënuar.</T>
              ) : (
                <Aftesite>
                  {kandidati.ke.map((a) => (
                    <Aftesia key={a} teksti={a} lloji="ka" />
                  ))}
                </Aftesite>
              )}
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} style={styles.nentitulli} accessibilityRole="header">
                Çka i mungon
              </T>
              {kandidati.mungon.length === 0 ? (
                <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>Asgjë e rëndësishme sipas kontrollit të fundit.</T>
              ) : (
                <Aftesite>
                  {kandidati.mungon.map((a) => (
                    <Aftesia key={a} teksti={a} lloji="mungon" />
                  ))}
                </Aftesite>
              )}
            </Karta>

            {/* Dëshmitë (bordi: lista me ikona të gjelbra kur ka dëshmi). */}
            <Lista>
              <RreshtMeIkone
                ikona={IKONAT.mikrofoni}
                ngjyra={kandidati.intervista_nota !== null ? t.ok : t.zbehur}
                titulli={
                  kandidati.intervista_nota !== null
                    ? `${kandidati.intervista_nr} ${kandidati.intervista_nr === 1 ? "intervistë praktike" : "intervista praktike"} · nota ${kandidati.intervista_nota}`
                    : "Ende pa intervistë praktike"
                }
                nentitulli={
                  kandidati.intervista_nota !== null
                    ? "Nota e fundit me intervistuesin AI për këtë pozitë"
                    : "Kur kandidati praktikon për këtë pozitë, nota shfaqet këtu."
                }
              />
              <RreshtMeIkone
                ndares
                ikona={IKONAT.dokumenti}
                ngjyra={kandidati.cv ? t.ok : t.zbehur}
                titulli={kandidati.cv ? `CV-ja (anonime) · ${kandidati.cv.nota}/100` : "CV-ja (anonime)"}
                nentitulli={cv ?? "Kandidati s'ka ende një CV të analizuar."}
              />
              {kandidati.certifikatat.map((c) => (
                <RreshtMeIkone key={c} ndares ikona={IKONA_MBROJTJA} ngjyra={t.ok} titulli={c} nentitulli="Certifikatë" />
              ))}
            </Lista>
            {kandidati.cv && kandidati.cv.aftesite.length > 0 && (
              <Aftesite>
                {kandidati.cv.aftesite.map((a) => (
                  <Aftesia key={`cv-${a}`} teksti={a} />
                ))}
              </Aftesite>
            )}

            <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
              Nuk e sheh ende: emrin, CV-në, kontaktin. I ndan vetë kandidati pasi ta pranojë ftesën, kur ta zgjedhë.
            </T>

            {kandidati.ftesa_id && kandidati.faza ? (
              <Butoni
                lloji="soft"
                teksti={`Ftesa · ${EMRAT_E_FAZAVE[kandidati.faza]} · Hap bisedën`}
                onPress={() => router.push({ pathname: "/organizata/ftesat/[id]", params: { id: kandidati.ftesa_id as string } })}
              />
            ) : (
              <Butoni
                ikona={IKONA_DERGO}
                teksti={puna?.aktive === false ? "Pozita është e mbyllur" : "Dërgo ftesë"}
                jashtePune={puna?.aktive === false}
                onPress={() => puna?.aktive !== false && setFto(true)}
              />
            )}
          </>
        )}
      </TabScroll>

      {fto && kandidati && puna && (
        <FletaEFteses
          punaId={puna.id}
          titulliIPunes={puna.titulli}
          kodi={kandidati.kodi}
          etiketa={kandidati.etiketa}
          onMbyll={() => setFto(false)}
          onFtuar={() => {
            setFto(false);
            ngarko();
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexGap: { flex: 1, gap: 3 },
  skeleti: { gap: 12 },
  koka: { flexDirection: "row", alignItems: "center", gap: 12 },
  grupi: { gap: 8 },
  nentitulli: { marginTop: 6 },
});
