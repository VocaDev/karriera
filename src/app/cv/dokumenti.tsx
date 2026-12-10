// Dokumenti i CV-së së krijuar me AI: parapamja dhe PDF. Del tani bashkë me ndërtuesin (vendimi i Gentit, 11.11).
// Pas Demo Day-t: 5 formatet e tjera dhe rishkrimi në anglisht (CV_PAS_DEMO_DAY_HAPUR); deri atëherë: Kosovë, shqip.
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, TextInput, View, type TextInputInstance } from "react-native";

import { useNjoftim } from "@/components/Njoftimet";
import { ngjyraESegmentit } from "@/components/ngjyratESistemit";
import { SkeletiIDokumentit } from "@/components/SkeletetECv";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Butoni, Faqja, Ikona, IKONAT, Karta, T, Titulli } from "@/components/ui";
import { analizaEFundit, krijoCV, merrCVTeFundit, ruajCV, type CvStrukturuar, type FormatiCV, type GjuhaCV } from "@/lib/cv";
import { kaEmer } from "@/lib/cv-koka";
import {
  DIZAJNET,
  DIZAJNI_PARAZGJEDHUR,
  dizajniINjohur,
  emriIPdfSeCV,
  krijoHtmlCV,
  NGJYRAT_KARRIERA,
  zgjidhDizajnin,
  type Dizajni,
  type StiliICV,
} from "@/lib/cv-dizajnet";
import { eshtePermiresuar } from "@/lib/cv-permbajtja";
import ParapamjaECV from "@/components/ParapamjaECV";
import { krijoDheNdajPdf, MESAZHET_E_PDF } from "@/lib/cv-pdf";
import { CV_PAS_DEMO_DAY_HAPUR } from "@/lib/vecorite";
import { prekja } from "@/lib/prekja";
import { paInternet, PA_INTERNET_SHKURT, VONON } from "@/lib/mesazhet";
import { KOHA_E_AI, KOHA_E_LEXIMIT, KOHA_E_NGARKIMIT, meKohe, pamjaEGabimit, useRrjeti } from "@/lib/rrjeti";
import { SHKRONJAT, useTema } from "@/lib/tema";
import RaportoAI from "@/components/RaportoAI";

const FORMATET: { id: FormatiCV; emri: string }[] = [
  { id: "ks", emri: "Kosovë" },
  { id: "europass", emri: "Europass" },
  { id: "eu", emri: "EU" },
  { id: "us", emri: "US" },
  { id: "uk", emri: "UK" },
  { id: "ats", emri: "ATS" },
];

const GJUHET: { id: GjuhaCV; emri: string }[] = [
  { id: "sq", emri: "Shqip" },
  { id: "en", emri: "English" },
];

type Gjendja = { lloji: "duke" } | { lloji: "gati"; cv: CvStrukturuar | null } | { lloji: "gabim"; mesazhi: string };

