// PP15 · Paneli i qendrës së karrierës (bordi 97–98, 100): gatishmëria e studentëve që e ndanë vetë, e grumbulluar.
// Kohortat (fusha, viti) dhe çdo numër vetëm me ≥ 5 studentë; përndryshe "më pak se 5". Veprimet: raporti PDF/CSV,
// rekomando një burim nga Mëso për kohortën, fto studentët. Portokallia vetëm për gatishmërinë (progresi).
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Alert, ScrollView, Share, StyleSheet, View } from "react-native";

import { MesazhiNeQender } from "@/components/Kandidatet";
import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import Fleta from "@/components/rolet/Fleta";
import { useOrganizata } from "@/components/rolet/Verifikimi";
import { KartaSkelet } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import {
  fshiRekomandimin,
  merrPanelin,
  rekomandimetEQendres,
  rekomandoKohortes,
  type Rekomandimi,
} from "@/lib/qendra";
import {
  csvIPanelit,
  dataEJaves,
  EMRAT_E_FUSHAVE,
  EMRAT_E_VITEVE,
  htmlIPanelit,
  NEN_K,
  numriOseNenK,
  paneliPerKohorten,
  type Fusha as FushaE,
  type Paneli,
} from "@/lib/raporti-qendres";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { MIN_PREKJA, useTema } from "@/lib/tema";

const celesiIKohortes = (fusha: FushaE | null, viti: number | null) => JSON.stringify([fusha, viti]);

type Prefill = { aftesia: string | null; kategoria: FushaE | null };

