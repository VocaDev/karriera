import { Link, useFocusEffect, type Href } from "expo-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { IKONA_BISEDA } from "@/components/ftesat/ButoniIBisedave";
import { useFtesatETeReja } from "@/components/ftesat/useFtesatETeReja";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { hapetVecoria } from "@/components/RreshtiVecorise";
import SotMysafir from "@/components/SotMysafir";
import { Pulsi, Vije } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { RrugaEMadhe } from "@/components/RrugaEGatishmerise";
import { titujtEPare } from "@/components/titujtEPuneve";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { listoVersionet, type CvRresht } from "@/lib/cv";
import { gatishmeriaEFundit, historiaEPunes, kontrolletEFundit, type Gatishmeria, type KontrollEFundit, type Prova } from "@/lib/gati";
import { lexoProgresinMeso, mesoPerPunen, rrugaMesoMe } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import { bashkoPunetEMia } from "@/components/punetPerGatishmeri";
import { intervistaEFunditPerPune, lexoHistorikun } from "@/lib/intervista/klienti";
import { prekja } from "@/lib/prekja";
import { paInternet, PA_INTERNET_SHKURT } from "@/lib/mesazhet";
import { KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { listoPunet, type Puna } from "@/lib/punet";
import { listoTeRuajturatMePune, type PunaERuajtur } from "@/lib/ruajtura";
import { useSesioni } from "@/lib/sesioni";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";
import { tekstiIGjendjes, VECORITE, type Vecoria } from "@/lib/vecorite";
import StreakKarta from "@/components/StreakKarta";
import { ditaLokale, javaJote } from "@/lib/streak";
import { lexoDitet } from "@/lib/streak-ruajtja";
import { riplanifikoAfatet } from "@/lib/kujtesat";
import { NE_EXPO_GO, useGjendjaEPushit } from "@/lib/push";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { afatiIPunes } from "@/components/afati";
import { UnazaEGatishmerise } from "@/components/GatiPjeset";
import { perputhja } from "@/lib/filtri-punet";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "@/lib/kategorite";
import { kaIntervistePerPune, ndryshimiIJaves, pershendetja, qeHereEFundit, tekstiIJaves } from "@/lib/kreu-logjika";
import { useProfiliDetajet } from "@/lib/profili-detajet";
import { kontekstiNgaProfili } from "@/lib/profili-kontekst";
import { eshteAferMeje } from "@/lib/qytetet";

const DITET = ["E diel", "E hënë", "E martë", "E mërkurë", "E enjte", "E premte", "E shtunë"];
const MUAJT = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];

function dataSot(): string {
  const d = new Date();
  return `${DITET[d.getDay()]}, ${d.getDate()} ${MUAJT[d.getMonth()]}`;
}

// Çdo burim lexohet vetë: null = ende pa ardhur, { ok: false } = dështoi, { ok: true } = ka të dhëna.
// Kështu një burim që dështon s'e mbyt gjithë ekranin.
type Burimi<T> = null | { ok: true; v: T } | { ok: false };

function veco(celesi: Vecoria["celesi"]): Vecoria {
  const v = VECORITE.find((x) => x.celesi === celesi);
  if (!v) throw new Error(`Mungon veçoria "${celesi}" te VECORITE`);
  return v;
}

type HapiTjeter = { titulli: string; pershkrimi: string; href: Href | null; butoni: string; shenim?: string };

// Mysafiri sheh Kreun e vet (çka bën Karriera, "Krijo llogari", punët); kërkuesi gjendjen e tij.
export default function Sot() {
  const { mysafir } = useSesioni();
  return mysafir ? <SotMysafir /> : <SotIKerkuesit />;
}

