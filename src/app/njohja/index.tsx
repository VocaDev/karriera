// Njohja (bordi 71–74), 4 ekrane si në bord (rishikimi UX #3): 1) fusha, qyteti, lloji · 2) CV-ja (ngarko ose 5 pyetje,
// dy rrugë të barabarta) · 3) gatishmëria e parë për një punë nga fusha jote · 4) njoftimet në kontekst.
// Ruhet pas ÇDO hapi (fushat/qyteti/lloji te profili_detajet; hapi i bërë në telefon) dhe vazhdon te hapi i parë bosh.
// Pjesa tjetër (niveli, studimet, aftësitë, gjuhët, prioritetet, paga) është te Profili → "Plotëso profilin".
// E hap roja te _layout.tsx një herë pas regjistrimit; Profili e hap kur të duash. Asgjë s'i shkon punëdhënësit.
import { useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { etiketaEAfatit } from "@/components/afati";
import { ButoniKryesor } from "@/components/Forma";
import { GabimiIRuajtjes, RedaktuesiIFushave, RedaktuesiILlojeve, RedaktuesiIQytetit } from "@/components/njohja/Pjeset";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { Pulsi, Vije } from "@/components/Skeleti";
import { IKONAT, Ikona, Karta, Progresi, T } from "@/components/ui";
import { cvEFundit } from "@/lib/gati";
import { kategoriaEPunes } from "@/lib/kategorite";
import { fikKujtesenDitore, fikPunetERe, ndizKujtesenDitore, ndizPunetERe, useCilesimetEKujtesave } from "@/lib/kujtesat";
import { useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import {
  fshiDraftin,
  GabimRuajtjeje,
  gabimetEProfilit,
  lexoDraftin,
  lexoHapinENjohjes,
  PROFILI_BOSH,
  ruajDraftin,
  ruajHapinENjohjes,
  ruajProfiliDetajet,
  fushatPerRuajtje,
  shenoNjohjenTeMbyllur,
  useProfiliDetajet,
  vendosProfilinNeKujtese,
  type ProfiliDetajet,
} from "@/lib/profili-detajet";
import { listoPunet, type Puna } from "@/lib/punet";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

const HAPAT = ["profili", "cv", "gati", "njoftimet"] as const;
type Hapi = (typeof HAPAT)[number];

const TITUJT: Record<Hapi, { pyetja: string; pse: string }> = {
  profili: { pyetja: "Çfarë pune kërkon?", pse: "Fusha, vendi dhe lloji. Punët renditen sipas tyre." },
  cv: { pyetja: "Shto CV-në tënde", pse: "Me CV-në të themi sa i përshtatesh secilës punë." },
  gati: { pyetja: "Sa je gati?", pse: "Le ta shohim. Zgjidh një punë dhe në 30 sekonda e di sa je gati." },
  njoftimet: { pyetja: "Të njoftojmë?", pse: "Vetëm për këto dy gjëra. I ndryshon kur të duash te Cilësimet." },
};

const IKONA_ZILJA = { ios: "bell.fill", android: "notifications" } as const;

export default function Njohja() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const kufijte = useSafeAreaInsets();
  const { sesioni } = useSesioni();
  const uid = sesioni?.user.id ?? null;
  const { profili, gati: profiliGati } = useProfiliDetajet(uid);
  const { stili: stiliIDridhjes, dridhu } = useDridhja();

  const [ndryshimet, setNdryshimet] = useState<Partial<ProfiliDetajet>>({});
  const d: ProfiliDetajet = { ...(profili ?? PROFILI_BOSH), ...ndryshimet };
  const [i, setI] = useState<number | null>(null); // null = ende po lexohet ku mbeti
  const [kaCv, setKaCv] = useState<boolean | null>(null);
  const [provoi, setProvoi] = useState(false);
  const [duke_ruajtur, setDukeRuajtur] = useState(false);
  const [gabimIRuajtjes, setGabimIRuajtjes] = useState<string | null>(null);

  // Drafti në telefon (i njëjti si te "Plotëso profilin"): lexohet kur hapet, ruhet në çdo ndryshim, fshihet pas ruajtjes.
  const [draftiPer, setDraftiPer] = useState<string | null>(null);
  useEffect(() => {
    if (!uid) return;
    let aktiv = true;
    void lexoDraftin(uid).then((drafti) => {
      if (!aktiv) return;
      if (drafti) setNdryshimet((n) => ({ ...drafti, ...n }));
      setDraftiPer(uid);
    });
    return () => {
      aktiv = false;
    };
  }, [uid]);
  useEffect(() => {
    if (uid && draftiPer === uid) void ruajDraftin(uid, ndryshimet);
  }, [uid, draftiPer, ndryshimet]);

  // Ku mbeti: hapi i parë bosh. Pa fushë/qytet/lloj → 1; përndryshe hapi i ruajtur (min. 2); me CV, kapërce CV-në.
  useEffect(() => {
    if (!uid || !profiliGati || i !== null) return;
    let aktiv = true;
    Promise.all([lexoHapinENjohjes(uid), cvEFundit().catch(() => null)]).then(([iRuajtur, cv]) => {
      if (!aktiv) return;
      setKaCv(cv !== null);
      const p = profili ?? PROFILI_BOSH;
      const profiliBosh = p.fushat.length === 0 && !p.qyteti && p.llojet.length === 0 && !p.remote;
      let fillimi = profiliBosh ? 0 : Math.max(iRuajtur, 1);
      if (fillimi === 1 && cv) fillimi = 2;
      setI(Math.min(fillimi, HAPAT.length - 1));
    });
    return () => {
      aktiv = false;
    };
  }, [uid, profiliGati, profili, i]);

  const ndrysho = (p: Partial<ProfiliDetajet>) => {
    setGabimIRuajtjes(null);
    setNdryshimet((n) => ({ ...n, ...p }));
  };

  async function mbyll() {
    if (uid) await shenoNjohjenTeMbyllur(uid);
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  async function shkoTe(tjetri: number) {
    if (uid) await ruajHapinENjohjes(uid, tjetri);
    if (tjetri >= HAPAT.length) {
      prekja.sukses();
      njofto("Gati. Mund ta plotësosh profilin më vonë te Profili.", "sukses");
      await mbyll();
      return;
    }
    setProvoi(false);
    setI(tjetri);
  }

  // Hapi 1: ruhet menjëherë (upsert), që asgjë të mos humbë nëse e mbyll këtu.
  async function ruajHapinEPare() {
    if (!uid || duke_ruajtur) return;
    const gabimet = gabimetEProfilit(d);
    if (gabimet.fushat || gabimet.qyteti) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setDukeRuajtur(true);
    setGabimIRuajtjes(null);
    try {
      // Vetëm fushat e prekura: edhe kur profili s'u lexua (pa internet), ruajtja s'fshin çka ishte në server.
      const ruajtur = await ruajProfiliDetajet(d, fushatPerRuajtje(true, ndryshimet) ?? []);
      vendosProfilinNeKujtese(uid, ruajtur);
      await fshiDraftin(uid);
      setNdryshimet({});
      prekja.zgjedhje();
      await shkoTe(kaCv ? 2 : 1);
    } catch (e) {
      if (e instanceof GabimRuajtjeje && e.lloji === "pa_server") {
        // Serveri s'e ka ende tabelën: zgjedhjet mbeten në telefon (drafti) dhe Njohja vazhdon pa të bllokuar.
        void ruajDraftin(uid, ndryshimet);
        njofto(e.message);
        await shkoTe(kaCv ? 2 : 1);
      } else if (e instanceof GabimRuajtjeje) {
        prekja.gabim();
        void ruajDraftin(uid, ndryshimet);
        setGabimIRuajtjes(e.message);
      } else {
        prekja.gabim();
        njofto(e instanceof Error ? e.message : "S'u ruajt. Kontrollo internetin dhe provo sërish.", "gabim");
      }
    } finally {
      setDukeRuajtur(false);
    }
  }

  if (i === null) {
    return (
      <View style={[styles.flex, styles.qendra, { backgroundColor: t.sfondi }]}>
        <Pulsi>
          <View style={styles.skeleti} accessibilityLabel="Po hapet">
            <Vije gjeresia="60%" lartesia={24} />
            <Vije gjeresia="90%" lartesia={14} />
          </View>
        </Pulsi>
      </View>
    );
  }

  const hapi = HAPAT[i];
  const { pyetja, pse } = TITUJT[hapi];

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: t.sfondi }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={[styles.koka, { paddingTop: kufijte.top + 8 }]}>
        <View style={styles.kokaRreshti}>
          {i > 0 ? (
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel="Hapi i mëparshëm"
              hitSlop={8}
              onPress={() => {
                prekja.zgjedhje();
                setProvoi(false);
                setI(i - 1);
              }}
              style={styles.butoniIKokes}
            >
              <View style={{ transform: [{ rotate: "180deg" }] }}>
                <Ikona emri={IKONAT.shigjeta} madhesia={18} ngjyra={t.teksti} />
              </View>
            </Prekshme>
          ) : (
            <View style={styles.butoniIKokes} />
          )}
          <T zbehur pesha="gjysme" madhesia={13.5} accessibilityLiveRegion="polite">
            {i + 1} nga {HAPAT.length}
          </T>
          <Prekshme accessibilityRole="button" accessibilityLabel="Mbyll" hitSlop={8} shkalla={0.9} onPress={() => void mbyll()} style={styles.butoniIKokes}>
            <Ikona emri={IKONAT.mbyll} madhesia={30} ngjyra={t.zbehur} />
          </Prekshme>
        </View>
        <Progresi vlera={(i + 1) / HAPAT.length} />
      </View>

      <ScrollView contentContainerStyle={styles.permbajtja} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        <T pesha="trashe" madhesia={26} style={styles.pyetja} accessibilityRole="header">
          {pyetja}
        </T>
        <T zbehur madhesia={15}>
          {pse}
        </T>
        <View style={styles.redaktuesi}>
          {hapi === "profili" && (
            <View style={styles.seksionet}>
              <RedaktuesiIFushave d={d} ndrysho={ndrysho} gabimet={provoi ? gabimetEProfilit(d) : {}} />
              <T pesha="trashe" madhesia={17}>
                Ku?
              </T>
              <RedaktuesiIQytetit d={d} ndrysho={ndrysho} gabimet={provoi ? gabimetEProfilit(d) : {}} />
              <T pesha="trashe" madhesia={17}>
                Çfarë lloj pune?
              </T>
              <RedaktuesiILlojeve d={d} ndrysho={ndrysho} gabimet={{}} />
            </View>
          )}
          {hapi === "cv" && (
            <HapiICv
              kaCv={kaCv === true}
              hap={(rruga) => {
                // Hapi i radhës ruhet para se të dalësh: kur kthehesh, vazhdon te "Sa je gati?".
                if (uid) void ruajHapinENjohjes(uid, 2);
                setI(2);
                router.push(rruga);
              }}
            />
          )}
          {hapi === "gati" && <HapiIGatishmerise fushat={d.fushat} kthehuTeCv={() => setI(1)} />}
          {hapi === "njoftimet" && <HapiINjoftimeve />}
        </View>
      </ScrollView>

      {hapi === "profili" && gabimIRuajtjes && (
        <View style={[styles.gabimi, { backgroundColor: t.sfondi }]}>
          <GabimiIRuajtjes mesazhi={gabimIRuajtjes} riprovo={() => void ruajHapinEPare()} duke_punuar={duke_ruajtur} />
        </View>
      )}
      <View style={[styles.fundi, { paddingBottom: Math.max(kufijte.bottom, 12), borderTopColor: t.vija, backgroundColor: t.sfondi }]}>
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel={hapi === "njoftimet" ? "Mbaro pa njoftime" : "Më vonë"}
          onPress={() => {
            prekja.zgjedhje();
            void shkoTe(i + 1);
          }}
          style={styles.kaperce}
        >
          <T pesha="gjysme" madhesia={15} zbehur>
            Më vonë
          </T>
        </Prekshme>
        <Animated.View style={[styles.flex, stiliIDridhjes]}>
          <ButoniKryesor
            teksti={hapi === "njoftimet" ? "Mbaro" : "Vazhdo"}
            duke_punuar={duke_ruajtur}
            onPress={() => (hapi === "profili" ? void ruajHapinEPare() : void shkoTe(i + 1))}
          />
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Hapi 2 (bordi 03/72): dy rrugë të barabarta, PDF ose 5 pyetje. */
function HapiICv({ kaCv, hap }: { kaCv: boolean; hap: (rruga: Href) => void }) {
  const t = useTema();
  return (
    <View style={styles.seksionet}>
      {kaCv && (
        <T madhesia={14.5} ngjyra={t.okTekst}>
          E ke një CV. Mund ta përmirësosh ose të vazhdosh.
        </T>
      )}
      <View style={styles.dyRruge}>
        <OpsioniIMadh
          ikona={IKONAT.dokumenti}
          titulli="Ngarko PDF"
          teksti="Deri në 5 MB"
          onPress={() => hap("/cv" as Href)}
        />
        <OpsioniIMadh
          ikona={IKONAT.mikrofoni}
          titulli="S'kam CV"
          teksti="5 pyetje, rreth 3 minuta"
          onPress={() => hap("/cv/ndertoje" as Href)}
        />
      </View>
      <T zbehur madhesia={13}>
        CV-ja jote shihet vetëm nga ti.
      </T>
    </View>
  );
}

function OpsioniIMadh({
  ikona,
  titulli,
  teksti,
  onPress,
}: {
  ikona: { ios: string; android: string };
  titulli: string;
  teksti: string;
  onPress: () => void;
}) {
  const t = useTema();
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={`${titulli}. ${teksti}`}
      onPress={() => {
        prekja.zgjedhje();
        onPress();
      }}
      style={[styles.opsioniIMadh, { backgroundColor: t.karta, borderColor: t.vija }]}
    >
      <View style={[styles.ikonaEMadhe, { backgroundColor: t.karta2 }]}>
        <Ikona emri={ikona} madhesia={24} ngjyra={t.teksti} />
      </View>
      <T pesha="trashe" madhesia={17} style={styles.qendroj}>
        {titulli}
      </T>
      <T zbehur madhesia={13} style={styles.qendroj}>
        {teksti}
      </T>
    </Prekshme>
  );
}

/** Hapi 3 (bordi 73): deri në 5 punë të hapura nga fusha jote → "A jam gati?". Pa CV: së pari CV-ja. */
function HapiIGatishmerise({ fushat, kthehuTeCv }: { fushat: ProfiliDetajet["fushat"]; kthehuTeCv: () => void }) {
  const t = useTema();
  const router = useRouter();
  const [punet, setPunet] = useState<Puna[] | null>(null);
  const [kaCv, setKaCv] = useState<boolean | null>(null);
  const [gabim, setGabim] = useState(false);
  useEffect(() => {
    let aktiv = true;
    Promise.all([meKohe(listoPunet(), KOHA_E_LEXIMIT), cvEFundit().catch(() => null)])
      .then(([lista, cv]) => {
        if (!aktiv) return;
        setKaCv(cv !== null);
        const sot = new Date();
        const hapur = lista.filter((p) => etiketaEAfatit(p, sot)?.kaloi !== true);
        const ngaFusha = fushat.length ? hapur.filter((p) => fushat.includes(kategoriaEPunes(p.titulli, p.private ? null : p.roli))) : hapur;
        setPunet((ngaFusha.length ? ngaFusha : hapur).slice(0, 5));
      })
      .catch(() => aktiv && setGabim(true));
    return () => {
      aktiv = false;
    };
  }, [fushat]);

  if (gabim) {
    return (
      <T zbehur madhesia={14}>
        S&apos;u lexuan punët. Mund ta bësh këtë më vonë te Punët.
      </T>
    );
  }
  if (punet === null || kaCv === null) {
    return (
      <Pulsi>
        <View style={styles.skeleti} accessibilityLabel="Po lexohen punët">
          <Vije gjeresia="80%" lartesia={16} />
          <Vije gjeresia="70%" lartesia={16} />
          <Vije gjeresia="75%" lartesia={16} />
        </View>
      </Pulsi>
    );
  }
  if (!kaCv) {
    return (
      <View style={styles.seksionet}>
        <T madhesia={15}>Për numrin e parë duhet një CV: AI-ja e krahason me shpalljen.</T>
        <ButoniKryesor teksti="Shto CV-në" onPress={kthehuTeCv} />
      </View>
    );
  }
  return (
    <Karta style={styles.lista}>
      {punet.map((p, k) => (
        <Prekshme
          key={p.id}
          accessibilityRole="button"
          accessibilityLabel={`Shih sa je gati për ${p.titulli}, ${p.kompania}`}
          shkalla={1}
          onPress={() => {
            prekja.zgjedhje();
            router.push({ pathname: "/gati/[id]", params: { id: p.id } });
          }}
          style={[styles.rreshti, k > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}
        >
          <View style={styles.flex}>
            <T pesha="trashe" madhesia={15.5} numberOfLines={2}>
              {p.titulli}
            </T>
            <T zbehur madhesia={13}>
              {p.kompania}, {p.qyteti}
            </T>
          </View>
          <T pesha="gjysme" madhesia={13.5}>
            Shih sa je gati
          </T>
          <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
        </Prekshme>
      ))}
    </Karta>
  );
}

/** Hapi 4 (bordi 74): njoftimet në kontekst, me çelësat e sistemit; leja kërkohet vetëm kur ndez njërën. */
function HapiINjoftimeve() {
  const t = useTema();
  const njofto = useNjoftim();
  const c = useCilesimetEKujtesave();
  async function nderro(ndiz: () => Promise<"dhene" | "refuzuar" | "gabim">, fik: () => Promise<void>, vlera: boolean) {
    prekja.zgjedhje();
    if (!vlera) {
      await fik();
      return;
    }
    const leja = await ndiz();
    if (leja === "refuzuar") njofto("Njoftimet janë të fikura te telefoni. I ndez te cilësimet e telefonit.", "info");
    else if (leja === "gabim") njofto("S'u ndez. Provo përsëri te Cilësimet.", "gabim");
  }
  return (
    <Karta style={styles.lista}>
      <View style={styles.rreshti}>
        <Ikona emri={IKONA_ZILJA} madhesia={18} ngjyra={t.teksti} />
        <View style={styles.flex}>
          <T pesha="gjysme" madhesia={15.5}>
            Praktiko sot
          </T>
          <T zbehur madhesia={13}>
            Një kujtesë në ditë për një intervistë të shkurtër
          </T>
        </View>
        <Switch value={c.ditore} onValueChange={(v) => void nderro(ndizKujtesenDitore, fikKujtesenDitore, v)} accessibilityLabel="Praktiko sot" />
      </View>
      <View style={[styles.rreshti, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}>
        <Ikona emri={IKONAT.canta} madhesia={18} ngjyra={t.teksti} />
        <View style={styles.flex}>
          <T pesha="gjysme" madhesia={15.5}>
            Punë të reja
          </T>
          <T zbehur madhesia={13}>
            Kur dalin punë të reja për ty
          </T>
        </View>
        <Switch value={c.punetERe} onValueChange={(v) => void nderro(ndizPunetERe, fikPunetERe, v)} accessibilityLabel="Punë të reja" />
      </View>
    </Karta>
  );
}

const styles = StyleSheet.create({
  gabimi: { paddingHorizontal: 18, paddingBottom: 8 },
  flex: { flex: 1 },
  qendra: { alignItems: "center", justifyContent: "center" },
  qendroj: { textAlign: "center" },
  koka: { paddingHorizontal: 18, gap: 10, paddingBottom: 6 },
  kokaRreshti: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  butoniIKokes: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  permbajtja: { padding: 18, gap: 8, paddingBottom: 40 },
  pyetja: { letterSpacing: -0.5, marginTop: 6 },
  redaktuesi: { marginTop: 14 },
  seksionet: { gap: 14 },
  dyRruge: { flexDirection: "row", gap: 12 },
  opsioniIMadh: { flex: 1, alignItems: "center", gap: 8, padding: 18, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, minHeight: 150 },
  ikonaEMadhe: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  lista: { padding: 0, overflow: "hidden" },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 12, minHeight: 60 },
  skeleti: { gap: 10, width: "100%", padding: 18 },
  fundi: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 18, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  kaperce: { minHeight: 52, minWidth: 88, alignItems: "center", justifyContent: "center" },
});