export default function PaneliIQendres() {
  const t = useTema();
  const njofto = useNjoftim();
  const { organizata } = useOrganizata();
  const [zgjedhja, setZgjedhja] = useState<{ fusha: FushaE | null; viti: number | null }>({ fusha: null, viti: null });
  const { fusha, viti } = zgjedhja;
  const [pergjigjja, setPergjigjja] = useState<{ kohorta: string; paneli: Paneli } | null>(null);
  const [grupet, setGrupet] = useState<Paneli["grupet"] | null>(null);
  const [rekomandimet, setRekomandimet] = useState<Rekomandimi[]>([]);
  const [gabimi, setGabimi] = useState<{ kohorta: string; mesazhi: string } | null>(null);
  const [gabimiIRekomandimeve, setGabimiIRekomandimeve] = useState(false);
  const [rifreskim, setRifreskim] = useState(false);
  const [rekomando, setRekomando] = useState<Prefill | null>(null);
  const [dukeEksportuar, setDukeEksportuar] = useState<"pdf" | "csv" | null>(null);

  const celesi = celesiIKohortes(fusha, viti);
  const celesiAktual = useRef(celesi);
  const radhaEPanelit = useRef(0);
  const radhaERekomandimeve = useRef(0);
  const eksporti = useRef(false);
  const paneli = paneliPerKohorten(pergjigjja, celesi);

  function zgjidhKohorten(fushaRe: FushaE | null, vitiRi: number | null) {
    const iRi = celesiIKohortes(fushaRe, vitiRi);
    if (iRi === celesiAktual.current) return;
    celesiAktual.current = iRi;
    radhaEPanelit.current++;
    setPergjigjja(null);
    setGabimi(null);
    setZgjedhja({ fusha: fushaRe, viti: vitiRi });
  }

  const ngarko = useCallback(async () => {
    const radha = ++radhaEPanelit.current;
    const aktual = () => radhaEPanelit.current === radha && celesiAktual.current === celesi;
    try {
      const p = await meKohe(merrPanelin(zgjedhja.fusha, zgjedhja.viti), KOHA_E_LEXIMIT);
      if (!aktual()) return;
      setPergjigjja({ kohorta: celesi, paneli: p });
      setGrupet(p.grupet);
      setGabimi(null);
    } catch (e) {
      if (aktual()) setGabimi({ kohorta: celesi, mesazhi: e instanceof Error ? e.message : "S'u lexua paneli." });
    }
  }, [celesi, zgjedhja]);

  const ngarkoRekomandimet = useCallback(async () => {
    const radha = ++radhaERekomandimeve.current;
    try {
      const r = await meKohe(rekomandimetEQendres(), KOHA_E_LEXIMIT);
      if (radha !== radhaERekomandimeve.current) return;
      setRekomandimet(r);
      setGabimiIRekomandimeve(false);
    } catch {
      if (radha === radhaERekomandimeve.current) setGabimiIRekomandimeve(true);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void ngarko();
    return () => { radhaEPanelit.current++; };
  }, [ngarko]));

  useFocusEffect(useCallback(() => {
    void ngarkoRekomandimet();
    return () => { radhaERekomandimeve.current++; };
  }, [ngarkoRekomandimet]));

  const kohorta = [fusha ? EMRAT_E_FUSHAVE[fusha] : "Të gjithë studentët", viti ? EMRAT_E_VITEVE[viti] : null].filter(Boolean).join(" · ");
  const meta = { qendra: organizata?.emri ?? "Qendra e karrierës", kohorta, data: new Date().toLocaleDateString("sq-AL") };

  async function eksporto(lloji: "pdf" | "csv") {
    if (!paneli || celesiAktual.current !== celesi || eksporti.current) return;
    eksporti.current = true;
    setDukeEksportuar(lloji);
    try {
      if (lloji === "pdf") {
        const f = await Print.printToFileAsync({ html: htmlIPanelit(paneli, meta) });
        await Sharing.shareAsync(f.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: "Raporti i qendrës" });
      } else {
        const f = new File(Paths.cache, `raporti-qendres-${Date.now()}.csv`);
        f.create({ overwrite: true });
        await f.write(csvIPanelit(paneli, meta));
        await Sharing.shareAsync(f.uri, { mimeType: "text/csv", UTI: "public.comma-separated-values-text", dialogTitle: "Raporti i qendrës" });
      }
    } catch {
      prekja.gabim();
      njofto("Raporti s'u krijua. Provo përsëri.", "gabim");
    } finally {
      eksporti.current = false;
      setDukeEksportuar(null);
    }
  }

  function ftoStudentet() {
    Share.share({
      message: `${meta.qendra} në Karriera: shih sa gati je për një punë konkrete dhe praktiko intervistën. Pas regjistrimit: Profili → Qendra e karrierës → zgjidh "${meta.qendra}". Qendra sheh vetëm numra të grumbulluar, kurrë emrin tënd.`,
    }).catch(() => {});
  }

  return (
    <>
      <TabScroll
        refreshing={rifreskim}
        onRefresh={async () => {
          setRifreskim(true);
          await Promise.all([ngarko(), ngarkoRekomandimet()]);
          setRifreskim(false);
        }}
      >
        {organizata && (
          <T zbehur madhesia={14}>
            {[organizata.emri, organizata.universiteti].filter(Boolean).join(" · ")}
          </T>
        )}

        {grupet && (
          <View style={styles.filtrat}>
            <Chipet
              zgjedhur={fusha}
              opsionet={[{ v: null, emri: "Të gjitha fushat" }, ...grupet.fushat.map((g) => ({ v: g.fusha, emri: `${EMRAT_E_FUSHAVE[g.fusha]} ${g.n}` }))]}
              onZgjedh={(v) => zgjidhKohorten(v, null)}
            />
            {grupet.vitet.length > 0 && (
              <Chipet
                zgjedhur={viti}
                opsionet={[{ v: null, emri: "Çdo vit" }, ...grupet.vitet.map((g) => ({ v: g.viti, emri: `${EMRAT_E_VITEVE[g.viti] ?? g.viti} ${g.n}` }))]}
                onZgjedh={(v) => zgjidhKohorten(fusha, v)}
              />
            )}
          </View>
        )}

        {paneli === null ? (
          gabimi?.kohorta === celesi ? (
            <MesazhiNeQender titulli="S'u lexua paneli" teksti={gabimi.mesazhi} butoni="Provo përsëri" onPress={ngarko} />
          ) : (
            <>
              <KartaSkelet />
              <KartaSkelet />
            </>
          )
        ) : !paneli.mjaft ? (
          <Karta style={styles.karta}>
            <T pesha="trashe" madhesia={17}>
              {fusha || viti ? "Kjo kohortë ka më pak se 5 studentë" : "Ende më pak se 5 studentë"}
            </T>
            <T zbehur madhesia={14}>
              Numërohen vetëm studentët që e ndanë vetë gatishmërinë, dhe vetëm kur fusha dhe viti i tyre kanë të paktën 5 studentë, që askush të mos dallohet (as duke krahasuar kohorta). Fto studentët ta zgjedhin qendrën te Profili.
            </T>
            <ButoniKryesor teksti="Fto studentët" onPress={ftoStudentet} />
          </Karta>
        ) : (
          <>
            <KartaEGatishmerise paneli={paneli} />
            <KartaETrendit paneli={paneli} />
            <KartaEMungesave paneli={paneli} onRekomando={(m) => setRekomando(m)} />
            <KartaEIntervistave paneli={paneli} />
          </>
        )}

        {paneli && <KartaEPuneve paneli={paneli} />}

        {paneli && (
          <Karta style={styles.karta}>
            <T pesha="trashe" madhesia={16} accessibilityRole="header">
              Veprimet
            </T>
            <View style={styles.butonat}>
              <ButoniDyte teksti="Raporti PDF" ikona={IKONAT.dokumenti} duke={dukeEksportuar === "pdf"} onPress={() => eksporto("pdf")} />
              <ButoniDyte teksti="Raporti CSV" ikona={IKONAT.grafiku} duke={dukeEksportuar === "csv"} onPress={() => eksporto("csv")} />
            </View>
            <View style={styles.butonat}>
              <ButoniDyte teksti="Rekomando" ikona={IKONAT.ylli} onPress={() => setRekomando({ aftesia: null, kategoria: fusha })} />
              <ButoniDyte teksti="Fto studentët" ikona={IKONAT.shkolla} onPress={ftoStudentet} />
            </View>
            <T zbehur madhesia={12.5}>
              Raporti ka vetëm numra të grumbulluar ({`grupet nën 5: "${NEN_K}"`}), për grupin që ke zgjedhur: {kohorta}.
            </T>
          </Karta>
        )}

        {gabimiIRekomandimeve && (
          <MesazhiNeQender titulli="S'u lexuan rekomandimet" teksti="Provo përsëri për të parë rekomandimet e dërguara." butoni="Provo përsëri" onPress={ngarkoRekomandimet} />
        )}
        {rekomandimet.length > 0 && (
          <>
            <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
              Rekomandimet e dërguara
            </T>
            {rekomandimet.map((r) => (
              <Karta key={r.id} style={styles.rek}>
                <View style={styles.rreshti}>
                  <View style={styles.flex}>
                    <T pesha="gjysme" madhesia={15}>
                      {r.titulli}
                    </T>
                    <T zbehur madhesia={12.5}>
                      {[r.fusha ? EMRAT_E_FUSHAVE[r.fusha] : "Të gjithë", r.viti ? EMRAT_E_VITEVE[r.viti] : null, r.aftesia]
                        .filter(Boolean)
                        .join(" · ")}
                    </T>
                  </View>
                  <Prekshme
                    accessibilityRole="button"
                    accessibilityLabel={`Fshi rekomandimin ${r.titulli}`}
                    hitSlop={8}
                    style={styles.fshi}
                    onPress={() =>
                      Alert.alert("Ta fshini rekomandimin?", "Studentët s'e shohin më.", [
                        { text: "Anulo", style: "cancel" },
                        {
                          text: "Fshi",
                          style: "destructive",
                          onPress: async () => {
                            try {
                              await fshiRekomandimin(r.id);
                              void ngarkoRekomandimet();
                            } catch {
                              njofto("Rekomandimi s’u fshi. Provo përsëri.", "gabim");
                            }
                          },
                        },
                      ])
                    }
                  >
                    <Ikona emri={IKONAT.kosha} madhesia={17} ngjyra={t.zbehur} />
                  </Prekshme>
                </View>
              </Karta>
            ))}
          </>
        )}
      </TabScroll>

      {rekomando && (
        <FletaERekomandimit
          prefill={rekomando}
          fusha={fusha}
          viti={viti}
          kohorta={kohorta}
          onMbyll={() => setRekomando(null)}
          onDerguar={() => {
            setRekomando(null);
            prekja.sukses();
            njofto("Rekomandimi u dërgua", "sukses");
            void ngarkoRekomandimet();
          }}
        />
      )}
    </>
  );
}

