// Raporti anonim i kandidatit (bordi, ekrani 63), vetëm me të dhënat që kthen serveri (kandidatet_e_pozites):
// përqindja, çka ka, çka i mungon, intervista praktike, përmbledhja anonime e CV-së. Pa emër, CV, kontakt.
// Veprimi: "Fto" (PP11) ose, kur është ftuar, faza dhe biseda. Emri ndahet vetëm kur kandidati vendos vetë.
import { Link, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { EtiketaEAftesise, MesazhiNeQender } from "@/components/Kandidatet";
import { ButoniKryesor } from "@/components/Forma";
import Prekshme from "@/components/Prekshme";
import FletaEFteses from "@/components/rolet/FletaEFteses";
import { pershkrimiICV } from "@/components/rolet/KartaEKandidatit";
import { PortaEVerifikimit } from "@/components/rolet/Verifikimi";
import { Pulsi, Vije } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { Chip, IKONAT, Ikona, Karta, Progresi, T } from "@/components/ui";
import { merrKandidatetEPozites, type KandidatIPozites } from "@/lib/ftesat";
import { EMRAT_E_KOVAVE } from "@/lib/kandidatet";
import { EMRAT_E_FAZAVE } from "@/lib/pipeline";
import { listoPunetEMia, type Puna } from "@/lib/punet";
import { arsyejaERenditjes } from "@/lib/renditja";
import { useTema } from "@/lib/tema";

export default function RaportiIKandidatit() {
  return (
    <PortaEVerifikimit lloji="kompani">
      <Raporti />
    </PortaEVerifikimit>
  );
}

function Raporti() {
  const t = useTema();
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
            <Karta style={styles.koka}>
              <T zbehur madhesia={13.5}>
                {kandidati.etiketa} · {puna?.titulli ?? "Pozita"}
              </T>
              <View style={styles.perqindja} accessible accessibilityLabel={`${kandidati.perqindja} për qind gati`}>
                <T pesha="shumeTrashe" madhesia={44} maxFontSizeMultiplier={1.2} style={styles.numri}>
                  {kandidati.perqindja}
                </T>
                <T pesha="trashe" madhesia={20} zbehur maxFontSizeMultiplier={1.2}>
                  % gati
                </T>
              </View>
              <Progresi vlera={kandidati.perqindja / 100} />
              <T zbehur madhesia={12.5}>
                {`Vlerësim i AI-së nga ${kandidati.burimi === "intervista" ? "intervista praktike" : "CV-ja"} e kandidatit, ${EMRAT_E_KOVAVE[kandidati.llogaritur_kur]}. Jo garanci.`}
              </T>
              <T zbehur madhesia={12.5}>
                {`Renditja: ${arsyejaERenditjes(kandidati)}.`}
              </T>
            </Karta>

            {kandidati.ftesa_id && kandidati.faza ? (
              <Link href={{ pathname: "/organizata/ftesat/[id]", params: { id: kandidati.ftesa_id } }} asChild>
                <Prekshme accessibilityRole="button" style={StyleSheet.flatten([styles.ftesa, { backgroundColor: t.karta }])}>
                  <Chip teksti={`Ftesa · ${EMRAT_E_FAZAVE[kandidati.faza]}`} aktiv={kandidati.faza === "punesuar"} />
                  <T pesha="gjysme" madhesia={15} style={styles.flex}>
                    Hap bisedën
                  </T>
                  <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
                </Prekshme>
              </Link>
            ) : (
              <ButoniKryesor teksti={puna?.aktive === false ? "Pozita është e mbyllur" : "Fto kandidatin"} joValid={puna?.aktive === false} onPress={() => puna?.aktive !== false && setFto(true)} />
            )}

            <Karta style={styles.grupi}>
              <T pesha="trashe" madhesia={16} accessibilityRole="header">
                Çka ka për këtë pozitë
              </T>
              {kandidati.ke.length === 0 ? (
                <T zbehur madhesia={13.5}>
                  Asnjë aftësi e shënuar.
                </T>
              ) : (
                <View style={styles.aftesite}>
                  {kandidati.ke.map((a) => (
                    <EtiketaEAftesise key={a} teksti={a} ka />
                  ))}
                </View>
              )}
              <T pesha="trashe" madhesia={16} style={styles.nentitulli} accessibilityRole="header">
                Çka i mungon
              </T>
              {kandidati.mungon.length === 0 ? (
                <T zbehur madhesia={13.5}>
                  Asgjë e rëndësishme sipas kontrollit të fundit.
                </T>
              ) : (
                <View style={styles.aftesite}>
                  {kandidati.mungon.map((a) => (
                    <EtiketaEAftesise key={a} teksti={a} ka={false} />
                  ))}
                </View>
              )}
            </Karta>

            <Karta style={styles.rreshti}>
              <Ikona emri={IKONAT.mikrofoni} madhesia={18} ngjyra={kandidati.intervista_nota !== null ? t.theksi : t.zbehur} />
              <View style={styles.flexGap}>
                <T pesha="gjysme" madhesia={15}>
                  {kandidati.intervista_nota !== null
                    ? `Intervista praktike: ${kandidati.intervista_nota}/100`
                    : "Ende pa intervistë praktike për këtë pozitë"}
                </T>
                <T zbehur madhesia={13}>
                  {kandidati.intervista_nota !== null
                    ? `Nota e fundit, nga ${kandidati.intervista_nr} ${kandidati.intervista_nr === 1 ? "intervistë" : "intervista"} me intervistuesin AI për këtë pozitë.`
                    : "Kur kandidati praktikon intervistën për këtë pozitë, nota e fundit shfaqet këtu."}
                </T>
              </View>
            </Karta>

            <Karta style={styles.rreshti}>
              <Ikona emri={IKONAT.dokumenti} madhesia={18} ngjyra={t.zbehur} />
              <View style={styles.flexGap}>
                <T pesha="gjysme" madhesia={15}>
                  CV-ja (anonime)
                </T>
                <T zbehur madhesia={13}>
                  {cv ?? "Kandidati s'ka ende një CV të analizuar."}
                </T>
                {kandidati.cv && kandidati.cv.aftesite.length > 0 && (
                  <View style={styles.aftesite}>
                    {kandidati.cv.aftesite.map((a) => (
                      <EtiketaEAftesise key={`cv-${a}`} teksti={a} ka />
                    ))}
                  </View>
                )}
                {kandidati.certifikatat.length > 0 && (
                  <T zbehur madhesia={13}>
                    {`Certifikata: ${kandidati.certifikatat.join(", ")}`}
                  </T>
                )}
              </View>
            </Karta>

            <Karta style={styles.rreshti}>
              <Ikona emri={IKONAT.kycja} madhesia={18} ngjyra={t.zbehur} />
              <View style={styles.flexGap}>
                <T pesha="gjysme" madhesia={15}>
                  Nuk e sheh: emrin, CV-në, kontaktin
                </T>
                <T zbehur madhesia={13}>
                  Kandidati ka zgjedhur të duket vetëm anonimisht, dhe etiketa e tij është tjetër te çdo pozitë. Pas ftesës bisedoni këtu; emrin dhe kontaktin i ndan vetëm kandidati, kur vetë e zgjedh.
                </T>
              </View>
            </Karta>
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
  koka: { gap: 8 },
  perqindja: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  numri: { letterSpacing: -1 },
  ftesa: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 18, paddingHorizontal: 16, minHeight: 56 },
  grupi: { gap: 8 },
  nentitulli: { marginTop: 6 },
  aftesite: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  rreshti: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
});
