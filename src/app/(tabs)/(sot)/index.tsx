import { Link, useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useEffect, useState } from "react";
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
import { RrugaEVogel } from "@/components/RrugaEGatishmerise";
import KartaPunes from "@/components/KartaPunes";
import { titujtEPare } from "@/components/titujtEPuneve";
import VijaETrendit, { GJERESIA_E_VIJES, LARTESIA_E_TRENDIT } from "@/components/VijaETrendit";
import { Butoni, IKONAT, Ikona, Karta, NumriIGatishmerise, T } from "@/components/ui";
import { listoVersionet, type CvRresht } from "@/lib/cv";
import { gatishmeriaEFundit, historiaEPunes, kontrolletEFundit, type Gatishmeria, type KontrollEFundit, type Prova } from "@/lib/gati";
import { lexoProgresinMeso, mesoPerPunen, rrugaMesoMe } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import { bashkoPunetEMia } from "@/components/punetPerGatishmeri";
import { intervistaEFunditPerPune, lexoHistorikun } from "@/lib/intervista/klienti";
import { prekja } from "@/lib/prekja";
import { paInternet } from "@/lib/mesazhet";
import { KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { listoPunet, type Puna } from "@/lib/punet";
import { lexoListenEPunes, ruajListenEPunes } from "@/lib/punet-kesh";
import { listoTeRuajturatMePune, type PunaERuajtur } from "@/lib/ruajtura";
import { useSesioni } from "@/lib/sesioni";
import { lexoHeroin, lexoSotin, ruajHeroin, ruajSotin } from "@/lib/sot-kesh";
import { SHKALLA_TEKSTIT, gjurma, hijaEKartes, hijaELehte, useTema } from "@/lib/tema";
import { tekstiIGjendjes, VECORITE, type Vecoria } from "@/lib/vecorite";
import { ditaLokale, javaJote } from "@/lib/streak";
import { lexoDitet } from "@/lib/streak-ruajtja";
import { riplanifikoAfatet } from "@/lib/kujtesat";
import { NE_EXPO_GO, useGjendjaEPushit } from "@/lib/push";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { afatiIPunes, etiketaEAfatit } from "@/components/afati";
import { perputhja } from "@/lib/filtri-punet";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "@/lib/kategorite";
import { kaIntervistePerPune, kaNderrim, mungesatNeRresht, pershendetja, punaEHeroit, punetPerNderrim, qeHereEFundit } from "@/lib/kreu-logjika";
import { usePunaEZgjedhur, vendosListenPerNderrim } from "@/lib/puna-e-kreut";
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
  const router = useRouter();
  const [cvt, setCvt] = useState<Burimi<CvRresht[]>>(null);
  const [teRuajturat, setTeRuajturat] = useState<Burimi<PunaERuajtur[]>>(null);
  const [punet, setPunet] = useState<Burimi<Puna[]>>(null);
  const [kontrollet, setKontrollet] = useState<Burimi<KontrollEFundit[]>>(null);
  const [intervistat, setIntervistat] = useState<Burimi<number>>(null); // 0 ose 1: a ka të paktën një të mbaruar
  const [ditetEPraktikes, setDitetEPraktikes] = useState<string[] | null>(null); // null = ende pa u lexuar
  const [rifreskim, setRifreskim] = useState(false);
  // Puna e kartës "Hapi i radhës" që zgjodhi përdoruesi me "Ndërro punën" (null = zgjedhja automatike).
  const punaEZgjedhur = usePunaEZgjedhur(uid);
  // Rezultati i punës kryesore: r/historia undefined = ende po vjen (skeleti mban vendin), null/[] = s'ka ose s'u lexua.
  const [rezultati, setRezultati] = useState<{ puna_id: string; r: Gatishmeria | null | undefined; historia: Prova[] | undefined } | null>(null);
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
    // Një burim që dështon (p.sh. pa internet) e lë atë që e kishim lexuar më parë; kur app-i sapo u hap, atë që e
    // ruajti ky telefon herën e fundit (sot-kesh.ts): ekrani s'zbrazet.
    const kaGjendjen = c.status === "fulfilled" && r.status === "fulfilled" && g.status === "fulfilled" && i.status === "fulfilled";
    const ngaTelefoni = uid && !kaGjendjen ? await lexoSotin(uid) : null;
    const punetNgaTelefoni = p.status === "rejected" ? await lexoListenEPunes() : null;
    const zgjidh = <V,>(lexuar: PromiseSettledResult<V>, iRuajtur: V | null | undefined) => (m: Burimi<V>): Burimi<V> =>
      lexuar.status === "fulfilled" ? { ok: true, v: lexuar.value } : m?.ok ? m : iRuajtur != null ? { ok: true, v: iRuajtur } : { ok: false };
    const kaIntervista: PromiseSettledResult<number> = i.status === "fulfilled" ? { status: "fulfilled", value: Math.min(i.value.length, 1) } : i;
    setCvt(zgjidh(c, ngaTelefoni?.cvt));
    setTeRuajturat(zgjidh(r, ngaTelefoni?.teRuajturat));
    setPunet(zgjidh(p, punetNgaTelefoni));
    setKontrollet(zgjidh(g, ngaTelefoni?.kontrollet));
    setIntervistat(zgjidh(kaIntervista, ngaTelefoni?.intervistat));
    if (uid && kaGjendjen) void ruajSotin(uid, { cvt: c.value, teRuajturat: r.value, kontrollet: g.value, intervistat: Math.min(i.value.length, 1) });
    if (p.status === "fulfilled") void ruajListenEPunes(p.value);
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
  const listaEPuneve = punet?.ok ? punet.v : null;
  // null = ende s'dihet. Nga këto vjen edhe lista e hapave, edhe "Hapi tjetër".
  const kaKontroll = kontrollet?.ok ? kontrollet.v.length > 0 : null;
  const kaIntervista = intervistat?.ok ? intervistat.v > 0 : null;
  const kaCv = (versionet?.length ?? 0) > 0;
  // Hapat me radhë: CV, Përputhja, Intervista. CV-ja mjafton (analiza është sugjerim paralel, jo portë: UX #2).
  const hapiMbaruar = !kaCv ? 0 : kaKontroll !== true ? 1 : kaIntervista !== true ? 2 : 3;

  const cvVecoria = veco("cv");

  // Punët për të cilat po përgatitesh (Genti, 28.11): të ruajturat + ato me rezultat. Karta tregon njërën, me ndërrues.
  const kontrolletOk = kontrollet?.ok ? kontrollet.v : [];
  const punetNeProces = bashkoPunetEMia(
    teRuajturat?.ok ? teRuajturat.v : [],
    new Map(kontrolletOk.map((k) => [k.puna_id, k.perqindja])),
    kontrolletOk,
  );
  // Puna e zgjedhur me "Ndërro punën" nëse ka ende rezultat; përndryshe zgjedhja automatike (e para në listë).
  const punaNeProces = punaEHeroit(punetNeProces, punaEZgjedhur);
  const mundTeNderrohet = kaNderrim(punetNeProces);
  // Rezultati i fundit i punës së zgjedhur (për hapin Mëso: çka mungon, dhe a erdhi nga intervista).
  const idEPunes = punaNeProces && punaNeProces.perqindja !== null ? punaNeProces.puna_id : null;
  // Hapi i radhës pret rezultatin dhe intervistën e fundit të kësaj pune (përndryshe hapi do të ndërronte pas pak).
  const rezultatiNePritje =
    idEPunes !== null && (rezultati?.puna_id !== idEPunes || rezultati?.r === undefined || !intervistatSipasPunes.has(idEPunes));
  const rezultatiIPunes = idEPunes !== null && rezultati?.puna_id === idEPunes ? rezultati.r ?? null : null;
  // Historia e kontrolleve (vija e trendit): undefined = po vjen.
  const historiaEHeroit = idEPunes !== null && rezultati?.puna_id === idEPunes ? rezultati.historia : undefined;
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
        titulli: "Shih sa je gati",
        pershkrimi: "A jam gati?",
        href: { pathname: "/gati/[id]", params: { id: punaNeProces.puna_id } },
        butoni: "",
      };
    } else if (!kaIntervistePerPunen) {
      hapiIRruges = 2;
      tjeter = {
        titulli: "Praktiko intervistën",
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
        titulli: "Je gati: apliko",
        pershkrimi: "Gati",
        href: { pathname: "/pune/[id]", params: { id: punaNeProces.puna_id } },
        butoni: "",
      };
    }
  }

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
    const id = idEPunes;
    let aktiv = true;
    // Çdo pjesë vendoset veç; një lexim që dështon e lë atë që kishim (ose "s'ka") dhe nuk e mban skeletin pa fund.
    const vendos = (ndryshimi: { r?: Gatishmeria | null; historia?: Prova[] }) =>
      setRezultati((m) => ({ ...(m?.puna_id === id ? m : { puna_id: id, r: undefined, historia: undefined }), ...ndryshimi }));
    const ndrysho = (f: (m: NonNullable<typeof rezultati>) => NonNullable<typeof rezultati>) =>
      setRezultati((m) => f(m?.puna_id === id ? m : { puna_id: id, r: undefined, historia: undefined }));
    const [leximiR, leximiH, leximiI] = [
      meKohe(gatishmeriaEFundit(id), KOHA_E_LEXIMIT),
      meKohe(historiaEPunes(id, 8), KOHA_E_LEXIMIT),
      meKohe(intervistaEFunditPerPune(id), KOHA_E_LEXIMIT),
    ];
    // Pa internet: rezultati i kësaj pune që e ruajti telefoni herën e fundit.
    const ngaTelefoni = () => (uid ? lexoHeroin(uid, id) : Promise.resolve(null));
    void leximiR.then(
      (r) => { if (aktiv) vendos({ r }); },
      async () => {
        const h = await ngaTelefoni();
        if (aktiv) ndrysho((m) => ({ ...m, r: m.r === undefined ? h?.r ?? null : m.r }));
      },
    );
    void leximiH.then(
      (historia) => { if (aktiv) vendos({ historia }); },
      async () => {
        const h = await ngaTelefoni();
        if (aktiv) ndrysho((m) => ({ ...m, historia: m.historia === undefined ? h?.historia ?? [] : m.historia }));
      },
    );
    void leximiI.then(
      (data) => { if (aktiv) setIntervistatSipasPunes((m) => new Map(m).set(id, data)); },
      async () => {
        const h = await ngaTelefoni();
        if (aktiv) setIntervistatSipasPunes((m) => (m.has(id) ? m : new Map(m).set(id, h?.intervista ?? null)));
      },
    );
    if (uid) {
      void Promise.all([leximiR, leximiH, leximiI]).then(
        ([r, historia, intervista]) => ruajHeroin(uid, { puna_id: id, r, historia, intervista }),
        () => {}, // një lexim dështoi: mbetet ajo që kishim ruajtur
      );
    }
    return () => { aktiv = false; };
  }, [idEPunes, kontrollet, intervistat, uid]);

  // "Punët për ty" (bordi 08): së pari punët në proces (me %), pastaj të rejat që i përshtaten profilit; 3 gjithsej.
  const sipasId = new Map((listaEPuneve ?? []).map((p) => [p.id, p]));
  // Puna që po del te "Hapi i radhës" s'përsëritet poshtë (e njëjta punë, e njëjta rrugë, e njëjta %). Derisa hapi po lexohet
  // (CV-ja s'dihet), supozohet se do ta tregojë punën, që lista të mos ndryshojë pas pak.
  const heroiTregonPunen = !!punaNeProces && (cvt === null || (cvt.ok && cvt.v.length > 0));
  const idEHeroit = heroiTregonPunen && punaNeProces ? punaNeProces.puna_id : null;
  const neProcesKarta = punetNeProces
    .filter((p) => p.puna_id !== idEHeroit)
    .map((p) => ({ puna: sipasId.get(p.puna_id), perqindja: p.perqindja }))
    .filter((x): x is { puna: Puna; perqindja: number | null } => !!x.puna && x.puna.aktive);
  const perTy = (listaEPuneve ?? [])
    .filter(
      (p) =>
        p.aktive &&
        p.id !== idEHeroit &&
        !idteERuajtura.has(p.id) &&
        !!kontekstiIProfilit &&
        !kontekstiIProfilit.bosh &&
        perputhja(p, kontekstiIProfilit, {
          kategoria: (x: Puna) => kategoriaEPunes(x.titulli, x.private ? null : x.roli),
          emriIKategorise: (k) => EMRAT_E_KATEGORIVE[k],
          neQytet: eshteAferMeje,
        }).pike > 0,
    )
    .sort((x, y) => Date.parse(y.krijuar_me) - Date.parse(x.krijuar_me));
  const kartat = [
    ...neProcesKarta.map((x) => ({ puna: x.puna, perqindja: x.perqindja, neProces: true })),
    ...perTy.map((puna) => ({ puna, perqindja: null, neProces: false })),
  ].slice(0, 3);
  const java = ditetEPraktikes !== null ? javaJote(ditetEPraktikes, new Date()) : null;
  const punaEHapit = punaNeProces ? sipasId.get(punaNeProces.puna_id) ?? null : null;
  // "Hapi i radhës" (bordi 08): afati i punës, numri me ndryshimin nga kontrolli i kaluar (nga kontrollet që lexohen tashmë),
  // dhe çka mungon nga rezultati i fundit. Numri del vetëm kur puna ka kontroll dhe je të paktën te Intervista.
  const afatiIHapit = punaEHapit && hapiIRruges > 0 ? etiketaEAfatit(punaEHapit) : null;
  const dukNumrin = !!punaNeProces && punaNeProces.perqindja !== null && hapiIRruges >= 2;
  const ndryshimiIHeroit = idEPunes ? kontrolletOk.find((k) => k.puna_id === idEPunes)?.delta ?? null : null;
  const mungesatERreshtit = hapiIRruges === 2 || hapiIRruges === 3 ? mungesatNeRresht(rezultatiIPunes?.mungon ?? []) : null;

  return (
    <TabScroll onRefresh={rifresko} refreshing={rifreskim}>
      {(cvt?.ok || teRuajturat?.ok || punet?.ok || kontrollet?.ok) && (
        <ShiritiPaInternet teksti={paInternet("po t'i shfaqim të dhënat që i pe herën e fundit").cfare} />
      )}

      {/* Bordi 08: data e vogël, pastaj përshëndetja si titull i madh (h-xl). Flaka me ditët e praktikës së javës. */}
      <View style={styles.koka}>
        <View style={styles.datLinja}>
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} style={styles.flex}>
            {dataSot()}
          </T>
          {java !== null && java.bere > 0 && (
            <View
              style={[styles.flaka, { backgroundColor: t.karta, boxShadow: hijaELehte(t) }]}
              accessible
              accessibilityLabel={`${java.bere} ditë praktikë këtë javë`}
            >
              <Ikona emri={IKONAT.flaka} madhesia={15} ngjyra={t.theksi} />
              <T pesha="trashe" madhesia={15} ngjyra={t.theksiTekst} maxFontSizeMultiplier={1.2}>
                {java.bere}
              </T>
            </View>
          )}
        </View>
        <T
          pesha="trashe"
          madhesia={SHKALLA_TEKSTIT.display}
          accessibilityRole="header"
          style={{ letterSpacing: gjurma(SHKALLA_TEKSTIT.display), lineHeight: 41 }}
        >
          {pershendetja(new Date().getHours())}
          {profili?.emri ? `, ${profili.emri.split(" ")[0]}` : ""}
        </T>
      </View>

      {/* Ftesat nga kompanitë sipër gjithçkaje (UX #8): Profili s'mjafton, kërkuesi duhet ta shohë menjëherë. */}
      {ftesatETeReja > 0 && (
        <Link href={"/ftesat" as Href} asChild>
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel={`${ftesatETeReja} ${ftesatETeReja === 1 ? "ftesë ose mesazh i ri" : "ftesa ose mesazhe të reja"} nga kompanitë. Hap ftesat.`}
          >
            <Karta style={styles.rreshtKarte}>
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

      {/* "Hapi i radhës" (bordi 08): hapi tjetër për punën, me afatin; numri me ndryshimin, vija e kontrolleve dhe çka mungon;
          rruga dhe një buton. Gjithçka vjen nga kontrollet e vërteta të "A jam gati?" (pa numra të shpikur). */}
      <Karta style={styles.hapi}>
        <View style={styles.hapiSiper}>
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} style={styles.flex}>
            Hapi i radhës
          </T>
          {tjeter !== null && afatiIHapit && (
            <View style={styles.afati} accessible accessibilityLabel={afatiIHapit.pershkrimi}>
              {(afatiIHapit.kaloi || afatiIHapit.afer) && (
                <Ikona emri={afatiIHapit.kaloi ? IKONAT.mbyll : IKONAT.alarm} madhesia={12} ngjyra={afatiIHapit.kaloi ? t.keq : t.kujdes} />
              )}
              <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={afatiIHapit.kaloi ? t.keq : afatiIHapit.afer ? t.kujdes : t.teksti}>
                {afatiIHapit.teksti}
              </T>
            </View>
          )}
          {mundTeNderrohet && uid && (
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel="Ndërro punën"
              accessibilityHint={punaNeProces ? `Tani: ${punaNeProces.titulli}` : undefined}
              onPress={() => {
                prekja.zgjedhje();
                vendosListenPerNderrim(uid, punetPerNderrim(punetNeProces));
                router.push("/nderro-punen");
              }}
              style={styles.nderro}
            >
              <Ikona emri={IKONAT.nderro} madhesia={20} ngjyra={t.teksti} />
            </Prekshme>
          )}
        </View>
        {tjeter === null ? (
          cvt === null || teRuajturat === null || kontrollet === null || intervistat === null || rezultatiNePritje ? (
            <Pulsi>
              <View style={styles.skeleti} accessibilityLabel="Po lexohet gjendja jote">
                <Vije gjeresia="80%" lartesia={20} />
                <Vije gjeresia="45%" lartesia={13} />
              </View>
            </Pulsi>
          ) : (
            <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
              S&apos;u lexua gjendja jote. Tërhiqe poshtë për të provuar përsëri.
            </T>
          )
        ) : (
          <>
            <View>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.hM} style={{ letterSpacing: gjurma(SHKALLA_TEKSTIT.hM), lineHeight: 26 }}>
                {tjeter.titulli}
              </T>
              {punaNeProces && hapiIRruges > 0 && (
                <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} style={styles.kompania} numberOfLines={1}>
                  {punaNeProces.titulli} · {punaNeProces.kompania}
                </T>
              )}
            </View>
            {dukNumrin && punaNeProces && punaNeProces.perqindja !== null && (
              <Link href={{ pathname: "/gati/[id]", params: { id: punaNeProces.puna_id } }} asChild>
                <Prekshme
                  accessibilityRole="button"
                  accessibilityLabel={`${punaNeProces.perqindja} për qind gati${
                    ndryshimiIHeroit !== null && ndryshimiIHeroit > 0 ? `, plus ${ndryshimiIHeroit} nga kontrolli i kaluar` : ""
                  }. Hap rezultatin`}
                  style={styles.numriDheVija}
                >
                  <View style={styles.numri}>
                    <NumriIGatishmerise perqindja={punaNeProces.perqindja} madhesia={48} />
                    <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel}>
                      gati
                    </T>
                    {ndryshimiIHeroit !== null && ndryshimiIHeroit > 0 && (
                      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={t.okTekst}>
                        +{ndryshimiIHeroit} nga kontrolli i kaluar
                      </T>
                    )}
                    {ndryshimiIHeroit === 0 && (
                      <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                        Njësoj si kontrolli i kaluar
                      </T>
                    )}
                  </View>
                  {historiaEHeroit === undefined ? (
                    // Historia vjen pas numrit: vendi i vijës rezervohet, që karta të mos kërcejë.
                    <Pulsi>
                      <View style={{ width: GJERESIA_E_VIJES, height: LARTESIA_E_TRENDIT, justifyContent: "center" }}>
                        <Vije gjeresia="100%" lartesia={40} rrezja={10} />
                      </View>
                    </Pulsi>
                  ) : (
                    <VijaETrendit pikat={historiaEHeroit} />
                  )}
                </Prekshme>
              </Link>
            )}
            {mungesatERreshtit && (
              <T madhesia={SHKALLA_TEKSTIT.vogel} accessibilityLabel={`Të mungojnë: ${mungesatERreshtit}`}>
                <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
                  Të mungojnë:{" "}
                </T>
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel}>
                  {mungesatERreshtit}
                </T>
              </T>
            )}
            <RrugaEVogel tani={hapiIRruges} paEtikete />
            {tjeter.href !== null ? (
              <Butoni
                teksti={BUTONI_I_HAPIT[hapiIRruges] ?? "Vazhdo"}
                ikona={hapiIRruges === 2 ? IKONAT.mikrofoni : undefined}
                onPress={() => {
                  prekja.zgjedhje();
                  if (tjeter.href) router.push(tjeter.href);
                }}
                style={styles.butoniIHapit}
              />
            ) : (
              <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} zbehur>
                {tjeter.shenim}
              </T>
            )}
          </>
        )}
      </Karta>

      {llogariERe && !siFunksiononMbyllur && (
        <View style={[styles.siFunksionon, { backgroundColor: t.karta, boxShadow: hijaEKartes(t) }]}>
          <Link href={"/si-funksionon" as Href} asChild>
            <Prekshme accessibilityRole="button" accessibilityLabel="Si funksionon Karriera? 30 sekonda" style={styles.siFunksiononTeksti}>
              <Pllaka emri={{ ios: "questionmark", android: "help_outline" }} />
              <View style={styles.flex}>
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                  Si funksionon Karriera?
                </T>
                <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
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
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
          {rreshtiIRi}
        </T>
      )}

      {/* "Punët për ty · Të gjitha" (bordi 08). */}
      <View style={styles.seksioni}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} accessibilityRole="header" style={styles.flex}>
          Punët për ty
        </T>
        <Link href="/pune" asChild>
          <Prekshme accessibilityRole="button" accessibilityLabel="Të gjitha punët" hitSlop={10}>
            <T madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={t.theksiTekst}>
              Të gjitha
            </T>
          </Prekshme>
        </Link>
      </View>
      {punet === null ? (
        <Pulsi>
          <Karta style={styles.skeleti}>
            <Vije gjeresia="25%" lartesia={14} />
            <Vije gjeresia="75%" lartesia={18} />
            <Vije gjeresia="50%" lartesia={13} />
          </Karta>
        </Pulsi>
      ) : listaEPuneve === null ? (
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
          S&apos;u lexuan punët. Tërhiqe poshtë për të provuar përsëri.
        </T>
      ) : kartat.length === 0 ? (
        <Link href="/pune" asChild>
          <Prekshme accessibilityRole="button">
            <Karta>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                {listaEPuneve.length} punë në Karriera
              </T>
              <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} numberOfLines={2}>
                {listaEPuneve.length === 0 ? "Ende s'ka shpallje" : titujtEPare(listaEPuneve)}
              </T>
            </Karta>
          </Prekshme>
        </Link>
      ) : (
        kartat.map(({ puna, perqindja, neProces }) => (
          <KartaPunes
            key={puna.id}
            puna={puna}
            gatishmeria={perqindja}
            kaCv={kaCv}
            neProces={neProces}
            onPress={() => router.push({ pathname: "/pune/[id]", params: { id: puna.id } })}
          />
        ))
      )}
    </TabScroll>
  );
}