function Chipet<V extends string | number | null>({
  zgjedhur,
  opsionet,
  onZgjedh,
}: {
  zgjedhur: V;
  opsionet: { v: V; emri: string }[];
  onZgjedh: (v: V) => void;
}) {
  const t = useTema();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipet}>
      {opsionet.map((o) => {
        const aktiv = o.v === zgjedhur;
        return (
          <Prekshme
            key={String(o.v)}
            onPress={() => {
              prekja.zgjedhje();
              onZgjedh(o.v);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: aktiv }}
            style={[styles.chip, { backgroundColor: aktiv ? t.teksti : t.karta2 }]}
          >
            <T pesha="gjysme" madhesia={13} ngjyra={aktiv ? t.sfondi : t.teksti}>
              {o.emri}
            </T>
          </Prekshme>
        );
      })}
    </ScrollView>
  );
}

function ButoniDyte({ teksti, ikona, duke, onPress }: { teksti: string; ikona: { ios: string; android: string }; duke?: boolean; onPress: () => void }) {
  const t = useTema();
  return (
    <Prekshme
      onPress={onPress}
      disabled={duke}
      accessibilityRole="button"
      accessibilityState={{ busy: duke }}
      style={[styles.dyte, { backgroundColor: t.karta2, opacity: duke ? 0.5 : 1 }]}
    >
      <Ikona emri={ikona} madhesia={16} ngjyra={t.zbehur} />
      <T pesha="gjysme" madhesia={14}>
        {duke ? "Po krijohet…" : teksti}
      </T>
    </Prekshme>
  );
}

