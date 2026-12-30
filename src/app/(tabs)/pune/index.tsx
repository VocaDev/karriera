import { Link, Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, LinearTransition, useReducedMotion } from "react-native-reanimated";

import { etiketaEAfatit } from "@/components/afati";
import FletaEFiltrave from "@/components/FletaEFiltrave";
import RreshtiSillLinkun from "@/components/RreshtiSillLinkun";
import Vizatimi from "@/components/Vizatimi";
import { rrugaPraktikes } from "@/lib/praktika";
import KartaPunes from "@/components/KartaPunes";
import ButonatEKokesSePuneve from "@/components/KokaEPuneve";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { KartaSkelet } from "@/components/Skeleti";
import { GradientiSiper } from "@/components/TabEkrani";
import { IKONAT, Ikona, T } from "@/components/ui";
import {
  gjejQytetinTim,
  lejaEVendndodhjes,
  useAferMejeAktiv,
  useQytetiIm,
  vendosAferMeje,
} from "@/lib/afer-meje";
import { cvEFundit, gatishmeriaPerPune } from "@/lib/gati";
import { KOHA, LEHTESIMI } from "@/lib/levizja";
import { useKycja } from "@/lib/mysafiri";
import { prekja } from "@/lib/prekja";
import {
  filtriNgaProfili,
  filtroPunet,
  FILTRI_BOSH,
  numriIFiltrave,
  perputhja,
  renditSipasPerputhjes,
  type FiltriIPuneve,
} from "@/lib/filtri-punet";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "@/lib/kategorite";
import { useProfiliDetajet } from "@/lib/profili-detajet";
import { eshteAferMeje, vendiIPunes } from "@/lib/qytetet";
import { degjoPunetERe, listoPunet, merrPunenERe, type Puna } from "@/lib/punet";
import { lexoListenEPunes, ruajListenEPunes } from "@/lib/punet-kesh";
import { listoTeRuajturat, ndryshoYllin, useYjet } from "@/lib/ruajtura";
import { paInternet, tekstiIPlote, VONON } from "@/lib/mesazhet";
import { eshteGabimKohe, eshteGabimRrjeti, KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { aftesiteNeTekst, fushaTjeterNeTekst, kontekstiNgaProfili } from "@/lib/profili-kontekst";
import { useSesioni } from "@/lib/sesioni";
import { celes, normalizoAftesine } from "@/data/aftesite";
import { HAPESIRA, MIN_PREKJA, SHKALLA_TEKSTIT, SHKRONJAT, hijaELehte, useTema } from "@/lib/tema";

// Kur lista ndryshon (p.sh. erdhi një punë e re lart), kartat e tjera rrëshqasin poshtë në vend që të kërcejnë.
const LEVIZJA_E_LISTES = LinearTransition.duration(KOHA.mesme).easing(LEHTESIMI.levizje);
const HYRJA_E_PUNES_SE_RE = FadeIn.duration(KOHA.mesme).easing(LEHTESIMI.hyrje); // 220 ms (AGENTS.md, "Motion")

// Fusha e një pune për filtrin dhe përputhjen: nga titulli (si në server, WP7); punët e shtuara me link s'i besojnë rolit.
const fushaE = (p: Puna) => kategoriaEPunes(p.titulli, p.private ? null : p.roli);
const eHapur = (p: Puna) => etiketaEAfatit(p)?.kaloi !== true;
const NORMALIZIMI = { normalizo: normalizoAftesine, celes };
const KONTEKSTI_I_PERPUTHJES = { kategoria: fushaE, emriIKategorise: (k: keyof typeof EMRAT_E_KATEGORIVE) => EMRAT_E_KATEGORIVE[k], neQytet: eshteAferMeje };

/**
 * "Afër meje": 0 = qyteti yt, 1 = nga distanca ose për gjithë Kosovën (dalin gjithmonë, pas qytetit), null = jo afër.
 * Krahasimi bëhet në telefon me emrat e komunave (src/lib/qytetet.ts), pa koordinata.
 */
function renditjaAferMeje(qytetiIPunes: string, qytetiIm: string): 0 | 1 | null {
  const v = vendiIPunes(qytetiIPunes);
  if (v.qyteti === qytetiIm) return 0;
  return v.distance || v.gjitheKosova ? 1 : null;
}

// Kërkimi pa shenja: "prishtine" gjen "Prishtinë", "zyre" gjen "Zyrë".
function normalizo(teksti: string): string {
  return teksti
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

// Mesazhet e rrjetit (mesazhet.ts): lista që pe herën e fundit mbetet në ekran, ose s'ka ende asnjë të ruajtur.
const PA_INTERNET_ME_LISTE = paInternet("po t'i shfaqim punët që i pe herën e fundit");

// Punët (bordi, ekrani 09), për kërkuesin dhe mysafirin: lexon, ruan me ⭐, s'poston (këtë e bën punëdhënësi).
// Mysafiri lexon punët publike aktive (RLS anon); ⭐ i tij hap fletën "Krijo llogari që të ruash punët".
// Kërkimi dhe filtri i rolit: Edoniku.
export default function Punet() {
  const t = useTema();
  const stiliAktiv = { backgroundColor: t.karta2, borderColor: t.teksti, borderWidth: 1.5 };
  const qetesi = useReducedMotion();
  const njofto = useNjoftim();
  const { mysafir, sesioni } = useSesioni();
  // "Na trego për veten": plotëson filtrin herën e parë dhe rendit punët me "Pse të sugjerohet".
  const { profili: profiliDetajet } = useProfiliDetajet(sesioni?.user.id ?? null);
  // Truri i vogël i profilit (profili-kontekst.ts): fushat, vendi, llojet dhe aftësitë e normalizuara.
  const kontekstiIProfilit = useMemo(() => kontekstiNgaProfili(profiliDetajet, NORMALIZIMI), [profiliDetajet]);
  const { kyc } = useKycja();
  const [punet, setPunet] = useState<Puna[] | null>(null); // null = ende pa ardhur
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [rifreskim, setRifreskim] = useState(false);
  const [ePunesSeRe, setEPunesSeRe] = useState<string | null>(null);
  const uid = sesioni?.user.id ?? null;
  const { ids: teRuajturat } = useYjet(uid);
  const [kerkimi, setKerkimi] = useState("");
  const [filtri, setFiltri] = useState<FiltriIPuneve>(FILTRI_BOSH);
  const [filtriNgaProfiliU, setFiltriNgaProfiliU] = useState(false); // profili e plotëson filtrin vetëm një herë
  const [fletaHapur, setFletaHapur] = useState(false);
  if (kontekstiIProfilit && !filtriNgaProfiliU) {
    setFiltriNgaProfiliU(true);
    setFiltri(filtriNgaProfili(kontekstiIProfilit));
  }
  // "A jam gati?" te kartat: përqindja e fundit për çdo punë dhe a ka CV. Shtesë: pa internet kartat mbeten si më parë.
  const [gatiPerPune, setGatiPerPune] = useState<Map<string, number>>(() => new Map());
  // null = ende s'dihet (po lexohet ose pa internet): shiriti "Ngarko CV-në" del vetëm kur dihet që s'ka CV.
  const [kaCv, setKaCv] = useState<boolean | null>(null);
  // "Afër meje" (J10): qyteti ruhet vetëm në telefon; filtri vlen derisa ta fikësh ose të mbyllet app-i.
  const router = useRouter();
  const qytetiIm = useQytetiIm();
  const aferMejeNdezur = useAferMejeAktiv();
  const aferMeje = aferMejeNdezur && qytetiIm !== null;
  const [dukeGjeturQytetin, setDukeGjeturQytetin] = useState(false);

  // Kërkimi dhe roli; "Afër meje" sipër tyre (numri te chip-i numëron punët afër me këta filtra).
  const kontekstiIFiltrit = useMemo(() => ({ teRuajturat, kategoria: fushaE, neQytet: eshteAferMeje, eHapur }), [teRuajturat]);
  const filtroMeKerkim = useCallback(
    (lista: Puna[], f: FiltriIPuneve) => {
      const fjala = normalizo(kerkimi);
      return filtroPunet(lista, f, kontekstiIFiltrit).filter(
        (p) => fjala === "" || normalizo(`${p.titulli} ${p.kompania} ${p.qyteti}`).includes(fjala),
      );
    },
    [kerkimi, kontekstiIFiltrit],
  );
  const punetPaVendin = useMemo(() => (punet === null ? null : filtroMeKerkim(punet, filtri)), [punet, filtri, filtroMeKerkim]);
  // Përputhja me profilin (pa profil: 0 për të gjitha, renditja s'ndryshon).
  const perputhjet = useMemo(() => {
    const m = new Map<string, { pike: number; arsyet: string[] }>();
    if (!punet || !kontekstiIProfilit || kontekstiIProfilit.bosh) return m;
    const k = {
      ...KONTEKSTI_I_PERPUTHJES,
      aftesite: (p: Puna) => aftesiteNeTekst(kontekstiIProfilit, `${p.titulli} ${p.pershkrimi} ${p.aftesite.join(" · ")}`, NORMALIZIMI),
      fushaTjeter: (p: Puna) => fushaTjeterNeTekst(kontekstiIProfilit, `${p.titulli} ${p.pershkrimi}`, NORMALIZIMI),
    };
    for (const p of punet) m.set(p.id, perputhja(p, kontekstiIProfilit, k));
    return m;
  }, [punet, kontekstiIProfilit]);
  const punetAferMeje = useMemo(() => {
    if (punetPaVendin === null || qytetiIm === null) return null;
    // Qyteti yt lart, pastaj punët nga distanca; brenda secilit grup mbetet renditja (më të rejat lart).
    return punetPaVendin
      .map((p) => ({ p, r: renditjaAferMeje(p.qyteti, qytetiIm) }))
      .filter((x) => x.r !== null)
      .sort((a, b) => (a.r ?? 0) - (b.r ?? 0))
      .map((x) => x.p);
  }, [punetPaVendin, qytetiIm]);
  const punetEZgjedhura = aferMeje ? punetAferMeje : punetPaVendin;
  // Punët që s'pranojnë më aplikime (afati kaloi) shkojnë në fund: lista nis me ato ku mund të aplikosh (QA B2).
  const punetEFiltruara = useMemo(() => {
    if (punetEZgjedhura === null) return null;
    const sot = new Date();
    const mbyllur = (p: Puna) => etiketaEAfatit(p, sot)?.kaloi === true;
    // Me profil: më të përshtatshmet lart (renditje e qëndrueshme); "Afër meje" e ka renditjen e vet.
    const renditur = profiliDetajet && !aferMeje ? renditSipasPerputhjes(punetEZgjedhura, (p) => perputhjet.get(p.id)?.pike ?? 0) : punetEZgjedhura;
    return [...renditur.filter((p) => !mbyllur(p)), ...renditur.filter(mbyllur)];
  }, [punetEZgjedhura, profiliDetajet, aferMeje, perputhjet]);
  // Fushat e zgjedhura te "Filtro" që s'janë një nga tri segmentet numërohen si filtër (përndryshe do të ishin të padukshme).
  // Fushat (te "Filtro") numërohen si një filtër, si qyteti apo lloji.
  const sanFiltrat = numriIFiltrave(filtri) + (filtri.kategorite.length > 0 ? 1 : 0);
  const kaFiltra = kerkimi.trim() !== "" || filtri.kategorite.length > 0 || sanFiltrat > 0 || aferMeje;

  function pastroFiltrat() {
    prekja.zgjedhje();
    setKerkimi("");
    setFiltri(FILTRI_BOSH);
    vendosAferMeje(false);
  }

  // Leja kërkohet vetëm këtu, kur prek chip-in. Me qytet të ruajtur: ndizet menjëherë. Pa qytet, me leje të dhënë
  // më parë: qyteti gjendet pa fletë. Përndryshe fleta shpjegon pse (një fjali), pastaj pyet sistemi, ose zgjedh me dorë.
  async function prekAferMeje() {
    if (dukeGjeturQytetin) return;
    prekja.zgjedhje();
    if (aferMeje) {
      vendosAferMeje(false);
      return;
    }
    if (qytetiIm) {
      vendosAferMeje(true);
      return;
    }
    if ((await lejaEVendndodhjes()) === "dhene") {
      setDukeGjeturQytetin(true);
      const gjetja = await gjejQytetinTim();
      setDukeGjeturQytetin(false);
      if (gjetja.lloji === "gjetur") {
        vendosAferMeje(true);
        njofto(`Afër meje: ${gjetja.qyteti}`, "sukses");
        return;
      }
    }
    router.push("/pune/qyteti");
  }

  // Kthen "ok", "rrjeti" (pa internet), "vonese" (s'u përgjigj në kohë; të dyja: lista e fundit mbetet në ekran) ose "gabim".
  const ngarko = useCallback(async (ngaPerdoruesi: boolean): Promise<"ok" | "rrjeti" | "vonese" | "gabim"> => {
    try {
      // Mysafiri s'ka ⭐ (tabela e të ruajturave s'lejon anon): bashkësi bosh, pa thirrje.
      const [teReja] = await meKohe(
        Promise.all([listoPunet(mysafir), uid ? listoTeRuajturat(uid) : null]),
        KOHA_E_LEXIMIT,
      );
      const iRi = merrPunenERe();
      setPunet(teReja);
      setGabimi(null);
      if (iRi) setEPunesSeRe(iRi);
      ruajListenEPunes(teReja); // pa sesion s'ruan asgjë: lista e mysafirit s'përzihet me atë të një llogarie
      if (mysafir) {
        setGatiPerPune(new Map());
        setKaCv(false);
        return "ok";
      }
      Promise.all([gatishmeriaPerPune(), cvEFundit()])
        .then(([gati, cv]) => {
          setGatiPerPune(gati);
          setKaCv(cv !== null);
        })
        .catch(() => {
          // shtesë: kartat mbeten pa përqindje
        });
      return "ok";
    } catch (e) {
      if (ngaPerdoruesi) prekja.gabim();
      const rrjeti = eshteGabimRrjeti(e);
      const vonese = !rrjeti && eshteGabimKohe(e);
      // Pa internet (ose pa përgjigje në kohë) dhe pa listë në memorie (p.sh. app-i u hap offline): lista e fundit e ruajtur në telefon.
      if (rrjeti || vonese) {
        const ruajtur = await lexoListenEPunes();
        if (ruajtur) setPunet((lista) => lista ?? ruajtur);
      }
      // Pas listës së ruajtur: gjendja bosh "Pa internet" s'duhet të dalë një çast para saj.
      setGabimi(e instanceof Error ? e.message : "Gabim i panjohur");
      return rrjeti ? "rrjeti" : vonese ? "vonese" : "gabim";
    }
  }, [mysafir, uid]);

  // Rilexon sa herë që ekrani shfaqet (p.sh. pasi kthehesh nga "Shto punë").
  useFocusEffect(
    useCallback(() => {
      ngarko(false);
    }, [ngarko]),
  );

  // Interneti u kthye: rifreskon vetë, pa pritur që përdoruesi të tërheqë ose të prekë "Provo përsëri".
  const { kaInternet } = useRrjeti(() => {
    ngarko(false);
  });

  // Një punëdhënës sapo postoi: puna hyn lart në listë, pa rifreskim (Supabase Realtime). Vetëm me llogari.
  useEffect(() => {
    if (mysafir) return;
    return degjoPunetERe("lista-e-puneve", (puna) => {
      setPunet((lista) => (lista === null || lista.some((p) => p.id === puna.id) ? lista : [puna, ...lista]));
      setEPunesSeRe(puna.id);
    });
  }, [mysafir]);

  async function ndryshoRuajtjen(id: string, ruaje: boolean) {
    if (!uid) return;
    try {
      const aktual = await ndryshoYllin(uid, id, ruaje);
      if (aktual && !ruaje) {
        njofto("U hoq nga të ruajturat", "info", { teksti: "Zhbëje", onPress: () => void ndryshoRuajtjen(id, true) });
      }
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ruajt.", "gabim");
    }
  }

  // Tërheqja poshtë: rrotullimi i sistemit qëndron sa zgjat leximi i vërtetë nga Supabase.
  async function rifresko() {
    if (!kaInternet) {
      // Pa internet s'ka çka të pritet: asnjë rrotë, vetëm njoftimi; lista e fundit mbetet në ekran.
      prekja.gabim();
      njofto(PA_INTERNET_ME_LISTE.cfare, "gabim");
      return;
    }
    setRifreskim(true);
    const rezultati = await ngarko(true);
    setRifreskim(false);
    if (rezultati === "rrjeti") njofto(PA_INTERNET_ME_LISTE.cfare, "gabim");
    else if (rezultati === "vonese") njofto(`${VONON.titulli}. ${VONON.bere}`, "gabim");
    else if (rezultati === "gabim" && punet !== null) njofto("S'u rifreskuan punët. Provo përsëri.", "gabim");
  }

  async function provoPerseri() {
    setGabimi(null); // shfaqen sërish skeletet gjatë leximit
    await ngarko(true);
  }

  // Koka e listës: titulli "Punët" është titulli i madh i Stack-ut të tab-it. Pa "+": kërkuesi s'poston punë.
  const koka = (
    <View style={styles.kokaEPlote}>
      {/* Koka: vetëm zilja dhe bisedat (Genti, 30.11); "Filtro" është poshtë kërkimit, pranë "Afër meje". */}
      <Stack.Screen
        options={{
          headerRight: () => <ButonatEKokesSePuneve />,
          // iOS: kërkimi në shiritin e navigimit, si në app-et e sistemit (UX #14); Android mban fushën me ×.
          headerSearchBarOptions:
            Platform.OS === "ios"
              ? {
                  placeholder: "Kërko punë, kompani ose qytet",
                  hideWhenScrolling: false,
                  autoCapitalize: "none",
                  onChangeText: (e) => setKerkimi(e.nativeEvent.text),
                  onCancelButtonPress: () => setKerkimi(""),
                }
              : undefined,
        }}
      />
      <FletaEFiltrave
        hapur={fletaHapur}
        filtri={filtri}
        mysafir={mysafir}
        numero={(f) => (punet === null ? 0 : filtroMeKerkim(punet, f).length)}
        kurMbyllet={() => setFletaHapur(false)}
        kurZbatohet={(f) => {
          setFiltri(f);
          setFletaHapur(false);
        }}
      />
      <GradientiSiper brenda={HAPESIRA.ekrani} />
      {/* Pa CV: një shirit i vetëm sipër listës, jo e njëjta "Tani: CV" te çdo kartë (UX #6). */}
      {!mysafir && kaCv === false && punet !== null && punet.length > 0 && (
        <Link href="/cv" asChild>
          <Prekshme accessibilityRole="button" accessibilityLabel="Ngarko CV-në dhe shih sa je gati për secilën punë">
            <View style={[styles.shiritiICv, { backgroundColor: t.karta, borderColor: t.vija }]}>
              <Ikona emri={IKONAT.dokumenti} madhesia={18} ngjyra={t.teksti} />
              <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.body} style={styles.flex}>
                Ngarko CV-në dhe shih sa je gati për secilën punë
              </T>
              <Ikona emri={IKONAT.shigjeta} madhesia={13} ngjyra={t.zbehur} />
            </View>
          </Prekshme>
        </Link>
      )}
      {punet !== null && (
        <ShiritiPaInternet teksti={tekstiIPlote(PA_INTERNET_ME_LISTE)} style={styles.shiritiNeListe} />
      )}
      {Platform.OS !== "ios" && (
      <View style={[styles.kerkimi, { backgroundColor: t.karta, borderColor: t.vija }]}>
        <Ikona emri={IKONAT.kerko} madhesia={17} ngjyra={t.zbehur} />
        <TextInput
          value={kerkimi}
          onChangeText={setKerkimi}
          placeholder="Kërko punë, kompani ose qytet"
          placeholderTextColor={t.zbehur}
          style={[styles.fusha, { color: t.teksti }]}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Kërko punë"
        />
        {/* Android s'ka clearButtonMode: × e vetë, 44 pt (UX #14). */}
        {kerkimi !== "" && (
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel="Pastro kërkimin"
            hitSlop={6}
            onPress={() => {
              prekja.zgjedhje();
              setKerkimi("");
            }}
            style={styles.pastroKerkimin}
          >
            <Ikona emri={IKONAT.mbyll} madhesia={20} ngjyra={t.zbehur} />
          </Prekshme>
        )}
      </View>
      )}
      {/* Genti, 30.11: "Filtro" poshtë kërkimit (ikonë + fjalë + numri i filtrave), pranë "Afër meje". */}
      <View style={styles.chipet}>
        <Prekshme
          hitSlop={5}
          onPress={() => {
            prekja.zgjedhje();
            setFletaHapur(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={sanFiltrat > 0 ? `Filtro, ${sanFiltrat} ${sanFiltrat === 1 ? "filtër aktiv" : "filtra aktivë"}` : "Filtro"}
          style={[
            styles.chip,
            // Aktiv (zgjedhësit, 09.12): sfond i butë me kornizë, jo bllok i zi/i bardhë.
            sanFiltrat > 0 ? stiliAktiv : { backgroundColor: t.karta, boxShadow: hijaELehte(t) },
          ]}
        >
          <Ikona emri={IKONA_FILTRI} madhesia={14} ngjyra={t.teksti} />
          <T pesha={sanFiltrat > 0 ? "trashe" : "gjysme"} madhesia={SHKALLA_TEKSTIT.vogel}>
            Filtro
          </T>
          {sanFiltrat > 0 && (
            <View style={[styles.numri, { backgroundColor: t.karta }]}>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption}>
                {sanFiltrat}
              </T>
            </View>
          )}
        </Prekshme>
        <Prekshme
          hitSlop={5}
          onPress={prekAferMeje}
          accessibilityRole="button"
          accessibilityState={{ selected: aferMeje, busy: dukeGjeturQytetin }}
          accessibilityLabel={aferMeje ? `Afër meje, ${qytetiIm}, ndezur` : "Afër meje"}
          accessibilityHint={aferMeje ? "Fik filtrin" : "Shfaq punët në qytetin tënd dhe ato nga distanca"}
          style={[
            styles.chip,
            aferMeje ? stiliAktiv : { backgroundColor: t.karta, boxShadow: hijaELehte(t) },
          ]}
        >
          {dukeGjeturQytetin ? (
            <ActivityIndicator size="small" color={t.zbehur} />
          ) : (
            <Ikona emri={IKONAT.pin} madhesia={14} ngjyra={t.teksti} />
          )}
          <T pesha={aferMeje ? "trashe" : "gjysme"} madhesia={SHKALLA_TEKSTIT.vogel}>
            Afër meje
          </T>
          {punetAferMeje !== null && (
            <View style={[styles.numri, { backgroundColor: aferMeje ? t.karta : t.karta2 }]}>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption}>
                {punetAferMeje.length}
              </T>
            </View>
          )}
        </Prekshme>
        {aferMeje && (
          <Prekshme
            onPress={() => router.push("/pune/qyteti")}
            accessibilityRole="button"
            accessibilityLabel={`Qyteti: ${qytetiIm}, bashkë me punët nga distanca. Ndrysho`}
            style={styles.ndrysho}
          >
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption} numberOfLines={1}>
              {qytetiIm} ·{" "}
              <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption}>
                Ndrysho
              </T>
            </T>
          </Prekshme>
        )}
      </View>
      {/* Fushat e zgjedhura te "Filtro" si chip-a që hiqen me një prekje (Baymard: filtrat aktivë duken mbi listë). */}
      {filtri.kategorite.length > 0 && (
        <View style={styles.aktivet}>
          {filtri.kategorite.map((k) => (
            <Prekshme
              key={k}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`${EMRAT_E_KATEGORIVE[k]}, hiqe filtrin`}
              onPress={() => {
                prekja.zgjedhje();
                setFiltri((f) => ({ ...f, kategorite: f.kategorite.filter((x) => x !== k) }));
              }}
              style={[styles.aktiv, { backgroundColor: t.theksiButë }]}
            >
              <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={t.theksiTekst}>
                {EMRAT_E_KATEGORIVE[k]}
              </T>
              <Ikona emri={{ ios: "xmark", android: "close" }} madhesia={11} ngjyra={t.theksiTekst} />
            </Prekshme>
          ))}
        </View>
      )}
    </View>
  );

  const paInternetPaListe = punet === null && gabimi !== null && (!kaInternet || eshteGabimRrjeti(gabimi));

  const kurSkaPune =
    punet === null ? (
      paInternetPaListe ? (
        // Gjendja bosh (UX #9): vizatimi, çka është ky vend, dhe një veprim që punon pa internet. Lista rilexohet vetë kur
        // kthehet interneti (useRrjeti) ose me tërheqje poshtë.
        <View style={styles.gabimi}>
          <Vizatimi lloji="offline" />
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} style={styles.qendroj} accessibilityLiveRegion="polite">
            Pa internet. Kartat e praktikës punojnë edhe kështu.
          </T>
          <Prekshme
            onPress={() => router.push(rrugaPraktikes("/praktika"))}
            accessibilityRole="button"
            style={[styles.butoni, { backgroundColor: t.teksti }]}
          >
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.sfondi}>
              Praktiko pa internet
            </T>
          </Prekshme>
        </View>
      ) : gabimi ? (
        <View style={styles.gabimi}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            {eshteGabimKohe(gabimi) ? VONON.titulli : "S'u lexuan punët"}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.body} style={styles.qendroj}>
            {eshteGabimKohe(gabimi) ? `${gabimi} ${VONON.bere}` : gabimi}
          </T>
          <Prekshme onPress={provoPerseri} accessibilityRole="button" accessibilityLabel="Provo përsëri leximin e punëve" style={[styles.butoni, { backgroundColor: t.teksti }]}>
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.sfondi}>
              Provo përsëri
            </T>
          </Prekshme>
        </View>
      ) : (
        <View style={styles.skeletet} accessibilityLabel="Po ngarkohen punët">
          {[0, 1, 2, 3].map((i) => (
            <KartaSkelet key={i} />
          ))}
        </View>
      )
    ) : kaFiltra && punet.length > 0 ? (
      <View style={styles.bosh}>
        <Vizatimi lloji={filtri.vetemTeRuajturat && teRuajturat.size === 0 ? "ruajtura" : "kerkimi"} />
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
          {filtri.vetemTeRuajturat && teRuajturat.size === 0
            ? "Ende s'ke punë të ruajtura"
            : aferMeje
              ? `Asnjë punë në ${qytetiIm} ende`
              : "Asnjë punë me këto filtra."}
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.body} style={styles.qendroj}>
          {filtri.vetemTeRuajturat && teRuajturat.size === 0
            ? "Prek shenjën e ruajtjes te një kartë. Këtu i gjen te Filtro → Vetëm të ruajturat."
            : aferMeje
              ? "Punët nga distanca dalin edhe këtu. Fik \"Afër meje\" ose ndrysho qytetin për të parë të tjerat."
              : "Provo një fjalë tjetër ose një fushë tjetër."}
        </T>
        <Prekshme onPress={pastroFiltrat} accessibilityRole="button" accessibilityLabel="Pastro filtrat dhe shfaq punët" style={[styles.butoni, { backgroundColor: t.teksti }]}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.sfondi}>
            Pastro filtrat
          </T>
        </Prekshme>
        <View style={styles.sillLinkun}>
          <RreshtiSillLinkun />
        </View>
      </View>
    ) : (
      <View style={styles.bosh}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
          Ende s&apos;ka shpallje
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.body} style={styles.qendroj}>
          Kur një punëdhënës poston, puna del këtu menjëherë.
        </T>
        <View style={styles.sillLinkun}>
          <RreshtiSillLinkun />
        </View>
      </View>
    );

  return (
    <Animated.FlatList
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.lista}
      data={punetEFiltruara ?? []}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      keyExtractor={(item) => item.id}
      refreshing={rifreskim}
      onRefresh={rifresko}
      itemLayoutAnimation={qetesi ? undefined : LEVIZJA_E_LISTES}
      ListHeaderComponent={koka}
      ListEmptyComponent={kurSkaPune}
      // UX #15: në fund të listës, në vend të "+" pa fjalë në kokë.
      ListFooterComponent={punetEFiltruara && punetEFiltruara.length > 0 ? <View style={styles.fundiIListes}><RreshtiSillLinkun /></View> : undefined}
      renderItem={({ item }) => (
        <Animated.View entering={item.id === ePunesSeRe && !qetesi ? HYRJA_E_PUNES_SE_RE : undefined}>
          <Link href={`/pune/${item.id}`} asChild>
            <KartaPunes
              puna={item}
              ruajtur={teRuajturat.has(item.id)}
              gatishmeria={gatiPerPune.get(item.id) ?? null}
              kaCv={kaCv === true}
              arsyet={perputhjet.get(item.id)?.arsyet}
              ylliIKycur={mysafir}
              kurNdryshonRuajtja={(ruaje) =>
                // Mysafiri: pas hyrjes puna ruhet vetë dhe ai kthehet te lista.
                mysafir ? kyc("ruaj", null, { lloji: "ruaj", punaId: item.id }) : ndryshoRuajtjen(item.id, ruaje)
              }
            />
          </Link>
        </Animated.View>
      )}
    />
  );
}

