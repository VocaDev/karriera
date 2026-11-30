// PP15 · Paneli i qendrës së karrierës (bordi 97–98, 100): gatishmëria e studentëve që e ndanë vetë, e grumbulluar.
// Kohortat (fusha, viti) dhe çdo numër vetëm me ≥ 5 studentë; përndryshe "më pak se 5". Veprimet: raporti PDF/CSV,
// rekomando një burim nga Mëso për kohortën, fto studentët. Portokallia vetëm për gatishmërinë (progresi).
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Alert, ScrollView, Share, StyleSheet, View } from "react-native";

import { MesazhiNeQender } from "@/components/Kandidatet";
import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { ChipGjendjeje, KartaEVeprimit, KokaEBordit, NumratTre, ShiritiMeVlere } from "@/components/rolet/Bordi";
import Fleta from "@/components/rolet/Fleta";
import { useOrganizata } from "@/components/rolet/Verifikimi";
import { KartaSkelet } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { Butoni, ChipFiltri, IKONAT, Ikona, Karta, Lista, NumriIGatishmerise, Rreshti, T } from "@/components/ui";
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
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const celesiIKohortes = (fusha: FushaE | null, viti: number | null) => JSON.stringify([fusha, viti]);

type Prefill = { aftesia: string | null; kategoria: FushaE | null };