function KartaEGatishmerise({ paneli }: { paneli: Paneli }) {
  const t = useTema();
  const g = paneli.gatishmeria;
  const maks = Math.max(1, ...(g?.shperndarja ?? []).map((s) => s.n ?? 0));
  return (
    <Karta style={styles.karta}>
      <T pesha="trashe" madhesia={16} accessibilityRole="header">
        Gatishmëria
      </T>
      <View style={styles.rreshti}>
        <View accessible accessibilityLabel={g?.mesatarja != null ? `Mesatarja ${g.mesatarja} për qind` : "Mesatarja: më pak se 5 studentë"}>
          <T pesha="shumeTrashe" madhesia={40} ngjyra={t.theksi} maxFontSizeMultiplier={1.2}>
            {g?.mesatarja != null ? `${g.mesatarja}%` : "–"}
          </T>
        </View>
        <T zbehur madhesia={13} style={styles.flex}>
          {`mesatarja e ${numriOseNenK(g?.me_kontroll)} studentëve me kontroll "A jam gati?" (90 ditë), nga ${numriOseNenK(paneli.studentet)} në kohortë. Për secilin: puna për të cilën është më gati.`}
        </T>
      </View>
      {(g?.shperndarja ?? []).map((s) => (
        <View key={s.kova} style={styles.shirit} accessible accessibilityLabel={`${s.kova} për qind: ${numriOseNenK(s.n)} studentë`}>
          <T madhesia={13} style={styles.etiketaEShiritit}>
            {s.kova}%
          </T>
          <View style={[styles.gjurma, { backgroundColor: t.karta2 }]}>
            {s.n !== null && s.n > 0 && <View style={[styles.mbushja, { width: `${(s.n / maks) * 100}%`, backgroundColor: t.theksi }]} />}
          </View>
          <T pesha="gjysme" madhesia={13} style={styles.numriIShiritit}>
            {s.n === null ? "<5" : s.n}
          </T>
        </View>
      ))}
      <T zbehur madhesia={12}>
        Vlerësim i AI-së nga CV-ja ose intervista praktike, jo garanci punësimi. Studentët në grupe (fushë + vit) me më pak se 5 s&apos;numërohen; një numër fshihet edhe kur do të tregonte një grup të vogël me zbritje.
      </T>
    </Karta>
  );
}

function KartaETrendit({ paneli }: { paneli: Paneli }) {
  const t = useTema();
  if (paneli.trendi.length === 0) return null;
  return (
    <Karta style={styles.karta}>
      <T pesha="trashe" madhesia={16} accessibilityRole="header">
        Si ndryshon, javë pas jave
      </T>
      <View style={styles.trendi}>
        {paneli.trendi.map((w) => (
          <View key={w.java} style={styles.kolona} accessible accessibilityLabel={`Java ${dataEJaves(w.java)}: ${w.mesatarja != null ? `${w.mesatarja} për qind` : "më pak se 5 studentë"}`}>
            <View style={[styles.gjurmaVertikale, { backgroundColor: t.karta2 }]}>
              {w.mesatarja != null && <View style={[styles.mbushjaVertikale, { height: `${w.mesatarja}%`, backgroundColor: t.theksi }]} />}
            </View>
            <T zbehur madhesia={12} numberOfLines={1}>
              {dataEJaves(w.java)}
            </T>
          </View>
        ))}
      </View>
      <T zbehur madhesia={12}>Mesatarja e kontrolleve të bëra atë javë; javët me më pak se 5 studentë mbeten bosh.</T>
    </Karta>
  );
}