// Kreu (bordi, ekrani 41): gjendja e vërtetë e përdoruesit te rruga CV → Përputhja → Intervista → Mëso → Gati,
// hapi tjetër, dhe punët e fundit.
// "Java jote" (UX #4): 3 ditë praktikë në javë nga ditët me kartë praktike (telefoni) ose intervistë të mbyllur. Pa numra të shpikur.
function SotIKerkuesit() {
  const { profili, sesioni } = useSesioni();
  const uid = sesioni?.user.id ?? null;
  const t = useTema();
  const njofto = useNjoftim();
  const [cvt, setCvt] = useState<Burimi<CvRresht[]>>(null);
  const [teRuajturat, setTeRuajturat] = useState<Burimi<PunaERuajtur[]>>(null);
  const [punet, setPunet] = useState<Burimi<Puna[]>>(null);
  const [kontrollet, setKontrollet] = useState<Burimi<KontrollEFundit[]>>(null);
  const [intervistat, setIntervistat] = useState<Burimi<number>>(null); // 0 ose 1: a ka të paktën një të mbaruar
  const [ditetEPraktikes, setDitetEPraktikes] = useState<string[] | null>(null); // null = ende pa u lexuar
  const [rifreskim, setRifreskim] = useState(false);
  const [iPunes, setIPunes] = useState(0);
  const [rezultati, setRezultati] = useState<{ puna_id: string; r: Gatishmeria | null; historia: Prova[] } | null>(null);
  const [intervistatSipasPunes, setIntervistatSipasPunes] = useState<Map<string, string | null>>(() => new Map());
  const { profili: detajet } = useProfiliDetajet(uid);
  // "Si funksionon Karriera?" (UX #14): 7 ditët e para të llogarisë, derisa ta mbyllësh me ×.
  const [siFunksiononMbyllur, setSiFunksiononMbyllur] = useState(true);
  const [llogariERe, setLlogariERe] = useState(false);
  const krijuarMe = sesioni?.user.created_at ?? "";
  useEffect(() => {
    const krijuar = Date.parse(krijuarMe);
    const eRe = !Number.isNaN(krijuar) && Date.now() - krijuar < 7 * 24 * 3600 * 1000;
    if (!uid || !eRe) return;
    let aktiv = true;
    AsyncStorage.getItem(`karriera.kreu.si-funksionon.${uid}`)
      .then((v) => {
        if (!aktiv) return;
        setLlogariERe(true);
        setSiFunksiononMbyllur(v === "1");
      })
      .catch(() => {});
    return () => {
      aktiv = false;
    };
  }, [uid, krijuarMe]);
  function mbyllSiFunksionon() {
    prekja.zgjedhje();
    setSiFunksiononMbyllur(true);
    if (uid) AsyncStorage.setItem(`karriera.kreu.si-funksionon.${uid}`, "1").catch(() => {});
  }
  // "Që herën e fundit": vizita e mëparshme lexohet një herë kur hapet Kreu, pastaj ruhet kjo.
  const [heraEFundit, setHeraEFundit] = useState<string | null>(null);
  useEffect(() => {
    if (!uid) return;
    const celesi = `karriera.kreu.vizita.${uid}`;
    let aktiv = true;
    AsyncStorage.getItem(celesi)
      .then((v) => {
        if (aktiv) setHeraEFundit(v);
        return AsyncStorage.setItem(celesi, new Date().toISOString());
      })
      .catch(() => {});
    return () => {
      aktiv = false;
    };
  }, [uid]);
  const progresiMeso = useLeximin(lexoProgresinMeso, uid ?? "mysafir", !!uid);
  const ftesatETeReja = useFtesatETeReja(); // cila punë në proces tregohet te karta e rrugës (kur ka disa)

  // Lexon burimet nga Supabase (RLS kthen vetëm të miat). Kthen true nëse të gjitha u lexuan.
  const ngarko = useCallback(async (): Promise<boolean> => {
    const [c, r, p, g, i] = await Promise.allSettled([
      meKohe(listoVersionet(), KOHA_E_LEXIMIT),
      meKohe(listoTeRuajturatMePune(), KOHA_E_LEXIMIT),
      meKohe(listoPunet(), KOHA_E_LEXIMIT),
      meKohe(kontrolletEFundit(10), KOHA_E_LEXIMIT),
      meKohe(lexoHistorikun(30), KOHA_E_LEXIMIT),
    ]);
    const lokale = uid ? await lexoDitet(uid) : [];
    const ngaIntervistat = i.status === "fulfilled" ? i.value.map((r) => ditaLokale(new Date(r.data))) : null;
    // Kur historiku s'lexohet, ditët e lexuara më parë mbeten: vargu s'bie nga një lexim i dështuar.
    setDitetEPraktikes((m) => (ngaIntervistat ? [...lokale, ...ngaIntervistat] : [...new Set([...(m ?? []), ...lokale])]));
    // Një burim që dështon (p.sh. pa internet) e lë atë që e kishim lexuar më parë: ekrani s'zbrazet.
    setCvt((m) => (c.status === "fulfilled" ? { ok: true, v: c.value } : m?.ok ? m : { ok: false }));
    setTeRuajturat((m) => (r.status === "fulfilled" ? { ok: true, v: r.value } : m?.ok ? m : { ok: false }));
    setPunet((m) => (p.status === "fulfilled" ? { ok: true, v: p.value } : m?.ok ? m : { ok: false }));
    setKontrollet((m) => (g.status === "fulfilled" ? { ok: true, v: g.value } : m?.ok ? m : { ok: false }));
    setIntervistat((m) => (i.status === "fulfilled" ? { ok: true, v: Math.min(i.value.length, 1) } : m?.ok ? m : { ok: false }));
    return [c, r, p, g, i].every((x) => x.status === "fulfilled");
  }, [uid]);

  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );

  // Interneti u kthye: rifreskon vetë.
  const { kaInternet } = useRrjeti(() => {
    ngarko();
  });

  // Tërheqja poshtë: rrotullimi i sistemit qëndron sa zgjat leximi i vërtetë.
  async function rifresko() {
    if (!kaInternet) {
      // Pa internet s'ka çka të pritet: asnjë rrotë, vetëm njoftimi; ç'kemi në ekran mbetet.
      prekja.gabim();
      njofto(paInternet("po t'i shfaqim të dhënat që i pe herën e fundit").cfare, "gabim");
      return;
    }
    setRifreskim(true);
    const ok = await ngarko();
    setRifreskim(false);
    if (!ok) {
      prekja.gabim();
      njofto("Disa gjëra s'u lexuan. Tërhiqe poshtë dhe provojmë sërish.", "gabim");
    }
  }

  // ---------- Gjendja e përdoruesit ----------
  const versionet = cvt?.ok ? cvt.v : null;
  const iAnalizuar = versionet?.find((v) => v.nota !== null) ?? null; // versionet vijnë më i riu i pari
  const listaEPuneve = punet?.ok ? punet.v : null;
  // null = ende s'dihet. Nga këto vjen edhe lista e hapave, edhe "Hapi tjetër".
  const kaKontroll = kontrollet?.ok ? kontrollet.v.length > 0 : null;
  const kaIntervista = intervistat?.ok ? intervistat.v > 0 : null;
  const kaCv = (versionet?.length ?? 0) > 0;
  // Hapat me radhë: CV, Përputhja, Intervista. CV-ja mjafton (analiza është sugjerim paralel, jo portë: UX #2).
  const hapiMbaruar = !kaCv ? 0 : kaKontroll !== true ? 1 : kaIntervista !== true ? 2 : 3;

  const cvVecoria = veco("cv");

  // Rreshti i vetëm i CV-së (UX #11, #14): pa "v2 · analizuar", vetëm çka i duhet njeriut.
  let nenCV: string;
  if (cvt === null) nenCV = "Po lexohet…";
  else if (versionet === null) nenCV = kaInternet ? "S'u lexua. Tërhiqe poshtë për të provuar përsëri." : PA_INTERNET_SHKURT;
  else if (versionet.length === 0) nenCV = "Ende pa CV · ngarkoje ose ndërto një me 5 pyetje";
  else if (iAnalizuar) nenCV = `CV-ja jote · ${iAnalizuar.nota}/100`;
  else nenCV = "CV-ja jote · pa analizë ende";

  // Punët për të cilat po përgatitesh (Genti, 28.11): të ruajturat + ato me rezultat. Karta tregon njërën, me ndërrues.
  const kontrolletOk = kontrollet?.ok ? kontrollet.v : [];
  const punetNeProces = bashkoPunetEMia(
    teRuajturat?.ok ? teRuajturat.v : [],
    new Map(kontrolletOk.map((k) => [k.puna_id, k.perqindja])),
    kontrolletOk,
  );
  const iPuneseZgjedhur = punetNeProces.length ? iPunes % punetNeProces.length : 0;
  const punaNeProces = punetNeProces[iPuneseZgjedhur] ?? null;
  // Rezultati i fundit i punës së zgjedhur (për hapin Mëso: çka mungon, dhe a erdhi nga intervista).
  const idEPunes = punaNeProces && punaNeProces.perqindja !== null ? punaNeProces.puna_id : null;
  const rezultatiNePritje = idEPunes !== null && rezultati?.puna_id !== idEPunes;
  const rezultatiIPunes = idEPunes !== null && rezultati?.puna_id === idEPunes ? rezultati.r : null;
  const dataEIntervistes = idEPunes ? intervistatSipasPunes.get(idEPunes) ?? null : null;
  const kaIntervistePerPunen = kaIntervistePerPune(dataEIntervistes, rezultatiIPunes?.burimi);
  const meso = mesoPerPunen(rezultatiIPunes?.mungon ?? [], progresiMeso.teDhenat ?? new Map());

  // Hapi i rrugës për punën e zgjedhur, dhe "Hapi tjetër" që e ndjek gjithmonë atë hap (s'ka më "Mëso" në rrugë
  // dhe "Praktiko" te hapi tjetër):
  //   0 CV        → Ngarko CV-në
  //   1 Përputhja → Shih sa je gati për <punën>      (ose: ruaj një punë, kur s'ka asnjë)
  //   2 Intervista→ Praktiko intervistën për <punën>
  //   3 Mëso      → Mëso: <aftësia e parë që mungon>
  //   4 Gati      → Apliko për <punën>
  // CV-ja hapet vetëm kur veçoria është gati; përndryshe tregojmë gjendjen e saj, jo një buton të vdekur.
  const cvHref: Href | null = hapetVecoria(cvVecoria) ? "/cv" : null;
  const cvShenim = tekstiIGjendjes(cvVecoria.gjendja);
  let hapiIRruges = hapiMbaruar;
  let tjeter: HapiTjeter | null = null;
  if (versionet !== null && kaKontroll !== null && kaIntervista !== null && teRuajturat !== null && !rezultatiNePritje) {
    if (versionet.length === 0) {
      hapiIRruges = 0;
      tjeter = { titulli: "Ngarko CV-në", pershkrimi: "Një herë; pastaj shohim sa je gati për çdo punë.", href: cvHref, butoni: "Hap CV-në", shenim: cvShenim };
    } else if (!punaNeProces) {
      hapiIRruges = 1;
      tjeter = { titulli: "Ruaj një punë që të intereson", pershkrimi: "Pastaj shohim sa je gati për të.", href: "/pune", butoni: "Hap punët" };
    } else if (punaNeProces.perqindja === null) {
      hapiIRruges = 1;
      tjeter = {
        titulli: `Shih sa je gati për ${punaNeProces.titulli}`,
        pershkrimi: "A jam gati?",
        href: { pathname: "/gati/[id]", params: { id: punaNeProces.puna_id } },
        butoni: "",
      };
    } else if (!kaIntervistePerPunen) {
      hapiIRruges = 2;
      tjeter = {
        titulli: `Praktiko intervistën për ${punaNeProces.titulli}`,
        pershkrimi: "Intervista",
        href: { pathname: "/intervista", params: { puna: punaNeProces.puna_id } } as unknown as Href,
        butoni: "",
      };
    } else if (!meso.gati && (rezultatiIPunes?.mungon.length ?? 0) > 0) {
      hapiIRruges = 3;
      const ePara = rezultatiIPunes?.mungon[0]?.aftesia ?? "";
      tjeter = {
        titulli: `Mëso: ${ePara}`,
        pershkrimi: dataEIntervistes && rezultatiIPunes?.burimi === "cv" && Date.parse(rezultatiIPunes.krijuar_me) > Date.parse(dataEIntervistes)
          ? "Ke një vlerësim më të ri nga CV-ja. Praktiko sërish pas ushtrimit."
          : `Burime falas për ${punaNeProces.titulli}`,
        href: rrugaMesoMe({ aftesi: ePara, puna: punaNeProces.puna_id }),
        butoni: "",
      };
    } else {
      hapiIRruges = 4;
      tjeter = {
        titulli: `Je gati: apliko për ${punaNeProces.titulli}`,
        pershkrimi: "Gati",
        href: { pathname: "/pune/[id]", params: { id: punaNeProces.puna_id } },
        butoni: "",
      };
    }
  }

  const historiaEPunes_ = idEPunes !== null && rezultati?.puna_id === idEPunes ? rezultati.historia : [];
  const javaETekstit = tekstiIJaves(ndryshimiIJaves(historiaEPunes_, new Date()));
  // "Që herën e fundit" (UX #1): punët e reja (për ty = i përshtaten profilit) dhe afati më i afërt i një pune të ruajtur.
  const kontekstiIProfilit = kontekstiNgaProfili(detajet);
  const idteERuajtura = new Set((teRuajturat?.ok ? teRuajturat.v : []).map((r) => r.puna_id));
  const afatet = (listaEPuneve ?? [])
    .filter((p) => idteERuajtura.has(p.id) && p.aktive && p.afati)
    .map((p) => afatiIPunes(p.afati as string).diteMbeten)
    .filter((d) => d >= 0);
  const rreshtiIRi = qeHereEFundit({
    heraEFundit,
    punet: (listaEPuneve ?? []).map((p) => ({
      krijuar_me: p.krijuar_me,
      perTy:
        !!kontekstiIProfilit &&
        !kontekstiIProfilit.bosh &&
        perputhja(p, kontekstiIProfilit, {
          kategoria: (x: Puna) => kategoriaEPunes(x.titulli, x.private ? null : x.roli),
          emriIKategorise: (k) => EMRAT_E_KATEGORIVE[k],
          neQytet: eshteAferMeje,
        }).pike > 0,
    })),
    afatiMeIAfert: afatet.length ? Math.min(...afatet) : null,
  });

  // Kujtesat e afateve (UX #5): riplanifikohen kur ndryshojnë punët e ruajtura, afatet ose %.
  const punetMeAfat = (listaEPuneve ?? [])
    .filter((p) => idteERuajtura.has(p.id) && p.aktive && !!p.afati)
    .map((p) => ({
      id: p.id,
      titulli: p.titulli,
      kompania: p.kompania,
      afati: p.afati as string,
      perqindja: kontrolletOk.find((k) => k.puna_id === p.id)?.perqindja ?? null,
    }));
  const celesiIAfateve = JSON.stringify(punetMeAfat);
  const push = useGjendjaEPushit(uid);
  const afatetGati = listaEPuneve !== null && teRuajturat?.ok === true;
  const afatetNgaServeri = !NE_EXPO_GO && push.konfirmuar;
  useEffect(() => {
    if (!afatetGati) return;
    void riplanifikoAfatet(afatetNgaServeri ? [] : (JSON.parse(celesiIAfateve) as typeof punetMeAfat)).catch(() => {});
  }, [afatetGati, afatetNgaServeri, celesiIAfateve]);

  useEffect(() => {
    if (!idEPunes) return;
    let aktiv = true;
    void meKohe(gatishmeriaEFundit(idEPunes), KOHA_E_LEXIMIT).then(
      (r) => { if (aktiv) setRezultati((m) => ({ puna_id: idEPunes, r, historia: m?.puna_id === idEPunes ? m.historia : [] })); },
      () => { if (aktiv) setRezultati((m) => m?.puna_id === idEPunes ? m : { puna_id: idEPunes, r: null, historia: [] }); },
    );
    void meKohe(historiaEPunes(idEPunes, 8), KOHA_E_LEXIMIT).then(
      (historia) => { if (aktiv) setRezultati((m) => ({ puna_id: idEPunes, historia, r: m?.puna_id === idEPunes ? m.r : null })); },
      () => {},
    );
    void meKohe(intervistaEFunditPerPune(idEPunes), KOHA_E_LEXIMIT).then(
      (data) => { if (aktiv) setIntervistatSipasPunes((m) => new Map(m).set(idEPunes, data)); },
      () => {},
    );
    return () => { aktiv = false; };
  }, [idEPunes, kontrollet, intervistat]);

  return (
    <TabScroll onRefresh={rifresko} refreshing={rifreskim}>
      {(cvt?.ok || teRuajturat?.ok || punet?.ok || kontrollet?.ok) && (
        <ShiritiPaInternet teksti={paInternet("po t'i shfaqim të dhënat që i pe herën e fundit").cfare} />
      )}
      {/* Përshëndetja, pa kartë (UX #1): emri dhe data. */}
      <View style={styles.pershendetja}>
        <T zbehur madhesia={17}>
          {pershendetja(new Date().getHours())}
          {profili?.emri ? `, ${profili.emri.split(" ")[0]}` : ""}
        </T>
        <T zbehur madhesia={13}>
          {dataSot()}
        </T>
      </View>

      <Heroja
        puna={punaNeProces}
        sa={punetNeProces.length}
        iZgjedhur={iPuneseZgjedhur}
        java={javaETekstit}
        ngarkon={kontrollet === null || teRuajturat === null}
        tjetra={() => {
          prekja.zgjedhje();
          setIPunes((i) => (i + 1) % Math.max(punetNeProces.length, 1));
        }}
        mbrapa={() => {
          prekja.zgjedhje();
          setIPunes((i) => (i - 1 + Math.max(punetNeProces.length, 1)) % Math.max(punetNeProces.length, 1));
        }}
      />

      {llogariERe && !siFunksiononMbyllur && (
        <View style={[styles.siFunksionon, { backgroundColor: t.karta, borderColor: t.vija }]}>
          <Link href={"/si-funksionon" as Href} asChild>
            <Prekshme accessibilityRole="button" accessibilityLabel="Si funksionon Karriera? 30 sekonda" style={styles.siFunksiononTeksti}>
              <Pllaka emri={{ ios: "questionmark", android: "help_outline" }} />
              <View style={styles.flex}>
                <T pesha="trashe" madhesia={15.5}>
                  Si funksionon Karriera?
                </T>
                <T zbehur madhesia={13}>
                  30 sekonda, 3 hapa
                </T>
              </View>
            </Prekshme>
          </Link>
          <Prekshme accessibilityRole="button" accessibilityLabel="Mos e shfaq më" hitSlop={6} onPress={mbyllSiFunksionon} style={styles.mbyllRreshtin}>
            <Ikona emri={{ ios: "xmark", android: "close" }} madhesia={15} ngjyra={t.zbehur} />
          </Prekshme>
        </View>
      )}

      {rreshtiIRi && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.body} style={styles.qeHereEFundit}>
          {rreshtiIRi}
        </T>
      )}

      {/* Ftesat nga kompanitë sipër gjithçkaje (UX #8): Profili s'mjafton, kërkuesi duhet ta shohë menjëherë. */}
      {ftesatETeReja > 0 && (
        <Link href={"/ftesat" as Href} asChild>
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel={`${ftesatETeReja} ${ftesatETeReja === 1 ? "ftesë ose mesazh i ri" : "ftesa ose mesazhe të reja"} nga kompanitë. Hap ftesat.`}
          >
            <Karta style={[styles.rreshtKarte, { borderWidth: 1.5, borderColor: t.teksti }]}>
              <Pllaka emri={IKONA_BISEDA} />
              <View style={styles.flex}>
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                  {ftesatETeReja === 1 ? "Një kompani të shkroi" : `${ftesatETeReja} ftesa ose mesazhe të reja`}
                </T>
                <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                  Ti mbetesh anonim derisa të vendosësh vetë
                </T>
              </View>
              <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
            </Karta>
          </Prekshme>
        </Link>
      )}

      <KartaERruges
        href={tjeter?.href ?? null}
        etiketa={tjeter ? `Hapi tjetër: ${tjeter.titulli}${punaNeProces ? `. Për ${punaNeProces.titulli}, ${punaNeProces.kompania}` : ""}` : "Rruga drejt punës"}
      >
        <T zbehur madhesia={SHKALLA_TEKSTIT.body}>
          Rruga drejt punës
        </T>
        <RrugaEMadhe tani={hapiIRruges} />
        {tjeter === null ? (
          cvt === null || teRuajturat === null || kontrollet === null || intervistat === null || rezultatiNePritje ? (
            <Pulsi>
              <View style={styles.skeleti} accessibilityLabel="Po lexohet gjendja jote">
                <Vije gjeresia="45%" lartesia={16} />
                <Vije gjeresia="90%" lartesia={12} />
              </View>
            </Pulsi>
          ) : (
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
              S&apos;u lexua gjendja jote. Tërhiqe poshtë për të provuar përsëri.
            </T>
          )
        ) : (
          <View style={styles.tjeter}>
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
              Hapi tjetër
            </T>
            {tjeter.href !== null ? (
              // Një buton i zi me hapin me fjalë (UX #1): veprimi i vetëm i ekranit.
              <View style={[styles.butoniIHapit, { backgroundColor: t.teksti }]}>
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.sfondi} style={styles.flex} numberOfLines={2}>
                  {tjeter.titulli}
                </T>
                <Ikona emri={SHIGJETA_E_MADHE} madhesia={20} ngjyra={t.sfondi} />
              </View>
            ) : (
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline}>
                {tjeter.titulli}
              </T>
            )}
            {tjeter.href === null && (
              <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} zbehur>
                {tjeter.shenim}
              </T>
            )}
          </View>
        )}
      </KartaERruges>

      {ditetEPraktikes !== null && (
        <StreakKarta java={javaJote(ditetEPraktikes, new Date())} sot={new Date()} />
      )}

      {/* "Gatishmëria jote": vetëm kontrollet e vërteta (tabela gatishmeria). Pa asnjë kontroll, blloku s'shfaqet. */}
      {kontrollet?.ok && kontrollet.v.length > 0 && (
        <View style={styles.gatishmeria}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} accessibilityRole="header">
            Gatishmëria jote
          </T>
          <Karta style={styles.lista}>
            {kontrollet.v.slice(0, 3).map((k, i, xs) => (
              <RreshtiIKontrollit key={k.puna_id} kontrolli={k} iFundit={i === xs.length - 1} />
            ))}
          </Karta>
        </View>
      )}

      {/* Lista e grupuar (UX #7): CV-ja, Punët dhe Përmbledhja në një kartë me vija të holla, si Cilësimet. */}
      <Karta style={styles.lista}>
      {cvHref !== null && (
        <Link href={cvHref} asChild>
          <Prekshme accessibilityRole="button" accessibilityLabel={`CV-ja ime. ${nenCV}`}>
            <View style={[styles.rreshtiIListes, { borderBottomColor: t.vija }]}>
              <Pllaka emri={IKONAT.dokumenti} />
              <View style={styles.flex}>
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                  CV-ja ime
                </T>
                <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                  {nenCV}
                </T>
              </View>
              <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
            </View>
          </Prekshme>
        </Link>
      )}

      <Link href="/pune" asChild>
        <Prekshme accessibilityRole="button" accessibilityLabel="Hap listën e punëve">
          <View style={[styles.rreshtiIListes, { borderBottomColor: t.vija }]}>
            <Pllaka emri={IKONAT.canta} />
            <View style={styles.flex}>
              {punet === null ? (
                <Pulsi>
                  <View style={styles.skeleti} accessibilityLabel="Po ngarkohen punët">
                    <Vije gjeresia="55%" lartesia={16} />
                    <Vije gjeresia="85%" lartesia={12} />
                  </View>
                </Pulsi>
              ) : listaEPuneve === null ? (
                <>
                  <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                    S&apos;u lexuan punët
                  </T>
                  <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                    Hape listën për të provuar përsëri
                  </T>
                </>
              ) : (
                <>
                  <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                    {listaEPuneve.length} punë në Karriera
                  </T>
                  <T zbehur madhesia={SHKALLA_TEKSTIT.caption} numberOfLines={2}>
                    {listaEPuneve.length === 0
                      ? "Ende s'ka shpallje"
                      : titujtEPare(listaEPuneve)}
                  </T>
                </>
              )}
            </View>
            <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
          </View>
        </Prekshme>
      </Link>

      <Link href="/permbledhja" asChild>
        <Prekshme accessibilityRole="button" accessibilityLabel="Hap përmbledhjen time">
          <View style={[styles.rreshtiIListes, styles.iFundit]}>
            <Pllaka emri={IKONAT.grafiku} />
            <View style={styles.flex}>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                Përmbledhja ime
              </T>
              <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                Rezultatet e fundit, edhe pa internet
              </T>
            </View>
            <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
          </View>
        </Prekshme>
      </Link>
      </Karta>
    </TabScroll>
  );
}

