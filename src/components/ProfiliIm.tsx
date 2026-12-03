// Profili (bordi, ekrani 18): kush je dhe sa e ke plotësuar profilin, "Kjo javë", çka ke gati për aplikim (rreshtat tregojnë
// vlerën tënde, jo përshkrime), kompanitë dhe "Dil". Për kërkuesin edhe ⭐ të ruajturat: lista private që e kthen RLS-i,
// pa asnjë filtër në kod (dëshmia e J6 "secili sheh të vetat"). Shkëndija (Genti, 03.12): vetëm të dhëna që app-i i ruan.
import { LinearGradient } from "expo-linear-gradient";
import { Link, useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import ButoniDil from "@/components/ButoniDil";
import { IKONA_BISEDA } from "@/components/ftesat/ButoniIBisedave";
import { useFtesatETeReja } from "@/components/ftesat/useFtesatETeReja";
import FshiLlogarine from "@/components/FshiLlogarine";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import FotoEProfilit from "@/components/FotoEProfilit";
import JavaEProfilit from "@/components/JavaEProfilit";
import { IKONA_E_RUAJTUR } from "@/components/ikonatERuajtjes";
import { IKONAT_E_MESOS } from "@/components/meso/RreshtiBurimit";
import Monograma from "@/components/Monograma";
import { IKONAT, Ikona, Karta, Progresi, T, Titulli } from "@/components/ui";
import { listoVersionet } from "@/lib/cv";
import { listoDokumentet } from "@/lib/dokumentet";
import { etiketaELlogarise } from "@/lib/etiketat";
import { kontrolletEFundit } from "@/lib/gati";
import { EMRAT_E_GJUHEVE, EMRAT_E_LLOJEVE, EMRAT_E_ROLEVE } from "@/lib/hyrja";
import { lexoHistorikun } from "@/lib/intervista/klienti";
import { VETEM_ANGLISHT } from "@/lib/intervista/tipet";
import { GabimMesoIMbyllur, listoCertifikatat } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import { paInternet } from "@/lib/mesazhet";
import { PROFILI_BOSH, plotesimiIProfilit, SHTO_HAPIN, useProfiliDetajet } from "@/lib/profili-detajet";
import { intervistatNeProfil, ndryshimiITekstit, numriMeEmer } from "@/lib/profili-rreshtat";
import { KOHA_E_LEXIMIT, meKohe, pamjaEGabimit, useRrjeti } from "@/lib/rrjeti";
import { listoTeRuajturatMePune, useYjet, type PunaERuajtur } from "@/lib/ruajtura";
import { useSesioni } from "@/lib/sesioni";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

type EmriIkones = { ios: string; android: string };

// Leximet e rreshtave (funksione të qëndrueshme për useLeximin): kontrolli i fundit, historiku i intervistave (30 të fundit).
const lexoKontrollin = () => kontrolletEFundit(1);
const lexoIntervistat = () => lexoHistorikun(30);

/** Rresht i listës (stili iOS): sfondi ndryshon kur prekesh, pa zmadhim. `vlera` = çka ke ti, djathtas. */
function RreshtiLista({
  ikona,
  titulli,
  nentitulli,
  vlera,
  etiketa,
  kufi = false,
  numri = 0,
  onPress,
}: {
  ikona: EmriIkones;
  titulli: string;
  nentitulli?: ReactNode;
  vlera?: ReactNode;
  /** Etiketa e plotë për lexuesin e ekranit (kur nëntitulli ose vlera s'janë tekst i thjeshtë). */
  etiketa?: string;
  kufi?: boolean;
  /** Shenja me numrin e të rejave (0 = s'shfaqet). */
  numri?: number;
  onPress: () => void;
}) {
  const t = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        etiketa ?? `${titulli}${numri > 0 ? `, ${numri} të reja` : ""}${typeof nentitulli === "string" ? `. ${nentitulli}` : ""}`
      }
      android_ripple={{ color: t.vija }}
      style={({ pressed }) => [
        styles.rreshtiLista,
        { backgroundColor: pressed ? t.karta2 : "transparent" },
        kufi && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth },
      ]}
    >
      <View style={[styles.pllaka, { backgroundColor: t.karta2 }]}>
        <Ikona emri={ikona} madhesia={17} ngjyra={t.teksti} />
      </View>
      <View style={styles.flex}>
        <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.body}>
          {titulli}
        </T>
        {typeof nentitulli === "string" ? (
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            {nentitulli}
          </T>
        ) : (
          nentitulli
        )}
      </View>
      {vlera ? <View style={styles.vlera}>{vlera}</View> : null}
      {numri > 0 && (
        <View style={[styles.shenja, { backgroundColor: t.keq }]}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption} ngjyra="#FFFFFF" maxFontSizeMultiplier={1.2}>
            {numri > 9 ? "9+" : numri}
          </T>
        </View>
      )}
      <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
    </Pressable>
  );
}