function KartaEMungesave({ paneli, onRekomando }: { paneli: Paneli; onRekomando: (p: Prefill) => void }) {
  const t = useTema();
  return (
    <Karta style={styles.karta}>
      <T pesha="trashe" madhesia={16} accessibilityRole="header">
        Çka u mungon më shpesh
      </T>
      {paneli.mungesat.length === 0 ? (
        <T zbehur madhesia={13.5}>
          Asnjë aftësi s&apos;mungon te 5 ose më shumë studentë të kësaj kohorte.
        </T>
      ) : (
        paneli.mungesat.map((m) => (
          <View key={m.aftesia} style={styles.rreshti}>
            <View style={styles.flex}>
              <T pesha="gjysme" madhesia={15}>
                {m.aftesia}
              </T>
              <T zbehur madhesia={12.5}>
                {`${m.studente} studentë · ${EMRAT_E_FUSHAVE[m.kategoria]}`}
              </T>
            </View>
            <Prekshme
              onPress={() => onRekomando({ aftesia: m.aftesia, kategoria: m.kategoria })}
              accessibilityRole="button"
              accessibilityLabel={`Rekomando një burim për ${m.aftesia}`}
              style={[styles.rekomando, { backgroundColor: t.karta2 }]}
            >
              <T pesha="gjysme" madhesia={13}>
                Rekomando
              </T>
            </Prekshme>
          </View>
        ))
      )}
    </Karta>
  );
}

function KartaEIntervistave({ paneli }: { paneli: Paneli }) {
  const t = useTema();
  const iv = paneli.intervistat;
  if (!iv) return null;
  const maks = Math.max(1, ...iv.javet.map((w) => w.intervista ?? 0));
  return (
    <Karta style={styles.karta}>
      <T pesha="trashe" madhesia={16} accessibilityRole="header">
        Praktika e intervistës
      </T>
      <View style={styles.rrjeta}>
        {(
          [
            ["intervista (30 ditë)", iv.dite30?.intervista],
            ["studentë praktikuan", iv.dite30?.studente],
            ["nota mesatare", iv.dite30?.nota],
          ] as const
        ).map(([emri, v]) => (
          <View key={emri} style={styles.numri} accessible accessibilityLabel={`${numriOseNenK(v)} ${emri}`}>
            <T pesha="shumeTrashe" madhesia={v == null ? 13 : 22} maxFontSizeMultiplier={1.3}>
              {numriOseNenK(v)}
            </T>
            <T zbehur madhesia={12} style={styles.qender}>
              {emri}
            </T>
          </View>
        ))}
      </View>
      {iv.javet.length > 0 && (
        <View style={styles.trendi}>
          {iv.javet.map((w) => (
            <View key={w.java} style={styles.kolona} accessible accessibilityLabel={`Java ${dataEJaves(w.java)}: ${numriOseNenK(w.intervista)} intervista`}>
              <View style={[styles.gjurmaVertikale, { backgroundColor: t.karta2 }]}>
                {w.intervista != null && <View style={[styles.mbushjaVertikale, { height: `${(w.intervista / maks) * 100}%`, backgroundColor: t.teksti }]} />}
              </View>
              <T zbehur madhesia={12} numberOfLines={1}>
                {dataEJaves(w.java)}
              </T>
            </View>
          ))}
        </View>
      )}
    </Karta>
  );
}

function KartaEPuneve({ paneli }: { paneli: Paneli }) {
  return (
    <Karta style={styles.karta}>
      <T pesha="trashe" madhesia={16} accessibilityRole="header">
        Punët sipas fushës (60 ditë)
      </T>
      {paneli.punet_sipas_fushes.length === 0 ? (
        <T zbehur madhesia={13.5}>
          Ende s&apos;ka punë aktive.
        </T>
      ) : (
        paneli.punet_sipas_fushes.slice(0, 8).map((f) => (
          <View key={f.kategoria} style={styles.rreshti} accessible accessibilityLabel={`${EMRAT_E_FUSHAVE[f.kategoria]}: ${f.punet} punë, ${numriOseNenK(f.studentet)} studentë`}>
            <T madhesia={14} style={styles.flex}>
              {EMRAT_E_FUSHAVE[f.kategoria]}
            </T>
            <T pesha="gjysme" madhesia={14}>
              {f.punet} punë
            </T>
            <T zbehur madhesia={12.5} style={styles.studentet}>
              {f.studentet === null ? "<5 stud." : `${f.studentet} stud.`}
            </T>
          </View>
        ))
      )}
      <T zbehur madhesia={12}>Shpalljet publike aktive në Karriera; studentët = sa nga qendra jote janë në atë fushë.</T>
    </Karta>
  );
}

