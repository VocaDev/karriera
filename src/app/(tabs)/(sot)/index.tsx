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
import { gatishmeriaEFundit, kontrolletEFundit, type Gatishmeria, type KontrollEFundit } from "@/lib/gati";
import { lexoProgresinMeso, mesoPerPunen, rrugaMesoMe } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import { bashkoPunetEMia } from "@/components/punetPerGatishmeri";
import { lexoHistorikun } from "@/lib/intervista/klienti";
import { prekja } from "@/lib/prekja";
import { paInternet, PA_INTERNET_SHKURT } from "@/lib/mesazhet";
import { KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { listoPunet, type Puna } from "@/lib/punet";
import { listoTeRuajturatMePune, type PunaERuajtur } from "@/lib/ruajtura";
import { useSesioni } from "@/lib/sesioni";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";
import { tekstiIGjendjes, VECORITE, type Vecoria } from "@/lib/vecorite";
import StreakKarta from "@/components/StreakKarta";
import { ditaLokale, llogaritStreakun, praktikoiSot } from "@/lib/streak";
import { lexoDitet } from "@/lib/streak-ruajtja";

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
// Streak-u i vërtetë (WP15): ditët me kartë praktike (telefoni) ose intervistë të mbyllur. Pa numra të shpikur.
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
  const [rezultati, setRezultati] = useState<{ puna_id: string; r: Gatishmeria | null } | null>(null);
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
      njofto("S'u rifreskua gjithçka. Provo përsëri.", "gabim");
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
    } else if (rezultatiIPunes?.burimi !== "intervista") {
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
        pershkrimi: `Burime falas për ${punaNeProces.titulli}`,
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

  useEffect(() => {
    if (!idEPunes) return;
    let aktiv = true;
    meKohe(gatishmeriaEFundit(idEPunes), KOHA_E_LEXIMIT)
      .then((r) => aktiv && setRezultati({ puna_id: idEPunes, r }))
      // Pa rezultat të lexuar: karta mbetet te hapi "Intervista" për këtë punë, s'ngec në ngarkim.
      .catch(() => aktiv && setRezultati({ puna_id: idEPunes, r: null }));
    return () => {
      aktiv = false;
    };
  }, [idEPunes]);

  return (
    <TabScroll onRefresh={rifresko} refreshing={rifreskim}>
      {(cvt?.ok || teRuajturat?.ok || punet?.ok || kontrollet?.ok) && (
        <ShiritiPaInternet teksti={paInternet("po t'i shfaqim të dhënat që i pe herën e fundit").cfare} />
      )}
      <T zbehur madhesia={SHKALLA_TEKSTIT.body}>
        {dataSot()}
        {profili?.emri ? ` · ${profili.emri}` : ""}
      </T>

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
        {/* Për cilën punë (Genti: "duhet ta dish për cilën"): kontrolli i fundit "A jam gati?", me ndërrues kur ka disa. */}
        {punaNeProces && (
          <View style={styles.perPunen}>
            <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.body} style={styles.flex} numberOfLines={2}>
              për: {punaNeProces.titulli} · {punaNeProces.kompania}
            </T>
            {punetNeProces.length > 1 && (
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel={`Puna tjetër në proces, ${iPuneseZgjedhur + 2 > punetNeProces.length ? 1 : iPuneseZgjedhur + 2} nga ${punetNeProces.length}`}
                hitSlop={8}
                onPress={() => {
                  prekja.zgjedhje();
                  setIPunes((i) => (i + 1) % punetNeProces.length);
                }}
                style={[styles.nderruesi, { backgroundColor: t.karta2 }]}
              >
                <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption}>
                  {iPuneseZgjedhur + 1}/{punetNeProces.length}
                </T>
                <Ikona emri={IKONAT.shigjeta} madhesia={11} ngjyra={t.zbehur} />
              </Prekshme>
            )}
          </View>
        )}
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
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} style={styles.titulliIHapit}>
              {tjeter.titulli}
            </T>
            {tjeter.href === null && (
              <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} zbehur>
                {tjeter.shenim}
              </T>
            )}
          </View>
        )}
      </KartaERruges>

      {ditetEPraktikes !== null && (
        <StreakKarta ditet={llogaritStreakun(ditetEPraktikes, new Date())} sotBere={praktikoiSot(ditetEPraktikes, new Date())} />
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

      {/* Katër rreshtat e hapave u hoqën (UX #11): karta e rrugës është veprimi. Mbetet vetëm shkurtorja e CV-së. */}
      {cvHref !== null && (
        <Link href={cvHref} asChild>
          <Prekshme accessibilityRole="button" accessibilityLabel={`CV-ja ime. ${nenCV}`}>
            <Karta style={styles.rreshtKarte}>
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
            </Karta>
          </Prekshme>
        </Link>
      )}

      <Link href="/pune" asChild>
        <Prekshme accessibilityRole="button" accessibilityLabel="Hap listën e punëve">
          <Karta style={styles.rreshtKarte}>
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
          </Karta>
        </Prekshme>
      </Link>

      <Link href="/permbledhja" asChild>
        <Prekshme accessibilityRole="button" accessibilityLabel="Hap përmbledhjen time">
          <Karta style={styles.rreshtKarte}>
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
          </Karta>
        </Prekshme>
      </Link>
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

const SHIGJETA_E_MADHE = { ios: "arrow.right", android: "arrow_forward" } as const;

function KartaERruges({ href, etiketa, children }: { href: Href | null; etiketa: string; children: ReactNode }) {
  const t = useTema();
  const permbajtja = (
    <Karta style={styles.qellimi}>
      {children}
      {href !== null && (
        <View style={styles.shigjeta} pointerEvents="none">
          <Ikona emri={SHIGJETA_E_MADHE} madhesia={22} ngjyra={t.teksti} />
        </View>
      )}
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
  nderruesi: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 10, minHeight: 32, minWidth: 44, justifyContent: "center" },
  shigjeta: { position: "absolute", right: 16, bottom: 14 },
  titulliIHapit: { paddingRight: 34 },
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
  lista: { padding: 0, overflow: "hidden" },
  gatishmeria: { gap: 10 },
  kontrolli: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 56 },
  perqindja: { alignItems: "flex-end", minWidth: 48 },
  rreshtKarte: { flexDirection: "row", alignItems: "center", gap: 12 },
  skeleti: { gap: 7, paddingVertical: 2 },
});