/** Vlera djathtas e një rreshti: pjesa e rëndësishme trashë, pjesa tjetër e zbehtë ("e fundit 78", "71/100", "3 dokumente"). */
function Vlera({ para, trashe, pas }: { para?: string; trashe: string; pas?: string }) {
  return (
    <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} maxFontSizeMultiplier={1.3}>
      {para ? `${para} ` : null}
      <T pesha="shumeTrashe" madhesia={SHKALLA_TEKSTIT.vogel} maxFontSizeMultiplier={1.3} style={styles.numra}>
        {trashe}
      </T>
      {pas}
    </T>
  );
}

/** Titulli i vogël i një grupi rreshtash (si "Përgatitja jote"). */
function EtiketaEGrupit({ children }: { children: string }) {
  return (
    <T pesha="trashe" zbehur madhesia={SHKALLA_TEKSTIT.caption} accessibilityRole="header" style={styles.etiketaEGrupit}>
      {children}
    </T>
  );
}

/** Skeleti i listës së ruajtur: i njëjti formë si rreshtat e vërtetë (titulli + kompania, qyteti). */
function SkeletiITeRuajturave() {
  return (
    <Pulsi>
      <View style={styles.skeleti} accessibilityLabel="Po lexohen punët e ruajtura" accessible>
        {[0, 1].map((i) => (
          <View key={i} style={styles.skeletiRreshti}>
            <Vije gjeresia={i === 0 ? "62%" : "48%"} lartesia={15} />
            <Vije gjeresia={i === 0 ? "40%" : "34%"} lartesia={12} />
          </View>
        ))}
      </View>
    </Pulsi>
  );
}