function FletaERekomandimit({
  prefill,
  fusha,
  viti,
  kohorta,
  onMbyll,
  onDerguar,
}: {
  prefill: Prefill;
  fusha: FushaE | null;
  viti: number | null;
  kohorta: string;
  onMbyll: () => void;
  onDerguar: () => void;
}) {
  const [titulli, setTitulli] = useState(prefill.aftesia ? `Mëso: ${prefill.aftesia}` : "");
  const [teksti, setTeksti] = useState(
    prefill.aftesia ? `Shumë nga ju e keni "${prefill.aftesia}" si mungesë te "A jam gati?". Hapni Mëso dhe nisni me këtë temë këtë javë.` : "",
  );
  const [duke, setDuke] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const valid = titulli.trim().length >= 3;

  async function dergo() {
    if (!valid) {
      prekja.gabim();
      return;
    }
    setDuke(true);
    try {
      await rekomandoKohortes({ fusha, viti, titulli: titulli.trim(), teksti, aftesia: prefill.aftesia, kategoria: prefill.kategoria ?? fusha });
      onDerguar();
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : "S'u dërgua");
    } finally {
      setDuke(false);
    }
  }

  return (
    <Fleta
      hapur
      titulli="Rekomando kohortës"
      nentitulli={`E shohin studentët e kohortës: ${kohorta}`}
      onMbyll={onMbyll}
      poshte={<ButoniKryesor teksti="Dërgo rekomandimin" duke_punuar={duke} joValid={!valid} onPress={dergo} />}
    >
      <Etiketa>Titulli</Etiketa>
      <Fusha value={titulli} onChangeText={setTitulli} maxLength={120} placeholder="p.sh. Mëso: Testimi për fillestarë" />
      <Udhezimi shfaq={!valid && titulli.length > 0}>Titulli ka të paktën 3 shkronja.</Udhezimi>
      <Etiketa>Mesazhi (opsional)</Etiketa>
      <Fusha value={teksti} onChangeText={setTeksti} multiline maxLength={500} style={styles.gjate} />
      {prefill.kategoria && (
        <T zbehur madhesia={13}>
          {`Lidhet me fushën e Mësos: ${EMRAT_E_FUSHAVE[prefill.kategoria]}.`}
        </T>
      )}
      {gabimi ? <Udhezimi shfaq>{gabimi}</Udhezimi> : null}
    </Fleta>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  karta: { gap: 10 },
  filtrat: { gap: 8 },
  chipet: { gap: 8, paddingVertical: 2 },
  chip: { borderRadius: 999, paddingHorizontal: 14, minHeight: MIN_PREKJA, minWidth: MIN_PREKJA, justifyContent: "center" },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12 },
  shirit: { flexDirection: "row", alignItems: "center", gap: 10 },
  etiketaEShiritit: { width: 58 },
  gjurma: { flex: 1, height: 10, borderRadius: 5, overflow: "hidden" },
  mbushja: { height: 10, borderRadius: 5 },
  numriIShiritit: { width: 30, textAlign: "right" },
  trendi: { flexDirection: "row", alignItems: "flex-end", gap: 4, height: 110 },
  kolona: { flex: 1, alignItems: "center", gap: 4, height: "100%" },
  gjurmaVertikale: { flex: 1, width: "70%", borderRadius: 4, overflow: "hidden", justifyContent: "flex-end" },
  mbushjaVertikale: { width: "100%", borderRadius: 4 },
  rrjeta: { flexDirection: "row", gap: 8 },
  numri: { flex: 1, alignItems: "center", gap: 2 },
  qender: { textAlign: "center" },
  rekomando: { borderRadius: 999, paddingHorizontal: 14, minHeight: 36, justifyContent: "center" },
  studentet: { width: 64, textAlign: "right" },
  butonat: { flexDirection: "row", gap: 8 },
  dyte: { flex: 1, flexDirection: "row", gap: 6, borderRadius: 16, minHeight: 48, alignItems: "center", justifyContent: "center" },
  grupi: { paddingHorizontal: 6, marginTop: 6 },
  rek: { gap: 4 },
  fshi: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  gjate: { minHeight: 110, textAlignVertical: "top" },
});