/** Ikona e një rreshti në Kre: pllakë gri me ikonë të zezë (portokallia mbetet vetëm për progresin dhe hapin tjetër). */
function Pllaka({ emri }: { emri: { ios: string; android: string } }) {
  const t = useTema();
  return (
    <View style={[styles.pllaka, { backgroundColor: t.karta2 }]}>
      <Ikona emri={emri} madhesia={18} ngjyra={t.teksti} />
    </View>
  );
}

/** Teksti i butonit të "Hapit të radhës" sipas hapit të rrugës (bordi: "Fillo, rreth 8 minuta" për intervistën). */
const BUTONI_I_HAPIT: Record<number, string> = {
  0: "Hap CV-në",
  1: "Shih sa je gati",
  2: "Fillo intervistën",
  3: "Hap mësimin",
  4: "Apliko",
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  koka: { gap: 2, marginTop: 4 },
  datLinja: { flexDirection: "row", alignItems: "center", minHeight: 30 },
  flaka: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 12, height: 34 },
  hapi: { gap: 12 },
  hapiSiper: { flexDirection: "row", alignItems: "center", gap: 8 },
  afati: { flexDirection: "row", alignItems: "center", gap: 4 },
  // Ikona 20 pt, prekja 44 pt: marzhet negative e mbajnë rreshtin "Hapi i radhës" sa ishte.
  nderro: { width: 44, height: 44, margin: -12, alignItems: "center", justifyContent: "center", borderRadius: 22 },
  kompania: { marginTop: 4 },
  numriDheVija: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  numri: { flex: 1, gap: 2 },
  butoniIHapit: { marginTop: 6 },
  seksioni: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  siFunksionon: { flexDirection: "row", alignItems: "center", borderRadius: 22, paddingLeft: 14 },
  siFunksiononTeksti: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, minHeight: 56 },
  mbyllRreshtin: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginRight: 4 },
  pllaka: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rreshtKarte: { flexDirection: "row", alignItems: "center", gap: 12 },
  skeleti: { gap: 8, paddingVertical: 2 },
});
