// Plotëso profilin (rishikimi UX #3): emri, linqet dhe gjithçka që s'hyn te 4 ekranet e Njohjes, në seksione, me matës. Vetëm ti i sheh (RLS, vetëm pronari);
// punëdhënësi s'sheh asgjë prej këtyre derisa ta zbulosh vetë identitetin (rregulli i anonimitetit).
// Fotoja: seksioni i parë (src/components/RedaktuesiIFotos.tsx), te bucket-i privat "fotot".
import { Stack, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ButoniKryesor, Fusha, Udhezimi } from "@/components/Forma";
import {
  GabimiIRuajtjes,
  RedaktuesiIAftesive,
  RedaktuesiIFushave,
  RedaktuesiIGjuheve,
  RedaktuesiILinqeve,
  RedaktuesiILlojeve,
  RedaktuesiINivelit,
  RedaktuesiIPages,
  RedaktuesiIPikave,
  RedaktuesiIPrioriteteve,
  RedaktuesiIQytetit,
  RedaktuesiIStudimeve,
} from "@/components/njohja/Pjeset";
import { useNjoftim } from "@/components/Njoftimet";
import RedaktuesiIFotos from "@/components/RedaktuesiIFotos";
import { Pulsi, Vije } from "@/components/Skeleti";
import { Karta, Progresi, T } from "@/components/ui";
import { useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import {
  fshiDraftin,
  fushatPerRuajtje,
  GabimRuajtjeje,
  gabimetEProfilit,
  GJUHA_E_PARE,
  HAPAT_E_NJOHJES,
  hapiKaPergjigje,
  lexoDraftin,
  ndryshoEmrin,
  PROFILI_BOSH,
  ruajDraftin,
  ruajProfiliDetajet,
  useProfiliDetajet,
  vendosProfilinNeKujtese,
  type ProfiliDetajet,
} from "@/lib/profili-detajet";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

function Seksioni({ titulli, children }: { titulli: string; children: ReactNode }) {
  return (
    <View style={styles.seksioni}>
      <T pesha="gjysme" madhesia={13} zbehur style={styles.kokaESeksionit} accessibilityRole="header">
        {titulli}
      </T>
      <Karta style={styles.karta}>{children}</Karta>
    </View>
  );
}

export default function NdryshoProfilin() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const kufijte = useSafeAreaInsets();
  const { sesioni, profili: profiliIBazes, rifreskoProfilin } = useSesioni();
  const uid = sesioni?.user.id ?? null;
  const { profili, ngarkuar, deshtoi, rilexo } = useProfiliDetajet(uid);
  const { stili: stiliIDridhjes, dridhu } = useDridhja();

  const [ndryshimet, setNdryshimet] = useState<Partial<ProfiliDetajet>>({});
  const baza = profili ?? PROFILI_BOSH;
  // Shqipja amtare vjen e shtuar kur s'ka asnjë gjuhë (ndryshohet ose hiqet; ruhet me "Ruaj").
  const parazgjedhja: Partial<ProfiliDetajet> = ngarkuar && baza.gjuhet.length === 0 ? { gjuhet: [GJUHA_E_PARE] } : {};
  const d: ProfiliDetajet = { ...baza, ...parazgjedhja, ...ndryshimet };
  const [gabimIRuajtjes, setGabimIRuajtjes] = useState<string | null>(null);

  // Drafti në telefon: lexohet një herë kur hapet (çka shkrove para një ruajtjeje të dështuar), pastaj ruhet në çdo ndryshim.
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
  const plotesuar = HAPAT_E_NJOHJES.filter((h) => hapiKaPergjigje(h, d)).length;
  const [emri, setEmri] = useState<string | null>(null); // null = s'u prek: emri i profilit
  const emriIDukshem = emri ?? profiliIBazes?.emri ?? "";
  const [provoi, setProvoi] = useState(false);
  const [duke_ruajtur, setDukeRuajtur] = useState(false);
  const ruajtja = useRef(false);

  const gabimet: Partial<Record<string, string>> = { ...gabimetEProfilit(d) };
  const emriIPastruar = emriIDukshem.trim();
  if (emri !== null && (emriIPastruar.length < 2 || emriIPastruar.length > 80)) gabimet.emri = "Emri ka 2 deri në 80 shenja.";
  const kaGabim = Object.keys(gabimet).length > 0;
  const gabimetEDukshme = provoi ? gabimet : {};

  const ndrysho = (p: Partial<ProfiliDetajet>) => {
    setGabimIRuajtjes(null);
    setNdryshimet((n) => ({ ...n, ...p }));
  };
  const r = { d, ndrysho, gabimet: gabimetEDukshme };

  async function ruaj() {
    // Pa profilin e vërtetë s'ruhet asgjë: një formular bosh do ta mbishkruante (butoni është i fikur, kjo është roja e dytë).
    const fushat = fushatPerRuajtje(ngarkuar, { ...parazgjedhja, ...ndryshimet });
    if (!uid || ruajtja.current || fushat === null) return;
    if (kaGabim) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      njofto(Object.values(gabimet)[0] ?? "Kontrollo të dhënat.", "gabim");
      return;
    }
    ruajtja.current = true;
    setDukeRuajtur(true);
    let emriURuajt = false;
    setGabimIRuajtjes(null);
    try {
      if (emri !== null && emriIPastruar !== (profiliIBazes?.emri ?? "")) {
        const i_ri = await ndryshoEmrin(emriIPastruar);
        if (profiliIBazes) rifreskoProfilin({ ...profiliIBazes, emri: i_ri });
        setEmri(null);
        emriURuajt = true;
      }
      const ruajtur = fushat.length > 0 ? await ruajProfiliDetajet(d, fushat) : baza;
      vendosProfilinNeKujtese(uid, ruajtur);
      await fshiDraftin(uid);
      prekja.sukses();
      njofto("Profili u ruajt", "sukses");
      if (router.canGoBack()) router.back();
    } catch (e) {
      prekja.gabim();
      const mesazhi = e instanceof Error ? e.message : "S'u ruajt. Kontrollo internetin dhe provo përsëri.";
      const profiliIRuajtur = e instanceof GabimRuajtjeje ? e.profiliIRuajtur : undefined;
      if (profiliIRuajtur) {
        vendosProfilinNeKujtese(uid, profiliIRuajtur);
        const mbetur = { fusha_tjeter: d.fusha_tjeter };
        setNdryshimet(mbetur);
        await ruajDraftin(uid, mbetur);
      } else {
        await ruajDraftin(uid, { ...parazgjedhja, ...ndryshimet });
      }
      setGabimIRuajtjes(emriURuajt && !profiliIRuajtur ? "Emri u ruajt. " + mesazhi : mesazhi);
    } finally {
      // Butoni kthehet gjithmonë: gjendja e tij varet vetëm nga vlefshmëria, jo nga gabimi i fundit.
      ruajtja.current = false;
      setDukeRuajtur(false);
    }
  }

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: t.sfondi }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: "Plotëso profilin" }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.permbajtja}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <RedaktuesiIFotos uid={uid} emri={emriIDukshem || profiliIBazes?.emri || null} />
        {/* Matësi: sa nga 10 pjesët e "Na trego për veten" janë plotësuar (opsionale, pa nxitim). */}
        <View style={styles.matesi} accessible accessibilityLabel={`${plotesuar} nga ${HAPAT_E_NJOHJES.length} pjesë të plotësuara`}>
          <T pesha="gjysme" madhesia={14}>
            {plotesuar} nga {HAPAT_E_NJOHJES.length}
          </T>
          <View style={styles.flex}>
            <Progresi vlera={plotesuar / HAPAT_E_NJOHJES.length} />
          </View>
        </View>
        <T zbehur madhesia={13.5}>
          Vetëm ti i sheh këto. Punëdhënësit s&apos;i shohin derisa ta zbulosh vetë identitetin.
        </T>

        {!ngarkuar && (
          <Karta style={styles.karta}>
            {deshtoi ? (
              <>
                <T pesha="trashe" madhesia={16}>
                  S&apos;u lexua profili yt
                </T>
                <T zbehur madhesia={14}>
                  Kontrollo internetin. Derisa të lexohet, s&apos;ruajmë asgjë, që të mos humbasë çka ke tashmë.
                </T>
                <ButoniKryesor teksti="Provo sërish" onPress={rilexo} />
              </>
            ) : (
              <Pulsi>
                <View style={styles.karta} accessibilityLabel="Po lexohet profili yt">
                  <Vije gjeresia="50%" lartesia={16} />
                  <Vije gjeresia="85%" lartesia={12} />
                </View>
              </Pulsi>
            )}
          </Karta>
        )}
        {ngarkuar && (
        <>
        <Seksioni titulli="Emri">
          <Fusha
            value={emriIDukshem}
            onChangeText={setEmri}
            placeholder="Emri dhe mbiemri"
            accessibilityLabel="Emri"
            maxLength={80}
            gabim={!!gabimetEDukshme.emri}
          />
          <Udhezimi shfaq={!!gabimetEDukshme.emri}>{gabimetEDukshme.emri ?? ""}</Udhezimi>
        </Seksioni>
        <Seksioni titulli="Fushat që të interesojnë">
          <RedaktuesiIFushave {...r} />
        </Seksioni>
        <Seksioni titulli="Niveli">
          <RedaktuesiINivelit {...r} />
        </Seksioni>
        <Seksioni titulli="Studimet">
          <RedaktuesiIStudimeve {...r} />
        </Seksioni>
        <Seksioni titulli="Qyteti dhe gatishmëria">
          <RedaktuesiIQytetit {...r} />
        </Seksioni>
        <Seksioni titulli="Lloji i punës">
          <RedaktuesiILlojeve {...r} />
        </Seksioni>
        <Seksioni titulli="Aftësitë">
          <RedaktuesiIAftesive {...r} />
        </Seksioni>
        <Seksioni titulli="Pikat e forta">
          <RedaktuesiIPikave {...r} />
        </Seksioni>
        <Seksioni titulli="Gjuhët">
          <RedaktuesiIGjuheve {...r} />
        </Seksioni>
        <Seksioni titulli="Çka ka rëndësi">
          <RedaktuesiIPrioriteteve {...r} />
        </Seksioni>
        <Seksioni titulli="Paga që pret">
          <RedaktuesiIPages {...r} />
        </Seksioni>
        <Seksioni titulli="Linqet">
          <RedaktuesiILinqeve {...r} />
        </Seksioni>
        </>
        )}
      </ScrollView>
      <View style={[styles.fundi, { paddingBottom: Math.max(kufijte.bottom, 12), borderTopColor: t.vija, backgroundColor: t.sfondi }]}>
        {gabimIRuajtjes && <GabimiIRuajtjes mesazhi={gabimIRuajtjes} riprovo={() => void ruaj()} duke_punuar={duke_ruajtur} />}
        <Animated.View style={stiliIDridhjes}>
          <ButoniKryesor teksti="Ruaj" duke_punuar={duke_ruajtur} joValid={!ngarkuar || (provoi && kaGabim)} onPress={ruaj} />
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  matesi: { flexDirection: "row", alignItems: "center", gap: 12 },
  flex: { flex: 1 },
  permbajtja: { padding: 18, gap: 10, paddingBottom: 40 },
  seksioni: { gap: 6, marginTop: 8 },
  kokaESeksionit: { paddingHorizontal: 6 },
  karta: { gap: 10 },
  fundi: { paddingHorizontal: 18, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
});