/**
 * Karta e rrugës: e gjitha preket (≥ 44 pt, etiketë për lexuesin e ekranit), me shigjetë poshtë djathtas në vend të
 * butonit "Hape" (Genti, 28.11). Pa hap që hapet, karta s'preket.
 */
/** Ikona e një rreshti në Kre: pllakë gri me ikonë të zezë (portokallia mbetet vetëm për progresin dhe hapin tjetër). */
function Pllaka({ emri }: { emri: { ios: string; android: string } }) {
  const t = useTema();
  return (
    <View style={[styles.pllaka, { backgroundColor: t.karta2 }]}>
      <Ikona emri={emri} madhesia={18} ngjyra={t.teksti} />
    </View>
  );
}

/**
 * Heroja e Kreut (UX #1): unaza me përqindjen e punës së zgjedhur, pa kartë, direkt mbi sfond; djathtas puna, kompania,
 * ndryshimi i javës dhe ndërruesi ‹ ›. Pa punë me numër: unaza bosh dhe një fjali që thotë çka të bësh.
 */
function Heroja({
  puna,
  sa,
  iZgjedhur,
  java,
  ngarkon,
  tjetra,
  mbrapa,
}: {
  puna: { puna_id: string; titulli: string; kompania: string; perqindja: number | null } | null;
  sa: number;
  iZgjedhur: number;
  java: string | null;
  ngarkon: boolean;
  tjetra: () => void;
  mbrapa: () => void;
}) {
  const t = useTema();
  if (ngarkon) {
    return (
      <Pulsi>
        <View style={styles.heroja} accessibilityLabel="Po lexohet gatishmëria jote">
          <View style={[styles.unazaBosh, { borderColor: t.karta2 }]} />
          <View style={[styles.flex, styles.skeleti]}>
            <Vije gjeresia="70%" lartesia={17} />
            <Vije gjeresia="45%" lartesia={13} />
          </View>
        </View>
      </Pulsi>
    );
  }
  const perqindja = puna?.perqindja ?? null;
  const pershkrimi = puna
    ? `${puna.titulli}, ${puna.kompania}. ${perqindja !== null ? `${perqindja} për qind gati` : "Ende pa kontroll"}${java ? `. ${java}` : ""}`
    : "Ende pa punë në proces";
  return (
    <View style={styles.heroja}>
      {perqindja !== null ? (
        puna && (
          <Link href={{ pathname: "/gati/[id]", params: { id: puna.puna_id } }} asChild>
            <Prekshme accessibilityRole="button" accessibilityLabel={`${pershkrimi}. Hap rezultatin`}>
              <UnazaEGatishmerise perqindja={perqindja} madhesia={120} />
            </Prekshme>
          </Link>
        )
      ) : (
        <View style={[styles.unazaBosh, { borderColor: t.karta2 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <T pesha="shumeTrashe" madhesia={30} zbehur maxFontSizeMultiplier={1.2}>
            ?
          </T>
        </View>
      )}
      <View style={styles.flex} accessible={perqindja === null || !puna} accessibilityLabel={pershkrimi}>
        {puna ? (
          <>
            <T pesha="trashe" madhesia={17} numberOfLines={2}>
              {puna.titulli}
            </T>
            <T zbehur madhesia={14} numberOfLines={1}>
              {puna.kompania}
            </T>
            {perqindja === null ? (
              <T zbehur madhesia={13.5}>
                Zgjidh një punë që të pëlqen dhe shiko sa larg je.
              </T>
            ) : (
              java && (
                <T pesha="gjysme" madhesia={13.5} ngjyra={java.startsWith("+") ? t.okTekst : java.startsWith("−") ? t.keq : t.zbehur}>
                  {java}
                </T>
              )
            )}
          </>
        ) : (
          <T zbehur madhesia={14.5}>
            Zgjidh një punë që të pëlqen dhe shiko sa larg je.
          </T>
        )}
        {sa > 1 && (
          <View style={styles.nderruesit}>
            <Prekshme accessibilityRole="button" accessibilityLabel="Puna e mëparshme" hitSlop={8} onPress={mbrapa} style={[styles.nderruesi, { backgroundColor: t.karta2 }]}>
              <Ikona emri={{ ios: "chevron.left", android: "chevron_left" }} madhesia={14} ngjyra={t.teksti} />
            </Prekshme>
            <T pesha="gjysme" madhesia={13} accessibilityLabel={`Puna ${iZgjedhur + 1} nga ${sa}`}>
              {iZgjedhur + 1}/{sa}
            </T>
            <Prekshme accessibilityRole="button" accessibilityLabel="Puna tjetër" hitSlop={8} onPress={tjetra} style={[styles.nderruesi, { backgroundColor: t.karta2 }]}>
              <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.teksti} />
            </Prekshme>
          </View>
        )}
      </View>
    </View>
  );
}

const SHIGJETA_E_MADHE = { ios: "arrow.right", android: "arrow_forward" } as const;

function KartaERruges({ href, etiketa, children }: { href: Href | null; etiketa: string; children: ReactNode }) {
  const permbajtja = (
    <Karta style={styles.qellimi}>
      {children}
    </Karta>
  );
  if (href === null) return permbajtja;
  return (
    <Link href={href} asChild>
      <Prekshme accessibilityRole="button" accessibilityLabel={etiketa} accessibilityHint="Hap hapin tjetër">
        {permbajtja}
      </Prekshme>
    </Link>
  );
}

// Një kontroll i fundit: titulli i punës, përqindja dhe ndryshimi kundrejt kontrollit të mëparshëm; hap ekranin e saj.
function RreshtiIKontrollit({ kontrolli, iFundit }: { kontrolli: KontrollEFundit; iFundit: boolean }) {
  const t = useTema();
  const { delta } = kontrolli;
  const ndryshimi = delta === null || delta === 0 ? null : `${delta > 0 ? "+" : "−"}${Math.abs(delta)}`;
  const etiketa = `${kontrolli.titulli}, ${kontrolli.kompania}: gati ${kontrolli.perqindja} për qind${
    delta === null || delta === 0 ? "" : `, ${delta > 0 ? "plus" : "minus"} ${Math.abs(delta)} nga herë e kaluar`
  }`;
  return (
    <Link href={{ pathname: "/gati/[id]", params: { id: kontrolli.puna_id } }} asChild>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel={etiketa}
        style={StyleSheet.flatten([
          styles.kontrolli,
          !iFundit && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.vija },
        ])}
      >
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} numberOfLines={1}>
            {kontrolli.titulli}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption} numberOfLines={1}>
            {kontrolli.kompania}
          </T>
        </View>
        <View style={styles.perqindja}>
          <T pesha="shumeTrashe" madhesia={SHKALLA_TEKSTIT.headline} maxFontSizeMultiplier={1.2} ngjyra={t.theksi}>
            {kontrolli.perqindja}%
          </T>
          {ndryshimi !== null && (
            <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={delta !== null && delta > 0 ? t.okTekst : t.keq}>
              {ndryshimi}
            </T>
          )}
        </View>
        <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
      </Prekshme>
    </Link>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  qellimi: { gap: 10, minHeight: 44 },
  perPunen: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: -4 },
  nderruesi: { flexDirection: "row", alignItems: "center", borderRadius: 999, minHeight: 44, minWidth: 44, justifyContent: "center" },
  pershendetja: { gap: 2 },
  heroja: { flexDirection: "row", alignItems: "center", gap: 18, paddingVertical: 6 },
  unazaBosh: { width: 120, height: 120, borderRadius: 60, borderWidth: 12, alignItems: "center", justifyContent: "center" },
  nderruesit: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
  qeHereEFundit: { marginTop: -4 },
  butoniIHapit: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16, minHeight: 52, marginTop: 4 },
  rreshtiIListes: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 16, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth },
  iFundit: { borderBottomWidth: 0 },
  siFunksionon: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingLeft: 14 },
  siFunksiononTeksti: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, minHeight: 56 },
  mbyllRreshtin: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginRight: 4 },
  pllaka: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tjeter: { gap: 4, marginTop: 4 },
  butoni: {
    marginTop: 8,
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 26,
    minHeight: 44,
    justifyContent: "center",
  },
  lista: { padding: 0, overflow: "hidden", borderRadius: 14 },
  gatishmeria: { gap: 10 },
  kontrolli: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 56 },
  perqindja: { alignItems: "flex-end", minWidth: 48 },
  rreshtKarte: { flexDirection: "row", alignItems: "center", gap: 12 },
  skeleti: { gap: 7, paddingVertical: 2 },
});
