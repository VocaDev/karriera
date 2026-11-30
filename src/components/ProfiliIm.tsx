// Profili (bordi, ekrani 18): kush je, lloji i llogarisë, dhe "Dil". Për kërkuesin edhe ⭐ të ruajturat:
// lista private që e kthen RLS-i, pa asnjë filtër në kod (dëshmia e J6 "secili sheh të vetat").
import { LinearGradient } from "expo-linear-gradient";
import { Link, useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import ButoniDil from "@/components/ButoniDil";
import CertifikatatNeProfil from "@/components/meso/CertifikatatNeProfil";
import { IKONA_BISEDA } from "@/components/ftesat/ButoniIBisedave";
import { useFtesatETeReja } from "@/components/ftesat/useFtesatETeReja";
import FshiLlogarine from "@/components/FshiLlogarine";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import FotoEProfilit from "@/components/FotoEProfilit";
import JavaEProfilit from "@/components/JavaEProfilit";
import { IKONA_E_RUAJTUR } from "@/components/ikonatERuajtjes";
import Monograma from "@/components/Monograma";
import { IKONAT, Ikona, Karta, T, Titulli } from "@/components/ui";
import { listoVersionet } from "@/lib/cv";
import { etiketaELlogarise } from "@/lib/etiketat";
import { EMRAT_E_GJUHEVE, EMRAT_E_LLOJEVE, EMRAT_E_ROLEVE } from "@/lib/hyrja";
import { VETEM_ANGLISHT } from "@/lib/intervista/tipet";
import { useLeximin } from "@/lib/meso-leximi";
import { paInternet } from "@/lib/mesazhet";
import { nentitulliCV } from "@/lib/profili-cv";
import { HAPAT_E_NJOHJES, hapiKaPergjigje, PROFILI_BOSH, useProfiliDetajet } from "@/lib/profili-detajet";
import { KOHA_E_LEXIMIT, meKohe, pamjaEGabimit, useRrjeti } from "@/lib/rrjeti";
import { listoTeRuajturatMePune, useYjet, type PunaERuajtur } from "@/lib/ruajtura";
import { useSesioni } from "@/lib/sesioni";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

type EmriIkones = { ios: string; android: string };

/** Rresht i listës (stili iOS): sfondi ndryshon kur prekesh, pa zmadhim. */
function RreshtiLista({
  ikona,
  titulli,
  nentitulli,
  kufi = false,
  numri = 0,
  onPress,
}: {
  ikona: EmriIkones;
  titulli: string;
  nentitulli?: string;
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
      accessibilityLabel={`${titulli}${numri > 0 ? `, ${numri} të reja` : ""}${nentitulli ? `. ${nentitulli}` : ""}`}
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
        {nentitulli ? (
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            {nentitulli}
          </T>
        ) : null}
      </View>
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
  const { teDhenat: cvt } = useLeximin(listoVersionet, uid ?? "mysafir", kerkues && !!uid);
  // "Na trego për veten": sa hapa janë plotësuar (vetëm kërkuesi; RLS: vetëm i yti).
  const { profili: detajet } = useProfiliDetajet(kerkues ? (sesioni?.user.id ?? null) : null);
  const hapatEPlotesuar = HAPAT_E_NJOHJES.filter((h) => hapiKaPergjigje(h, detajet ?? PROFILI_BOSH)).length;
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

      <Karta style={[styles.koka, kerkues && styles.kokaPaKarte]}>
        {kerkues ? (
          // Fotoja (ose inicialet): prekja hap "Plotëso profilin", ku ndryshohet.
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel="Ndrysho foton dhe profilin"
            onPress={() => router.push("/profili/ndrysho" as Href)}
          >
            <FotoEProfilit uid={uid ?? null} emri={profili.emri} madhesia={72} />
          </Prekshme>
        ) : (
          <View style={[styles.avatari, { backgroundColor: t.teksti }]}>
            <Ikona emri={ikona} madhesia={26} ngjyra={t.sfondi} />
          </View>
        )}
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
          {kerkues && teRuajturat !== null && teRuajturat.length > 0 && (
            <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} style={styles.roli}>
              {teRuajturat.length === 1 ? "1 punë në proces" : `${teRuajturat.length} punë në proces`}
            </T>
          )}
          {/* Roli dhe gjuha: vetëm për kërkuesin (punëdhënësi dhe qendra s'i kanë). */}
          {kerkues && profili.roli_synuar && (
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.roli}>
              {EMRAT_E_ROLEVE[profili.roli_synuar].titulli}, intervista në{" "}
              {VETEM_ANGLISHT ? "anglisht" : EMRAT_E_GJUHEVE[profili.gjuha]}
            </T>
          )}
        </View>
      </Karta>

      {/* "Kjo javë" (bordi 18): ditët me praktikë. */}
      {kerkues && uid && <JavaEProfilit uid={uid} />}

      {kerkues && (
        <Karta style={styles.lista}>
          {/* Brendësia e rrumbullakosur: fonduk i prekur s'del jashtë qosheve (hija e kartës mbetet e padukur-prerë). */}
          <View style={styles.listaBrenda}>
            <RreshtiLista
              ikona={IKONA_BISEDA}
              titulli="Ftesat dhe bisedat"
              nentitulli="Kompanitë të shkruajnë anonimisht; ti vendos kur zbulohesh"
              numri={ftesatETeReja}
              onPress={() => router.push("/ftesat" as Href)}
            />
            <RreshtiLista
              kufi
              ikona={IKONAT.shkolla}
              titulli="Qendra e karrierës"
              nentitulli="Bashkohu me qendrën e universitetit tënd (me zgjedhjen tënde)"
              onPress={() => router.push("/qendra" as Href)}
            />
            {/* "Plotëso profilin" (rishikimi UX #3): çka s'hyn te 4 ekranet e Njohjes (niveli, studimet, aftësitë, gjuhët,
                prioritetet, paga) plus emri dhe linqet, me matësin "x nga 10". */}
            <RreshtiLista
              kufi
              ikona={IKONAT.personi}
              titulli="Plotëso profilin"
              nentitulli={
                hapatEPlotesuar === HAPAT_E_NJOHJES.length
                  ? "Plotësuar · emri, studimet, aftësitë, linqet"
                  : `${hapatEPlotesuar} nga ${HAPAT_E_NJOHJES.length} · aftësitë, studimet, gjuhët, linqet`
              }
              onPress={() => router.push("/profili/ndrysho" as Href)}
            />
            <RreshtiLista
              kufi
              ikona={IKONAT.dokumenti}
              titulli="CV-ja jote"
              nentitulli={cvt === null ? undefined : nentitulliCV(cvt)}
              onPress={() => router.push("/cv")}
            />
            <RreshtiLista
              kufi
              ikona={IKONAT.mikrofoni}
              titulli="Intervistat e tua"
              nentitulli="Rezultatet dhe ndryshimi i gatishmërisë"
              onPress={() => router.push("/intervista/historiku")}
            />
            {/* Dosja ime (bordi 51, Genti 30.11): dokumentet për aplikime, private. */}
            <RreshtiLista
              kufi
              ikona={IKONAT.dokumenti}
              titulli="Dosja ime"
              nentitulli="Diploma, certifikata, referenca: gati për aplikim"
              onPress={() => router.push("/dosja")}
            />
            <RreshtiLista
              kufi
              ikona={IKONAT.grafiku}
              titulli="Progresi"
              nentitulli="Gatishmëria dhe rezultatet e fundit, edhe pa internet"
              onPress={() => router.push("/permbledhja")}
            />
            <RreshtiLista kufi ikona={IKONAT.personi} titulli="Cilësimet" nentitulli={VETEM_ANGLISHT ? "Roli, dukshmëria te punëdhënësit" : "Roli, gjuha, dukshmëria te punëdhënësit"} onPress={() => router.push("/cilesimet")} />
          </View>
        </Karta>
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

      {/* Certifikatat e Mësos: vetëm i sheh vetë kërkuesi (RLS te 20261128233000_meso.sql). */}
      {kerkues && <CertifikatatNeProfil />}

      <ButoniDil />
      {/* Kërkuesi e ka te Cilësimet; punëdhënësi dhe qendra s'kanë ekran cilësimesh. */}
      {!kerkues && <FshiLlogarine lloji={profili.lloji} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3 },
  koka: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatari: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  lloji: { alignSelf: "flex-start", borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3, marginTop: 4 },
  roli: { marginTop: 2 },
  faqja: { padding: 18, gap: 12, paddingBottom: 120 },
  gradienti: { position: "absolute", left: 0, right: 0, top: 0, height: 320 },
  lista: { padding: 0, borderRadius: 14 },
  listaBrenda: { borderRadius: 14, overflow: "hidden" },
  pllaka: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  kokaPaKarte: { backgroundColor: "transparent", shadowOpacity: 0, elevation: 0, borderWidth: 0, paddingHorizontal: 2 },
  shenja: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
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