const IKONA_FILTRI = { ios: "line.3.horizontal.decrease", android: "filter_list" } as const;

const styles = StyleSheet.create({
  aktivet: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  aktiv: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, minHeight: 28 },
  shiritiICv: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, minHeight: 48 },
  pastroKerkimin: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", marginRight: -10 },
  fushatJashte: { marginHorizontal: -HAPESIRA.ekrani },
  fushat: { gap: 8, paddingHorizontal: HAPESIRA.ekrani, paddingVertical: 4 },
  kokaEPlote: { gap: 12, marginBottom: 4 },
  shiritiNeListe: { marginBottom: 0 }, // hapësirën e jep "gap" i kokës
  flex: { flex: 1 },
  kerkimi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  fusha: { flex: 1, fontFamily: SHKRONJAT.normal, fontSize: SHKALLA_TEKSTIT.body, paddingVertical: 10 },
  // Chip-at neutralë të Gjurmimit, me hapësirë të prekshme sipas platformës.
  chipet: { flexDirection: "row", alignItems: "center", gap: 10 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34, paddingHorizontal: 14, borderRadius: 999 },
  numri: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  ndrysho: { flexShrink: 1, minHeight: MIN_PREKJA, justifyContent: "center" },
  lista: { paddingHorizontal: HAPESIRA.ekrani, paddingTop: 6, gap: 12, paddingBottom: 120 },
  skeletet: { gap: 10 },
  gabimi: { alignItems: "center", gap: 8, paddingTop: 40, paddingHorizontal: 12 },
  bosh: { alignItems: "center", gap: 6, paddingTop: 48 },
  sillLinkun: { alignSelf: "stretch", marginTop: 24 },
  fundiIListes: { marginTop: 8 },
  qendroj: { textAlign: "center" },
  butoni: { marginTop: 8, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 26, minHeight: 44, justifyContent: "center" },
});