export default function DokumentiCV() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const { id } = useLocalSearchParams<{ id?: string }>();

  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: "duke" });
  const [formati, setFormati] = useState<FormatiCV>("ks");
  const [gjuha, setGjuha] = useState<GjuhaCV>("sq");
  const [dukeGjeneruar, setDukeGjeneruar] = useState(false);
  const [dukeRuajtur, setDukeRuajtur] = useState(false);
  // Dizajni i PDF-së: Karriera si parazgjedhje (10.12), Klasik, Kompakt, I thjeshtë · ATS, dhe "Si CV-ja ime" kur
  // analiza thotë se dizajni origjinal ishte i mirë.
  const [dizajni, setDizajni] = useState<Dizajni>(DIZAJNI_PARAZGJEDHUR);
  const [stili, setStili] = useState<StiliICV | null>(null);
  const [shenimiIDizajnit, setShenimiIDizajnit] = useState<string | null>(null);
  const [cvId, setCvId] = useState<string | null>(null); // versioni i hapur (për "Analizo këtë version")
  const [provimi, setProvimi] = useState(0); // rritet te "Provo përsëri" pas një gabimi leximi
  // CV pa emër (p.sh. e ndërtuar me 5 pyetje para se koka të merrej nga llogaria): emri shtohet këtu si version i ri.
  const [emriIRi, setEmriIRi] = useState("");
  const [provoiEmrin, setProvoiEmrin] = useState(false);
  const [dukeRuajturEmrin, setDukeRuajturEmrin] = useState(false);
  const fushaEEmrit = useRef<TextInputInstance>(null);
  const { kaInternet } = useRrjeti(() => {
    if (gjendja.lloji === "gabim") {
      setGjendja({ lloji: "duke" });
      setProvimi((v) => v + 1);
    }
  });

  useEffect(() => {
    let aktiv = true;
    meKohe(merrCVTeFundit(id), KOHA_E_LEXIMIT)
      .then((r) => {
        if (!aktiv) return;
        setGjendja({ lloji: "gati", cv: r?.cv ?? null });
        if (r) {
          setFormati(r.formati);
          setGjuha(r.gjuha);
          setCvId(r.id);
        }
        // Stili i CV-së origjinale (analiza e fundit) dhe zgjedhja e ruajtur për këtë version (vetëm në telefon).
        void Promise.all([
          analizaEFundit().catch(() => null),
          r ? AsyncStorage.getItem(`${CELESI_I_DIZAJNIT}${r.id}`).catch(() => null) : Promise.resolve(null),
        ]).then(([a, iRuajtur]) => {
          if (!aktiv) return;
          const z = zgjidhDizajnin(a?.analiza ?? null);
          setStili(z.stili);
          const ruajtur = dizajniINjohur(iRuajtur); // "modern", "kreativ"… (të hequra më 10.12) → parazgjedhja
          if (ruajtur && (ruajtur !== "imi" || z.stili)) {
            setDizajni(ruajtur);
          } else {
            setDizajni(z.dizajni);
            setShenimiIDizajnit(z.shenimi);
          }
        });
      })
      .catch((e: unknown) => {
        if (aktiv) setGjendja({ lloji: "gabim", mesazhi: e instanceof Error ? e.message : "S'u hap CV-ja." });
      });
    return () => {
      aktiv = false;
    };
  }, [id, provimi]);

  const cv = gjendja.lloji === "gati" ? gjendja.cv : null;

  // Formati ose gjuha e re = AI-ja e rishkruan CV-në (cv-create), pa shtuar fakte.
  async function rishkruaj(formatRi: FormatiCV, gjuhaRe: GjuhaCV) {
    if (!cv || dukeGjeneruar || (formatRi === formati && gjuhaRe === gjuha)) return;
    if (!kaInternet) {
      prekja.gabim();
      njofto(PA_INTERNET_SHKURT, "gabim");
      return;
    }
    prekja.zgjedhje();
    setDukeGjeneruar(true);
    try {
      const cvRi = await meKohe(krijoCV({ cv }, formatRi, gjuhaRe), KOHA_E_AI, VONON.krijimi);
      setGjendja({ lloji: "gati", cv: cvRi });
      setFormati(formatRi);
      setGjuha(gjuhaRe);
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ndryshua CV-ja.", "gabim");
    } finally {
      setDukeGjeneruar(false);
    }
  }

  async function shtoEmrin() {
    if (!cv || dukeRuajturEmrin) return;
    const emri = emriIRi.replace(/\s+/g, " ").trim();
    if (!kaEmer(emri)) {
      setProvoiEmrin(true);
      prekja.gabim();
      fushaEEmrit.current?.focus();
      return;
    }
    if (!kaInternet) {
      prekja.gabim();
      njofto(paInternet("emri yt mbetet këtu", false).cfare, "gabim");
      return;
    }
    setDukeRuajturEmrin(true);
    try {
      const cvMeEmer = { ...cv, emri };
      const iRi = await meKohe(ruajCV(cvMeEmer, formati, gjuha), KOHA_E_NGARKIMIT, VONON.ruajtja);
      prekja.sukses();
      njofto(`Emri u shtua · versioni v${iRi.versioni}`, "sukses");
      setGjendja({ lloji: "gati", cv: cvMeEmer });
      setCvId(iRi.id);
      setEmriIRi("");
      setProvoiEmrin(false);
      router.setParams({ id: iRi.id });
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ruajt emri. Provo përsëri.", "gabim");
    } finally {
      setDukeRuajturEmrin(false);
    }
  }

  async function shkarkoPDF() {
    if (!cv) return;
    if (!kaEmer(cv.emri)) {
      // Një CV pa emër s'i dërgohet askujt: të çon te fusha e emrit, menjëherë mbi këtë buton.
      setProvoiEmrin(true);
      prekja.gabim();
      fushaEEmrit.current?.focus();
      return;
    }
    setDukeGjeneruar(true);
    try {
      await krijoDheNdajPdf(krijoHtmlCV(cv, formati, gjuha, dizajni, stili), emriIPdfSeCV(cv.emri), "CV-ja ime");
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : MESAZHET_E_PDF.krijimi, "gabim");
    } finally {
      setDukeGjeneruar(false);
    }
  }

  async function ruaje() {
    if (!cv) return;
    if (!kaInternet) {
      prekja.gabim();
      njofto(paInternet("CV-ja jote mbetet këtu", false).cfare, "gabim");
      return;
    }
    setDukeRuajtur(true);
    try {
      await meKohe(ruajCV(cv, formati, gjuha), KOHA_E_NGARKIMIT, VONON.ruajtja);
      prekja.sukses();
      njofto("Versioni u ruajt", "sukses");
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ruajt CV-ja.", "gabim");
    } finally {
      setDukeRuajtur(false);
    }
  }

  if (gjendja.lloji === "duke") {
    return (
      <Faqja>
        <SkeletiIDokumentit etiketa="Po e hapim CV-në" />
      </Faqja>
    );
  }

  if (!cv) {
    return (
      <Faqja>
        <Titulli>CV-ja ime</Titulli>
        <Karta style={styles.bosh}>
          {gjendja.lloji === "gabim" ? (
            <>
              <T pesha="trashe">
                {pamjaEGabimit(gjendja.mesazhi, "S'u hap CV-ja", "s'kemi ende CV të ruajtur për ta shfaqur", true, "ekrani").titulli}
              </T>
              <T accessibilityLiveRegion="polite">
                {pamjaEGabimit(gjendja.mesazhi, "S'u hap CV-ja", "s'kemi ende CV të ruajtur për ta shfaqur", true, "ekrani").teksti}
              </T>
              <Prekshme
                onPress={() => {
                  setGjendja({ lloji: "duke" });
                  setProvimi((v) => v + 1);
                }}
                accessibilityRole="button"
                style={[styles.butonDyte, { borderColor: t.vija }]}
              >
                <T pesha="trashe">Provo përsëri</T>
              </Prekshme>
            </>
          ) : (
            <T>Ende s&apos;ke krijuar asnjë CV me AI.</T>
          )}
          <Prekshme
            onPress={() => router.replace("/cv/ndertoje")}
            accessibilityRole="button"
            style={[styles.butonDyte, { borderColor: t.vija }]}
          >
            <T pesha="trashe">Ndërto CV-në</T>
          </Prekshme>
        </Karta>
      </Faqja>
    );
  }


  return (
    <Faqja me_fusha>
      <ShiritiPaInternet teksti={paInternet("po ta shfaqim CV-në që e pe herën e fundit").cfare} />
      <Titulli>CV-ja ime</Titulli>
      <T zbehur>
        {CV_PAS_DEMO_DAY_HAPUR
          ? "Ndrysho formatin dhe gjuhën para shkarkimit."
          : "Kontrolloje, pastaj shkarkoje si PDF. Formati: Kosovë, shqip."}
      </T>

      {/* 10.12: një CV që s'është përmirësuar ende (pika në paragraf, aftësi pa grupe) merr ftesën "Përmirësoje". */}
      {cvId && !eshtePermiresuar(cv) ? (
        <Karta style={styles.kartaEPermiresimit}>
          <T pesha="trashe" madhesia={17}>
            Përmirësoje me AI
          </T>
          <T zbehur madhesia={14}>
            Pikat me folje veprimi dhe vend për numra, aftësitë në grupe, projektet me teknologji. Sheh çka ndryshoi dhe pse
            para se ta ruash. AI-ja s&apos;shpik asgjë.
          </T>
          <Butoni
            teksti="Përmirësoje"
            ikona={{ ios: "sparkles", android: "auto_awesome" }}
            onPress={() => router.push({ pathname: "/cv/permireso", params: { id: cvId } })}
          />
        </Karta>
      ) : null}

      {CV_PAS_DEMO_DAY_HAPUR && (
        <>
      <T pesha="trashe" style={styles.nentitull}>
        Formati
      </T>
      <View style={styles.chips}>
        {FORMATET.map((f) => {
          const zgjedhur = formati === f.id;
          return (
            <Prekshme
              key={f.id}
              onPress={() => rishkruaj(f.id, gjuha)}
              disabled={dukeGjeneruar}
              accessibilityRole="button"
              accessibilityState={{ selected: zgjedhur, disabled: dukeGjeneruar }}
              style={[styles.chip, { backgroundColor: zgjedhur ? t.teksti : t.karta, borderColor: t.vija }]}
            >
              <T pesha="mesme" ngjyra={zgjedhur ? t.sfondi : t.teksti} madhesia={13}>
                {f.emri}
              </T>
            </Prekshme>
          );
        })}
      </View>

      <T pesha="trashe" style={styles.nentitull}>
        Gjuha
      </T>
      <SegmentedControl
        values={GJUHET.map((g) => g.emri)}
        selectedIndex={GJUHET.findIndex((g) => g.id === gjuha)}
        enabled={!dukeGjeneruar}
        onChange={(e) => rishkruaj(formati, GJUHET[e.nativeEvent.selectedSegmentIndex].id)}
        appearance={t.errët ? "dark" : "light"}
        tintColor={ngjyraESegmentit(t)}
        accessibilityLabel="Gjuha e CV-së"
      />
        </>
      )}

      {/* Dizajni (Genti, 30.11): miniaturat e faqes; zgjedhja mbahet për këtë version. ATS mbetet i thjeshtë. */}
      <T pesha="trashe" style={styles.nentitull}>
        Dizajni
      </T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dizajnet} style={styles.dizajnetJashte}>
        {[...(stili ? [{ id: "imi" as const, emri: "Si CV-ja ime", pershkrimi: "Dizajni yt, teksti i përmirësuar" }] : []), ...DIZAJNET].map((d) => (
          <MiniaturaEDizajnit
            key={d.id}
            dizajni={d.id}
            emri={d.emri}
            pershkrimi={d.pershkrimi}
            zgjedhur={dizajni === d.id}
            ngjyra={stili?.ngjyra ?? "#1F3A5F"}
            stili={stili}
            onPress={() => {
              prekja.zgjedhje();
              setDizajni(d.id);
              setShenimiIDizajnit(null);
              if (cvId) AsyncStorage.setItem(`${CELESI_I_DIZAJNIT}${cvId}`, d.id).catch(() => {});
            }}
          />
        ))}
      </ScrollView>
      {shenimiIDizajnit && (
        <T zbehur madhesia={13}>
          {shenimiIDizajnit}
        </T>
      )}
      {(formati === "ats" || dizajni === "thjeshte") && (
        <T zbehur madhesia={13}>
          Pa ngjyrë dhe pa kolona, që sistemet e punëdhënësve (ATS) ta lexojnë pa gabime. Edhe Karriera lexohet nga ATS-ja.
        </T>
      )}

      <View style={styles.kryeParapamjes}>
        <T pesha="trashe">Parapamja</T>
        {dukeGjeneruar ? <ActivityIndicator color={t.zbehur} /> : null}
      </View>

      <ParapamjaECV
        cv={cv}
        formati={formati}
        gjuha={gjuha}
        paEmer={
          <T pesha="trashe" madhesia={17} ngjyra={provoiEmrin ? t.keq : t.zbehur}>
            Emri yt mungon · shtoje më poshtë
          </T>
        }
      />

      {cv.pervoja.some((p) => p.nga_ai) || cv.projektet.some((p) => p.nga_ai) ? (
        <View style={styles.shenim}>
          <T pesha="trashe" madhesia={12}>
            AI
          </T>
          <T zbehur madhesia={12} style={styles.flex}>
            Rreshtat me AI u rishkruan nga AI-ja. Kontrolloji para se ta dërgosh CV-në.
          </T>
        </View>
      ) : null}
      {cvId ? <RaportoAI burimi="cv_krijuar" objektId={cvId} pjesa="CV-ja e krijuar me AI" teksti={cv.profili} /> : null}

      {formati === "ats" ? (
        <T zbehur madhesia={12} style={styles.shenimATS}>
          Formati ATS përdor një paraqitje të thjeshtë, me një kolonë, për lexim nga sistemet automatike.
        </T>
      ) : null}

      {!kaEmer(cv.emri) ? (
        <Karta style={styles.kartaEEmrit}>
          <T pesha="trashe">Shto emrin tënd</T>
          <T zbehur madhesia={13}>
            Pa emër, CV-ja s&apos;mund të dërgohet. Ruhet si version i ri, pastaj e shkarkon.
          </T>
          <TextInput
            ref={fushaEEmrit}
            value={emriIRi}
            onChangeText={setEmriIRi}
            onSubmitEditing={shtoEmrin}
            placeholder="Emri dhe mbiemri"
            placeholderTextColor={t.zbehur}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            autoCorrect={false}
            maxLength={80}
            returnKeyType="done"
            accessibilityLabel="Emri dhe mbiemri në kokën e CV-së"
            style={[
              styles.input,
              { color: t.teksti, borderColor: provoiEmrin && !kaEmer(emriIRi) ? t.keq : t.vija, backgroundColor: t.sfondi },
            ]}
          />
          {provoiEmrin && !kaEmer(emriIRi) ? (
            <T ngjyra={t.keq} madhesia={13} accessibilityLiveRegion="polite">
              Shkruaj emrin dhe mbiemrin (të paktën 2 shkronja).
            </T>
          ) : null}
          <Prekshme
            onPress={shtoEmrin}
            disabled={dukeRuajturEmrin}
            accessibilityRole="button"
            accessibilityState={{ busy: dukeRuajturEmrin }}
            accessibilityLabel="Shtoje emrin në CV"
            style={[styles.butonIVogel, { backgroundColor: t.teksti, opacity: dukeRuajturEmrin ? 0.7 : 1 }]}
          >
            {dukeRuajturEmrin ? (
              <ActivityIndicator color={t.sfondi} />
            ) : (
              <T pesha="trashe" madhesia={14} ngjyra={t.sfondi}>
                Shtoje në CV
              </T>
            )}
          </Prekshme>
        </Karta>
      ) : null}

      <Prekshme
        onPress={shkarkoPDF}
        disabled={dukeGjeneruar}
        accessibilityRole="button"
        accessibilityLabel="Shkarko PDF"
        style={[styles.buton, { backgroundColor: t.teksti, opacity: dukeGjeneruar ? 0.7 : 1 }]}
      >
        {dukeGjeneruar ? (
          <ActivityIndicator color={t.sfondi} />
        ) : (
          <>
            <Ikona emri={IKONAT.dokumenti} ngjyra={t.sfondi} />
            <T ngjyra={t.sfondi} pesha="trashe">
              Shkarko PDF
            </T>
          </>
        )}
      </Prekshme>

      {/* Nota e re vjen vetëm nga një analizë e vërtetë e këtij versioni (cv-review pranon edhe CV-të e krijuara). */}
      {cvId ? (
        <Prekshme
          onPress={() =>
            Alert.alert(
              "Ta analizoj këtë version?",
              "Nëse ky version s'është analizuar ende, AI-ja e lexon dhe i jep notë të re. Përdor një nga 5 analizat e tua të sotme.",
              [
                { text: "Anulo", style: "cancel" },
                { text: "Analizo", onPress: () => router.push({ pathname: "/cv/analiza", params: { id: cvId } }) },
              ],
            )
          }
          accessibilityRole="button"
          accessibilityHint="Përdor një nga 5 analizat e sotme"
          style={[styles.butonDyte, { borderColor: t.vija }]}
        >
          <T pesha="trashe">Analizo këtë version</T>
        </Prekshme>
      ) : null}

      {/* Ndërtuesi e ruan vetë versionin; "Ruaje" duhet vetëm pas një formati/gjuhe të re (pas Demo Day-t). */}
      {CV_PAS_DEMO_DAY_HAPUR && (
        <Prekshme
          onPress={ruaje}
          disabled={dukeRuajtur}
          accessibilityRole="button"
          accessibilityLabel="Ruaje versionin"
          style={[styles.butonDyte, { borderColor: t.vija }]}
        >
          {dukeRuajtur ? <ActivityIndicator color={t.teksti} /> : <T pesha="trashe">Ruaje versionin</T>}
        </Prekshme>
      )}

      {/* Fundi i rrugës së CV-së (analiza → përmirëso → CV-ja e re): dalja e qartë (Flutura, 30.11). */}
      <Butoni teksti="Kthehu në Kreu" lloji="ghost" ikona={{ ios: "house", android: "home" }} onPress={() => router.navigate("/")} />

      <View style={styles.hapesira} />
    </Faqja>
  );
}