export default function PaneliIQendres() {
  const t = useTema();
  const njofto = useNjoftim();
  const router = useRouter();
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
        {/* Bordi 97: "Qendra e karrierës" e vogël, emri si titull dhe chip-i i gjendjes. */}
        <KokaEBordit
          mbi={organizata?.universiteti ? `Qendra e karrierës · ${organizata.universiteti}` : "Qendra e karrierës"}
          titulli={organizata?.emri ?? "Qendra e karrierës"}
          djathtas={<ChipGjendjeje teksti="E verifikuar" />}
        />
        {paneli?.mjaft && (
          <NumratTre
            numrat={[
              ["studentë (grupe ≥ 5)", paneli.studentet],
              ["gatishmëria mes.", paneli.gatishmeria?.mesatarja != null ? `${paneli.gatishmeria.mesatarja}%` : "<5"],
              ["intervista (30 ditë)", paneli.intervistat?.dite30?.intervista ?? "<5"],
            ]}
          />
        )}
        <KartaEVeprimit
          href="/pune/shto"
          ikona={IKONAT.canta}
          titulli="Posto praktikë ose thirrje"
          nentitulli="Shfaqet te Punët e studentëve, me afatin dhe aftësitë."
        />

        {grupet && (
          <View style={styles.filtrat}>
            <Chipet
              zgjedhur={fusha}
              opsionet={[{ v: null, emri: "Të gjitha fushat" }, ...grupet.fushat.map((g) => ({ v: g.fusha, emri: EMRAT_E_FUSHAVE[g.fusha], n: g.n }))]}
              onZgjedh={(v) => zgjidhKohorten(v, null)}
            />
            {grupet.vitet.length > 0 && (
              <Chipet
                zgjedhur={viti}
                opsionet={[{ v: null, emri: "Çdo vit" }, ...grupet.vitet.map((g) => ({ v: g.viti, emri: EMRAT_E_VITEVE[g.viti] ?? String(g.viti), n: g.n }))]}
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
            <Butoni teksti="Fto studentët" onPress={ftoStudentet} />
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
          // Bordi 97 / 100: veprimet si listë e grupuar (raporti, partnerët), jo butona të veçantë.
          <Lista>
            <Rreshti
              ikona={IKONAT.dokumenti}
              titulli={dukeEksportuar === "pdf" ? "Po krijohet raporti…" : "Raporti PDF"}
              nentitulli={`Vetëm numra të grumbulluar · ${kohorta}`}
              onPress={() => eksporto("pdf")}
              etiketa="Krijo raportin PDF"
            />
            <Rreshti
              ndares
              ikona={IKONAT.grafiku}
              titulli={dukeEksportuar === "csv" ? "Po krijohet tabela…" : "Raporti CSV"}
              nentitulli={`Grupet nën 5: "${NEN_K}"`}
              onPress={() => eksporto("csv")}
              etiketa="Krijo raportin CSV"
            />
            <Rreshti
              ndares
              ikona={IKONAT.ylli}
              titulli="Rekomando një burim nga Mëso"
              nentitulli="Studentët e këtij grupi e shohin te Qendra e karrierës"
              onPress={() => setRekomando({ aftesia: null, kategoria: fusha })}
            />
            <Rreshti
              ndares
              ikona={IKONAT.canta}
              titulli="Punëdhënësit partnerë"
              nentitulli="Kompanitë e verifikuara dhe ftesat"
              onPress={() => router.navigate("/organizata/partneret")}
            />
            <Rreshti ndares ikona={IKONAT.shkolla} titulli="Fto studentët" nentitulli="Ndaje lidhjen me një mesazh" onPress={ftoStudentet} />
          </Lista>
        )}

        {gabimiIRekomandimeve && (
          <MesazhiNeQender titulli="S'u lexuan rekomandimet" teksti="Provo përsëri për të parë rekomandimet e dërguara." butoni="Provo përsëri" onPress={ngarkoRekomandimet} />
        )}
        {rekomandimet.length > 0 && (
          <>
            <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
              Rekomandimet e dërguara
            </T>
            <Lista>
              {rekomandimet.map((r, i) => (
                <Rreshti
                  key={r.id}
                  ndares={i > 0}
                  ikona={IKONAT.ylli}
                  titulli={r.titulli}
                  nentitulli={[r.fusha ? EMRAT_E_FUSHAVE[r.fusha] : "Të gjithë", r.viti ? EMRAT_E_VITEVE[r.viti] : null, r.aftesia]
                    .filter(Boolean)
                    .join(" · ")}
                  djathtas={
                    <Prekshme
                      accessibilityRole="button"
                      accessibilityLabel={`Fshi rekomandimin ${r.titulli}`}
                      hitSlop={8}
                      style={styles.fshi}
                      onPress={() =>
                        Alert.alert("Ta fshish rekomandimin?", "Studentët s'e shohin më.", [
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
                  }
                />
              ))}
            </Lista>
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
  opsionet: { v: V; emri: string; n?: number }[];
  onZgjedh: (v: V) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipet}>
      {opsionet.map((o) => (
        <ChipFiltri
          key={String(o.v)}
          teksti={o.emri}
          numri={o.n}
          aktiv={o.v === zgjedhur}
          onPress={() => {
            prekja.zgjedhje();
            onZgjedh(o.v);
          }}
        />
      ))}
    </ScrollView>
  );
}

function KartaEGatishmerise({ paneli }: { paneli: Paneli }) {
  const g = paneli.gatishmeria;
  const maks = Math.max(1, ...(g?.shperndarja ?? []).map((s) => s.n ?? 0));
  return (
    <Karta style={styles.karta}>
      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} accessibilityRole="header">
        Gatishmëria e studentëve
      </T>
      <View style={styles.rreshti}>
        {g?.mesatarja != null ? (
          <NumriIGatishmerise perqindja={g.mesatarja} madhesia={40} />
        ) : (
          <T pesha="shumeTrashe" madhesia={40}>
            –
          </T>
        )}
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} style={styles.flex}>
          {`mesatarja e ${numriOseNenK(g?.me_kontroll)} studentëve me kontroll "A jam gati?" (90 ditë). Për secilin: puna për të cilën është më gati.`}
        </T>
      </View>
      {/* Bordi `.bar-row`: sa studentë në secilin brez. */}
      {(g?.shperndarja ?? []).map((s) => (
        <ShiritiMeVlere
          key={s.kova}
          etiketa={`${s.kova}%`}
          vlera={s.n === null ? null : (s.n / maks) * 100}
          teksti={s.n === null ? "<5" : String(s.n)}
        />
      ))}
      <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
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
  // Bordi 97: "Testimi (SWE) ▬▬▬ 82%" = sa për qind e studentëve me kontroll e kanë këtë mungesë.
  const baza = paneli.gatishmeria?.me_kontroll ?? paneli.studentet ?? null;
  return (
    <Karta style={styles.karta}>
      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} accessibilityRole="header">
        Çka u mungon studentëve
      </T>
      {paneli.mungesat.length === 0 ? (
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
          Asnjë aftësi s&apos;mungon te 5 ose më shumë studentë të këtij grupi.
        </T>
      ) : (
        paneli.mungesat.map((m) => {
          const perqindja = baza ? Math.min(100, Math.round((m.studente / baza) * 100)) : null;
          return (
            <View key={m.aftesia} style={styles.mungesa}>
              <ShiritiMeVlere etiketa={m.aftesia} vlera={perqindja} teksti={perqindja !== null ? `${perqindja}%` : String(m.studente)} />
              <View style={styles.rreshti}>
                <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.flex}>
                  {`${m.studente} studentë · ${EMRAT_E_FUSHAVE[m.kategoria]}`}
                </T>
                <Prekshme
                  onPress={() => onRekomando({ aftesia: m.aftesia, kategoria: m.kategoria })}
                  accessibilityRole="button"
                  accessibilityLabel={`Rekomando një burim për ${m.aftesia}`}
                  hitSlop={8}
                  style={styles.rekomando}
                >
                  <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={t.theksiTekst}>
                    Rekomando
                  </T>
                </Prekshme>
              </View>
            </View>
          );
        })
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
      <NumratTre
        brendaKartes
        numrat={[
          ["intervista (30 ditë)", iv.dite30?.intervista ?? "<5"],
          ["studentë praktikuan", iv.dite30?.studente ?? "<5"],
          ["nota mesatare", iv.dite30?.nota ?? "<5"],
        ]}
      />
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
  chipet: { gap: 8, paddingVertical: 4, paddingHorizontal: 2 },
  mungesa: { gap: 2 },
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
  rekomando: { minHeight: 32, justifyContent: "center" },
  studentet: { width: 64, textAlign: "right" },
  grupi: { paddingHorizontal: 6, marginTop: 6 },
  fshi: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  gjate: { minHeight: 110, textAlignVertical: "top" },
});