export default function ProfiliIm() {
  const t = useTema();
  const router = useRouter();
  const { sesioni, profili } = useSesioni();
  const kerkues = profili?.lloji === "kerkues";
  const ftesatETeReja = useFtesatETeReja();
  const uid = sesioni?.user.id;
  const aktiv = kerkues && !!uid;
  const celesi = uid ?? "mysafir";
  const { teDhenat: cvt } = useLeximin(listoVersionet, celesi, aktiv);
  // Çka ke gati (rreshtat): secili lexohet veç dhe dështimi i njërit s'prek të tjerët; kur s'ka vlerë rreshti mban përshkrimin e vet.
  const kontrolli = useLeximin(lexoKontrollin, celesi, aktiv).teDhenat?.[0] ?? null;
  const intervistat = useLeximin(lexoIntervistat, celesi, aktiv).teDhenat;
  const dokumentet = useLeximin(listoDokumentet, celesi, aktiv).teDhenat;
  const certifikatat = useLeximin(listoCertifikatat, celesi, aktiv);
  // "Na trego për veten": sa hapa janë plotësuar dhe cili mungon (vetëm kërkuesi; RLS: vetëm i yti).
  const { profili: detajet, ngarkuar: detajetNgarkuar, deshtoi: detajetDeshtoi } = useProfiliDetajet(kerkues ? (uid ?? null) : null);
  const plotesimi = detajetNgarkuar ? plotesimiIProfilit(detajet ?? PROFILI_BOSH) : null;
  const [teRuajturatELexuara, setTeRuajturat] = useState<{ uid: string; versioni: number; lista: PunaERuajtur[] } | null>(null);
  const { ids: yjet, ndryshimi } = useYjet(kerkues ? uid ?? null : null);
  const teRuajturat = teRuajturatELexuara?.uid === uid
    ? teRuajturatELexuara?.lista.filter((p) => yjet.has(p.puna_id)) ?? null
    : null;
  const [gabimi, setGabimi] = useState<string | null>(null);
  // Lexon të ruajturat; kthen funksionin që e injoron përgjigjen nëse ekrani u largua.
  const lexo = useCallback(() => {
    if (!kerkues || !uid) return undefined;
    let aktiv = true;
    meKohe(listoTeRuajturatMePune(uid), KOHA_E_LEXIMIT)
      .then((lista) => {
        if (!aktiv) return;
        setTeRuajturat((m) => m?.uid === uid && m.versioni > ndryshimi ? m : { uid, versioni: ndryshimi, lista });
        setGabimi(null);
      })
      .catch((e: unknown) => aktiv && setGabimi(e instanceof Error ? e.message : "Gabim i panjohur"));
    return () => {
      aktiv = false;
    };
  }, [kerkues, uid, ndryshimi]);

  useFocusEffect(lexo);
  // Interneti u kthye: të ruajturat rilexohen vetë (lista e fundit mbetet në ekran nëse leximi dështon).
  useRrjeti(() => {
    lexo();
  });

  if (!profili) return null;
  const ikona = profili.lloji === "kerkues" ? IKONAT.personi : profili.lloji === "qender" ? IKONAT.shkolla : IKONAT.canta;

  // ---------- Vlerat e rreshtave (vetëm çka kemi lexuar) ----------
  const ndryshimiIProgresit = ndryshimiITekstit(kontrolli?.delta ?? null);
  const cvEFundit = cvt?.[0] ?? null;
  const notaEFundit = cvt?.find((v) => v.nota !== null)?.nota ?? null;
  const ivs = intervistat ? intervistatNeProfil(intervistat) : null;
  const certifikatatEMbyllura = certifikatat.gabimi instanceof GabimMesoIMbyllur;
  const nrCertifikatave = certifikatat.teDhenat?.length ?? null;

  return (
    // Rrënja është ScrollView me contentInsetAdjustmentBehavior="automatic": kërkuesi e ka titullin e madh të sistemit
    // (Stack-u i tab-it "Profili"), prandaj palos kur rrëshqet përmbajtja. Gradienti rri brenda përmbajtjes.
    <ScrollView
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      contentContainerStyle={styles.faqja}
      contentInsetAdjustmentBehavior="automatic"
    >
      <LinearGradient colors={[t.theksiButë, t.sfondi]} locations={[0, 1]} style={styles.gradienti} pointerEvents="none" />
      {teRuajturat !== null && <ShiritiPaInternet teksti={paInternet("po t'i shfaqim punët e ruajtura që i pe herën e fundit").cfare} />}
      {/* Punëdhënësi dhe qendra s'kanë kokë të sistemit (tab-at e tyre janë pa Stack): titulli mbetet në faqe. */}
      {!kerkues && <Titulli>Profili</Titulli>}

      {kerkues ? (
        // Koka e kërkuesit pa kartë (si bordi 18): foto, emri, roli dhe matësi i profilit.
        <View style={styles.kokaKerkues}>
          <View style={styles.koka}>
            {/* Fotoja (ose inicialet): prekja hap "Plotëso profilin", ku ndryshohet. */}
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel="Ndrysho foton dhe profilin"
              onPress={() => router.push("/profili/ndrysho" as Href)}
            >
              <FotoEProfilit uid={uid ?? null} emri={profili.emri} madhesia={54} />
            </Prekshme>
            <View style={styles.flex}>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline}>
                {profili.emri || "Pa emër"}
              </T>
              {/* Roli dhe gjuha: vetëm për kërkuesin (punëdhënësi dhe qendra s'i kanë). */}
              {profili.roli_synuar && (
                <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                  {EMRAT_E_ROLEVE[profili.roli_synuar].titulli} · intervista në {VETEM_ANGLISHT ? "anglisht" : EMRAT_E_GJUHEVE[profili.gjuha]}
                </T>
              )}
              {teRuajturat !== null && teRuajturat.length > 0 && (
                <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                  {teRuajturat.length === 1 ? "1 punë në proces" : `${teRuajturat.length} punë në proces`}
                </T>
              )}
            </View>
          </View>
          {/* Matësi i profilit: sa nga 10 hapat e Njohjes kanë përgjigje dhe i pari që mungon. Zhduket kur është i plotë;
              derisa lexohet mban vendin me një skelet; nëse leximi dështon s'tregon një "0 nga 10" të rremë. */}
          {plotesimi === null ? (
            detajetDeshtoi ? null : (
              <Pulsi>
                <View style={styles.matesiSkeleti} accessibilityLabel="Po lexohet profili">
                  <Vije gjeresia="100%" lartesia={6} rrezja={3} />
                  <Vije gjeresia="55%" lartesia={14} />
                </View>
              </Pulsi>
            )
          ) : plotesimi.tjetri === null ? null : (
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel={`Profili ${plotesimi.plotesuar} nga ${plotesimi.gjithsej} hapa. Shto ${SHTO_HAPIN[plotesimi.tjetri]}`}
              onPress={() => router.push("/profili/ndrysho" as Href)}
              style={styles.matesi}
            >
              <Progresi vlera={plotesimi.plotesuar / plotesimi.gjithsej} />
              <View style={styles.matesiRreshti}>
                <T madhesia={SHKALLA_TEKSTIT.vogel} style={styles.flex}>
                  <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel}>
                    Profili {plotesimi.plotesuar} nga {plotesimi.gjithsej}.
                  </T>
                  <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
                    {" "}
                    Shto {SHTO_HAPIN[plotesimi.tjetri]}
                  </T>
                </T>
                <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
              </View>
            </Prekshme>
          )}
        </View>
      ) : (
        <Karta style={styles.koka}>
          <View style={[styles.avatari, { backgroundColor: t.teksti }]}>
            <Ikona emri={ikona} madhesia={26} ngjyra={t.sfondi} />
          </View>
          <View style={styles.flex}>
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline}>
              {profili.emri || "Pa emër"}
            </T>
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
              {sesioni?.user.email}
            </T>
            <View style={[styles.lloji, { backgroundColor: t.karta2 }]}>
              <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption}>
                {etiketaELlogarise(EMRAT_E_LLOJEVE[profili.lloji], profili.organizata)}
              </T>
            </View>
          </View>
        </Karta>
      )}

      {/* Ftesa e re nga një kompani ngjitet lart (vetëm kur ka); përndryshe rri te "Kompanitë". */}
      {kerkues && ftesatETeReja > 0 && (
        <Karta style={styles.lista}>
          <View style={styles.listaBrenda}>
            <RreshtiLista
              ikona={IKONA_BISEDA}
              titulli={ftesatETeReja === 1 ? "Një kompani të shkroi" : `${ftesatETeReja} ftesa ose mesazhe të reja`}
              nentitulli="Ti mbetesh anonim derisa të vendosësh"
              numri={ftesatETeReja}
              onPress={() => router.push("/ftesat" as Href)}
            />
          </View>
        </Karta>
      )}

      {/* "Kjo javë" (bordi 18): ditët me praktikë dhe objektivi javor. Intervistat vijnë nga i njëjti lexim si rreshti më poshtë. */}
      {kerkues && uid && <JavaEProfilit uid={uid} intervistat={intervistat} />}

      {kerkues && (
        <>
          <EtiketaEGrupit>Përgatitja jote</EtiketaEGrupit>
          <Karta style={styles.lista}>
            {/* Brendësia e rrumbullakosur: fonduk i prekur s'del jashtë qosheve (hija e kartës mbetet e padukur-prerë). */}
            <View style={styles.listaBrenda}>
              <RreshtiLista
                ikona={IKONAT.grafiku}
                titulli="Progresi"
                nentitulli={
                  kontrolli ? (
                    <T zbehur madhesia={SHKALLA_TEKSTIT.caption} numberOfLines={1}>
                      {ndryshimiIProgresit && (
                        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={t.okTekst}>
                          {ndryshimiIProgresit}
                          {" · "}
                        </T>
                      )}
                      {kontrolli.titulli}
                    </T>
                  ) : (
                    "Gatishmëria dhe rezultatet e fundit, edhe pa internet"
                  )
                }
                vlera={kontrolli ? <Vlera trashe={`${kontrolli.perqindja}%`} /> : undefined}
                etiketa={
                  kontrolli
                    ? `Progresi. ${kontrolli.perqindja} për qind gati për ${kontrolli.titulli}${ndryshimiIProgresit ? `, ${ndryshimiIProgresit} nga kontrolli i kaluar` : ""}`
                    : undefined
                }
                onPress={() => router.push("/permbledhja")}
              />
              <RreshtiLista
                kufi
                ikona={IKONAT.dokumenti}
                titulli="CV-ja jote"
                nentitulli={cvt === null ? undefined : cvEFundit ? `Versioni v${cvEFundit.versioni}` : "Ngarko CV-në"}
                vlera={notaEFundit !== null ? <Vlera trashe={`${notaEFundit}`} pas="/100" /> : cvEFundit ? <Vlera trashe="Analizo" /> : undefined}
                etiketa={`CV-ja jote. ${cvt === null ? "" : cvEFundit ? `Versioni ${cvEFundit.versioni}${notaEFundit !== null ? `, nota ${notaEFundit} nga 100` : ", pa analizë"}` : "Ngarko CV-në"}`}
                onPress={() => router.push("/cv")}
              />
              <RreshtiLista
                kufi
                ikona={IKONAT.mikrofoni}
                titulli="Intervistat e tua"
                nentitulli={ivs?.nen ?? "Rezultatet dhe ndryshimi i gatishmërisë"}
                vlera={ivs?.notaEFundit != null ? <Vlera para="e fundit" trashe={`${ivs.notaEFundit}`} /> : undefined}
                etiketa={`Intervistat e tua. ${ivs?.nen ?? "Rezultatet dhe ndryshimi i gatishmërisë"}${ivs?.notaEFundit != null ? `, e fundit ${ivs.notaEFundit}` : ""}`}
                onPress={() => router.push("/intervista/historiku")}
              />
              {/* Dosja ime (bordi 51, Genti 30.11): dokumentet për aplikime, private. Numri është ai i ekranit të Dosjes. */}
              <RreshtiLista
                kufi
                ikona={IKONAT.dokumenti}
                titulli="Dosja ime"
                nentitulli={dokumentet && dokumentet.length > 0 ? "Për aplikime, private" : "Diploma, certifikata, referenca: gati për aplikim"}
                vlera={
                  dokumentet && dokumentet.length > 0 ? (
                    <Vlera trashe={`${dokumentet.length}`} pas={dokumentet.length === 1 ? " dokument" : " dokumente"} />
                  ) : undefined
                }
                etiketa={`Dosja ime. ${dokumentet && dokumentet.length > 0 ? numriMeEmer(dokumentet.length, "dokument", "dokumente") : "Diploma, certifikata, referenca"}`}
                onPress={() => router.push("/dosja")}
              />
              {/* Certifikatat e Mësos (RLS te 20261128233000_meso.sql): rreshti del vetëm kur tabela është hapur në server. */}
              {!certifikatatEMbyllura && (
                <RreshtiLista
                  kufi
                  ikona={IKONAT_E_MESOS.certifikata}
                  titulli="Certifikatat e mia"
                  nentitulli="Dëshmi që i shtove vetë"
                  vlera={nrCertifikatave !== null && nrCertifikatave > 0 ? <Vlera trashe={`${nrCertifikatave}`} /> : undefined}
                  etiketa={`Certifikatat e mia${nrCertifikatave ? `, ${nrCertifikatave}` : ""}`}
                  onPress={() => router.push("/stervitja/meso/certifikatat" as Href)}
                />
              )}
            </View>
          </Karta>

          <EtiketaEGrupit>Kompanitë</EtiketaEGrupit>
          <Karta style={styles.lista}>
            <View style={styles.listaBrenda}>
              {ftesatETeReja === 0 && (
                <RreshtiLista
                  ikona={IKONA_BISEDA}
                  titulli="Ftesat dhe bisedat"
                  nentitulli="Ti mbetesh anonim derisa të vendosësh"
                  onPress={() => router.push("/ftesat" as Href)}
                />
              )}
              <RreshtiLista
                kufi={ftesatETeReja === 0}
                ikona={IKONAT.shkolla}
                titulli="Qendra e karrierës"
                nentitulli="Me zgjedhjen tënde"
                onPress={() => router.push("/qendra" as Href)}
              />
            </View>
          </Karta>
        </>
      )}

      {kerkues && (
        <Karta style={styles.teRuajturat}>
          <View style={styles.rreshti}>
            <Ikona emri={IKONA_E_RUAJTUR} madhesia={18} ngjyra={t.theksi} />
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
              Të ruajturat{teRuajturat ? ` (${teRuajturat.length})` : ""}
            </T>
          </View>
          {gabimi && teRuajturat === null ? (
            <>
              <T madhesia={SHKALLA_TEKSTIT.caption} accessibilityLiveRegion="polite">
                {pamjaEGabimit(gabimi, "S'u lexuan të ruajturat", "s'kemi ende punë të ruajtura për t'i shfaqur").teksti}
              </T>
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel="Provo përsëri leximin e profilit"
                onPress={() => {
                  setGabimi(null);
                  lexo();
                }}
                style={styles.provo}
              >
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.theksi}>
                  Provo përsëri
                </T>
              </Prekshme>
            </>
          ) : teRuajturat === null ? (
            <SkeletiITeRuajturave />
          ) : teRuajturat.length === 0 ? (
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
              Prek shenjën e ruajtjes te një punë për ta mbajtur këtu, me afatin e saj. I sheh vetëm ti.
            </T>
          ) : (
            teRuajturat.map((p) => (
              <Link key={p.puna_id} href={`/pune/${p.puna_id}`} asChild>
                <Prekshme style={StyleSheet.flatten([styles.puna, { borderTopColor: t.vija }])} accessibilityRole="button" accessibilityLabel={`${p.titulli}, ${p.kompania}, ${p.qyteti}`}>
                  <Monograma kompania={p.kompania} madhesia={36} />
                  <View style={styles.flex}>
                    <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.body}>
                      {p.titulli}
                    </T>
                    <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                      {p.kompania}, {p.qyteti}
                    </T>
                  </View>
                  <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
                </Prekshme>
              </Link>
            ))
          )}
        </Karta>
      )}

      <ButoniDil />
      {/* Kërkuesi e ka Cilësimet te ingranazhi lart; punëdhënësi dhe qendra s'kanë ekran cilësimesh. */}
      {!kerkues && <FshiLlogarine lloji={profili.lloji} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3 },
  koka: { flexDirection: "row", alignItems: "center", gap: 14 },
  kokaKerkues: { gap: 10, paddingHorizontal: 2, paddingBottom: 4 },
  matesi: { gap: 9, minHeight: 44, justifyContent: "center" },
  matesiRreshti: { flexDirection: "row", alignItems: "center", gap: 8 },
  matesiSkeleti: { gap: 9, minHeight: 44, justifyContent: "center" },
  avatari: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  lloji: { alignSelf: "flex-start", borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3, marginTop: 4 },
  faqja: { padding: 18, gap: 12, paddingBottom: 120 },
  gradienti: { position: "absolute", left: 0, right: 0, top: 0, height: 320 },
  lista: { padding: 0, borderRadius: 14 },
  listaBrenda: { borderRadius: 14, overflow: "hidden" },
  etiketaEGrupit: { paddingHorizontal: 4, marginBottom: -6, marginTop: 2 },
  pllaka: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  shenja: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
  vlera: { alignItems: "flex-end", flexShrink: 0 },
  numra: { fontVariant: ["tabular-nums"] },
  rreshtiLista: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56 },
  provo: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  skeleti: { gap: 16, paddingTop: 4 },
  skeletiRreshti: { gap: 7 },
  teRuajturat: { gap: 10 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 8 },
  puna: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 10,
    minHeight: 44,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