const CELESI_I_DIZAJNIT = "karriera.cv.dizajni.";

/** Miniatura e një dizajni: një faqe A4 e vogël me format-in e dizajnit (koka, kolona, vija), në stilin e bordit. */
function MiniaturaEDizajnit({
  dizajni,
  emri,
  pershkrimi,
  zgjedhur,
  ngjyra,
  stili,
  onPress,
}: {
  dizajni: Dizajni;
  emri: string;
  pershkrimi: string;
  zgjedhur: boolean;
  ngjyra: string;
  stili: StiliICV | null;
  onPress: () => void;
}) {
  const t = useTema();
  const vija = (gjeresia: `${number}%`, e_trashe = false) => (
    <View style={[styles.mVija, { width: gjeresia, backgroundColor: e_trashe ? "#3A3A3A" : "#CFCFCF", height: e_trashe ? 4 : 2 }]} />
  );
  // "Si CV-ja ime" me dy kolona ose koka me ngjyrë tregohet me shiritin e ngjyrës së vet.
  const imja = dizajni === "imi" && stili;
  const d = dizajni === "imi" ? "klasik" : dizajni;
  const theksi = d === "karriera" ? NGJYRAT_KARRIERA.theksi : null;
  return (
    <Prekshme
      accessibilityRole="radio"
      accessibilityState={{ checked: zgjedhur }}
      accessibilityLabel={`${emri}. ${pershkrimi}`}
      onPress={onPress}
      style={styles.miniatura}
    >
      <View style={[styles.faqja, { borderColor: zgjedhur ? t.teksti : t.vija, borderWidth: zgjedhur ? 2 : StyleSheet.hairlineWidth }]}>
        {imja && stili.faqosja === "dy_kolona" ? (
          <View style={styles.mRresht}>
            <View style={[styles.mAnesore, { backgroundColor: ngjyra }]} />
            <View style={styles.mTrupi}>
              {vija("70%", true)}
              {vija("90%")}
              {vija("80%")}
              {vija("60%", true)}
            </View>
          </View>
        ) : (
          <View style={[styles.mTrupi, d === "kompakt" && styles.mDendur]}>
            <View style={d === "klasik" ? styles.mQender : undefined}>{vija("65%", true)}</View>
            {d === "klasik" && <View style={[styles.mNdares, { backgroundColor: imja ? ngjyra : "#3A3A3A" }]} />}
            {theksi && <View style={[styles.mNdares, { backgroundColor: theksi }]} />}
            {theksi ? <View style={[styles.mVija, { width: "35%", height: 2, backgroundColor: NGJYRAT_KARRIERA.theksiTekst }]} /> : null}
            {vija("90%")}
            {vija("80%")}
            {d === "kompakt" && vija("90%")}
            {theksi ? <View style={[styles.mVija, { width: "30%", height: 2, backgroundColor: NGJYRAT_KARRIERA.theksiTekst }]} /> : vija("50%", true)}
            {vija("85%")}
            {d === "kompakt" && vija("70%")}
          </View>
        )}
      </View>
      <T pesha={zgjedhur ? "trashe" : "gjysme"} madhesia={13} numberOfLines={1} style={styles.mEmri}>
        {emri}
      </T>
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  dizajnetJashte: { marginHorizontal: -20 },
  dizajnet: { gap: 12, paddingHorizontal: 20, paddingVertical: 4 },
  miniatura: { width: 84, alignItems: "center", gap: 6 },
  faqja: { width: 84, height: 119, borderRadius: 8, backgroundColor: "#FFFFFF", overflow: "hidden" },
  mRresht: { flexDirection: "row", flex: 1 },
  mAnesore: { width: 24 },
  mTrupi: { flex: 1, padding: 8, gap: 5 },
  mDendur: { gap: 3, padding: 6 },
  mQender: { alignItems: "center" },
  mNdares: { height: 1, marginVertical: 1 },
  mVija: { borderRadius: 1 },
  mEmri: { textAlign: "center" },
  flex: { flex: 1 },
  bosh: { marginTop: 16, gap: 8 },
  kartaEEmrit: { gap: 8 },
  kartaEPermiresimit: { gap: 10, marginTop: 18 },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontFamily: SHKRONJAT.normal,
  },
  butonIVogel: {
    alignSelf: "flex-start",
    minHeight: 44,
    borderRadius: 22,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  nentitull: { marginTop: 22, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 30,
    paddingHorizontal: 15,
    minHeight: 44,
    justifyContent: "center",
  },
  kryeParapamjes: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 26,
    marginBottom: 12,
  },
  shenim: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 14 },
  shenimATS: { marginTop: 12 },
  buton: {
    minHeight: 54,
    borderRadius: 30,
    marginTop: 24,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  butonDyte: {
    minHeight: 52,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 30,
    marginTop: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  hapesira: { height: 30 },
});
