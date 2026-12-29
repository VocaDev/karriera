import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import {
  Platform,
  StyleSheet,
  View,
  type TextInputInstance,
} from "react-native";
import Animated, { useSharedValue } from "react-native-reanimated";

import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import ButoniGoogle from "@/components/ButoniGoogle";
import Fillimi from "@/components/Fillimi";
import { ZgjedhjaMeKarta, type Mundesia } from "@/components/intervista/ZgjedhjaMeKarta";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { MbiTastiere, ScrollMeFusha, useKufijte } from "@/components/Tastiera";
import Unaza from "@/components/Unaza";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { perkthe } from "@/i18n/tekstet";
import { hyrMeGoogle } from "@/lib/google";
import {
  dergoMireseardhjen,
  dil,
  EMRAT_E_LLOJEVE,
  hyr,
  kerkoRivendosjen,
  llojiNgaGabimi,
  regjistrohu,
  vendosEmailinERivendosjes,
  type TeDhenatERegjistrimit,
} from "@/lib/hyrja";
import { useDridhja } from "@/lib/levizja";
import { filloKthimin, kthehuISigurt, pastroKthimin, useKthimi, veprimiNgaParametri } from "@/lib/mysafiri";
import { RRUGA_E_SOT, kuPasHyrjes } from "@/lib/pas-hyrjes";
import { prekja } from "@/lib/prekja";
import { hapPrezantimin } from "@/lib/prezantimi";
import { HYR_PERSERI } from "@/lib/mesazhet";
import { ruajPunen } from "@/lib/ruajtura";
import { KOHA_E_LEXIMIT, meKohe, pamjaEGabimit } from "@/lib/rrjeti";
import { useSesioni } from "@/lib/sesioni";
import { useSesioniSkaduar } from "@/lib/sesioni-skaduar";
import { GRADIENTI, SHKALLA_TEKSTIT, gjurma, useTema } from "@/lib/tema";

type Menyra = "hyr" | "regjistrohu";
type LlojiIZgjedhur = TeDhenatERegjistrimit["lloji"];

const EMAIL_I_SAKTE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Google kthen te app-i me "karriera://"; versioni web është vetëm për zhvillim.
const KA_GOOGLE = Platform.OS !== "web";

const IKONA_SHFAQ = { ios: "eye", android: "visibility" } as const;
const IKONA_FSHIH = { ios: "eye.slash", android: "visibility_off" } as const;

/** Butoni "sy" brenda fushës së fjalëkalimit (UX #1): 44 pt, me etiketë për lexuesin e ekranit. */
function SyriIFjalekalimit({ shfaq, onPress }: { shfaq: boolean; onPress: () => void }) {
  const t = useTema();
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={shfaq ? "Fshih fjalëkalimin" : "Shfaq fjalëkalimin"}
      accessibilityState={{ selected: shfaq }}
      hitSlop={4}
      shkalla={0.9}
      onPress={() => {
        prekja.zgjedhje();
        onPress();
      }}
      style={styles.syri}
    >
      <Ikona emri={shfaq ? IKONA_FSHIH : IKONA_SHFAQ} madhesia={20} ngjyra={t.zbehur} />
    </Prekshme>
  );
}

/** Fushë me ikonë majtas; korniza errësohet kur fusha ka fokusin (e kuqja e gabimit mbetet mbi të). */
function FushaMeIkone({
  ikona,
  gabim,
  style,
  onFocus,
  onBlur,
  ...props
}: ComponentProps<typeof Fusha> & { ikona: { ios: string; android: string } }) {
  const t = useTema();
  const [fokusi, setFokusi] = useState(false);
  return (
    <View style={styles.fushaMeIkone}>
      <Fusha
        {...props}
        gabim={gabim}
        onFocus={(e) => {
          setFokusi(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFokusi(false);
          onBlur?.(e);
        }}
        style={[styles.fushaPerIkonen, !gabim && { borderColor: fokusi ? t.teksti : t.vija }, style]}
      />
      <View style={styles.ikonaEFushes} pointerEvents="none">
        <Ikona emri={ikona} madhesia={19} ngjyra={t.zbehur} />
      </View>
    </View>
  );
}

const LLOJET: readonly Mundesia<LlojiIZgjedhur>[] = [
  {
    vlera: "kerkues",
    emri: "Kërkoj punë",
    pershkrimi: "Gjej punë dhe ushtro intervistën",
    ikona: IKONAT.personi,
  },
  {
    vlera: "punedhenes",
    emri: "Punëdhënës",
    pershkrimi: "Posto punë dhe menaxho shpalljet",
    ikona: IKONAT.canta,
  },
];

// Regjistrimi hap pas hapi: 1 Lloji · 2 Të dhënat. Këtu shfaqen vetëm hapat që punojnë: verifikimi me kod shtohet kur
// ndizet "Confirm email".
const HAPAT = ["Lloji i llogarisë", "Të dhënat"] as const;

function HapatERegjistrimit({ hapi }: { hapi: 1 | 2 }) {
  const t = useTema();
  return (
    <View style={styles.hapat} accessible accessibilityLabel={`Hapi ${hapi} nga ${HAPAT.length}: ${HAPAT[hapi - 1]}`}>
      <View style={styles.hapatShiritat}>
        {HAPAT.map((h, i) => (
          <View key={h} style={[styles.hapiShiriti, { backgroundColor: i < hapi ? t.theksi : t.vija }]} />
        ))}
      </View>
      <T zbehur pesha="mesme" madhesia={13}>
        {`Hapi ${hapi} nga ${HAPAT.length} · ${HAPAT[hapi - 1]}`}
      </T>
    </View>
  );
}

// Hyrja dhe regjistrimi (bordi: ekranet 01 dhe 57). Mysafiri e hap nga "Hyr" në kokë ose nga fleta "Krijo llogari që të …"
// (parametrat: menyra, kthehu, veprimi; src/lib/mysafiri.ts). Pas hyrjes si kërkues, ky ekran e kthen atje nga erdhi.
export default function Hyrja() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const kufijte = useKufijte();
  const { sesioni, mysafir, profili, profiliPaRol, gabimiIProfilit, rifreskoProfilin } = useSesioni();
  const params = useLocalSearchParams<{ menyra?: string; kthehu?: string; veprimi?: string }>();
  const { stili: stiliIButonit, dridhu } = useDridhja();
  const sesioniSkaduar = useSesioniSkaduar();
  const unaza = useSharedValue(0.78);
  const fjalekalimiRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);

  const [menyra, setMenyra] = useState<Menyra>(params.menyra === "regjistrohu" ? "regjistrohu" : "hyr");
  const [hapi, setHapi] = useState<1 | 2>(1);
  const [lloji, setLloji] = useState<LlojiIZgjedhur>("kerkues");
  const [emri, setEmri] = useState("");
  const [organizata, setOrganizata] = useState("");
  const [email, setEmail] = useState("");
  const [fjalekalimi, setFjalekalimi] = useState("");
  const [shfaqFjalekalimin, setShfaqFjalekalimin] = useState(false);
  // "Harrove fjalëkalimin?": hap hapin me një fushë email; pas dërgimit hapet ekrani i kodit (fjalekalimi-i-ri), me
  // të njëjtin mesazh për çdo email (pa zbuluar llogaritë).
  const [rivendosja, setRivendosja] = useState<"jo" | "forma">("jo");
  const [provoi, setProvoi] = useState(false);
  const [duke_punuar, setDukePunuar] = useState(false);
  const [meGoogle, setMeGoogle] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  // Konfirmimi i email-it i ndezur: llogaria u krijua, por pa sesion. Informacion, jo gabim.
  const [konfirmo, setKonfirmo] = useState<string | null>(null);

  // Mysafiri që e hapi këtë ekran mbi app (jo hyrja si ekrani i parë): ka ku të kthehet dhe sheh X-in.
  const [ngaMysafiri] = useState(mysafir);
  const kthimi = useKthimi();
  const uKthye = useRef(false);

  // Ku të kthehet pas hyrjes. Mbyllja e ekranit (me ose pa hyrje) e fshin.
  useEffect(() => {
    if (!ngaMysafiri) return;
    filloKthimin({ kthehu: kthehuISigurt(params.kthehu), veprimi: veprimiNgaParametri(params.veprimi) });
    return () => pastroKthimin();
  }, [ngaMysafiri, params.kthehu, params.veprimi]);

  // Profili i kërkuesit është gati (pas hyrjes, ose pas zgjedhjes së rolit te regjistrimi). Hyrja e thjeshtë të çon te Sot
  // (src/lib/pas-hyrjes.ts); kur mysafiri kishte nisur diçka, veprimi (⭐) kryhet, ky ekran mbyllet dhe hapet `kthehu`.
  // Organizatat s'kalojnë këtu: rojet i çojnë te Punët e mia.
  useEffect(() => {
    if (!kthimi || profili?.lloji !== "kerkues" || uKthye.current) return;
    uKthye.current = true;
    const { veprimi } = kthimi;
    const ku = kuPasHyrjes(kthimi);
    (async () => {
      if (veprimi?.lloji === "ruaj") {
        try {
          await meKohe(ruajPunen(veprimi.punaId), KOHA_E_LEXIMIT);
          njofto("Puna u ruajt", "sukses");
        } catch {
          njofto("Puna s'u ruajt. Provoje përsëri te puna.", "gabim");
        }
      }
      if (!router.canGoBack()) {
        router.replace((ku.lloji === "mbrapa" && ku.kthehu ? ku.kthehu : RRUGA_E_SOT) as Href);
        return;
      }
      // Hyrja (dhe mirëseardhja që u zëvendësua prej saj) del nga stack-u; poshtë janë tab-at e mysafirit.
      router.back();
      if (ku.lloji === "sot") router.navigate(RRUGA_E_SOT as Href);
      else if (ku.kthehu) router.push(ku.kthehu as Href);
    })();
  }, [kthimi, profili, router, njofto]);

  const regjistrim = menyra === "regjistrohu";
  const mungon = {
    emri: regjistrim && emri.trim().length < 2,
    organizata: regjistrim && lloji === "punedhenes" && organizata.trim().length < 2,
    email: !EMAIL_I_SAKTE.test(email.trim()),
    // Rregulli i 6 shkronjave vlen vetëm kur krijohet fjalëkalimi; te hyrja mjafton që të mos jetë bosh
    // (llogaritë e vjetra mund të kenë fjalëkalim tjetër, dhe serveri e kontrollon vetë).
    fjalekalimi: regjistrim ? fjalekalimi.length < 6 : fjalekalimi.length === 0,
  };
  const valide = !mungon.emri && !mungon.organizata && !mungon.email && !mungon.fjalekalimi;

  async function dergoRivendosjen() {
    if (duke_punuar) return;
    if (mungon.email) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setDukePunuar(true);
    setGabimi(null);
    try {
      await kerkoRivendosjen(email);
      prekja.sukses();
      vendosEmailinERivendosjes(email);
      router.push("/fjalekalimi-i-ri" as Href);
    } catch (e) {
      prekja.gabim();
      // Ky ekran është ende vetëm shqip (rregulli i tekstet.ts): gabimi merret në shqip.
      setGabimi(perkthe("sq", `rivendosja.gabim.${llojiNgaGabimi(e)}`));
    } finally {
      setDukePunuar(false);
    }
  }

  function ndryshoMenyren(e: Menyra) {
    if (e === menyra) return;
    prekja.zgjedhje();
    setRivendosja("jo");
    setMenyra(e);
    setHapi(1);
    setProvoi(false);
    setGabimi(null);
    setKonfirmo(null);
  }

  async function dergo() {
    if (duke_punuar) return; // pa dërgime të dyfishta
    if (!valide) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setDukePunuar(true);
    setGabimi(null);
    setKonfirmo(null);
    try {
      if (regjistrim) {
        const pas = await regjistrohu({ email, fjalekalimi, emri, lloji, organizata });
        if (pas.gjendja === "konfirmo_email") {
          // Pa sesion: s'ka ku të shkojë; mesazhi mbetet në ekran dhe butoni kthehet.
          prekja.sukses();
          setKonfirmo(pas.mesazhi);
          setDukePunuar(false);
          return;
        }
        // Momenti i suksesit (Flutura, 30.11): prezantimi "Mirë se erdhe", pastaj "Çfarë pune kërkon?" dhe njohja.
        hapPrezantimin({ lloji, emri: lloji === "punedhenes" ? organizata : emri });
        void dergoMireseardhjen();
      } else {
        await hyr(email, fjalekalimi);
      }
      prekja.sukses();
      // Rojet te _layout.tsx e çojnë llogarinë te ekranet e saj sapo të lexohet profili.
    } catch (e) {
      prekja.gabim();
      dridhu();
      setGabimi(e instanceof Error ? e.message : "Diçka shkoi keq. Provo përsëri.");
      setDukePunuar(false);
    }
  }

  async function vazhdoMeGoogle() {
    if (duke_punuar) return;
    prekja.zgjedhje();
    setDukePunuar(true);
    setMeGoogle(true);
    setProvoi(false);
    setGabimi(null);
    setKonfirmo(null);
    try {
      const h = await hyrMeGoogle();
      if (h.gjendja === "anuluar") {
        setDukePunuar(false);
        setMeGoogle(false);
        return;
      }
      // Llogaria e re me Google është gjithmonë kërkues (krijo_profilin): njësoj si pas regjistrimit me email.
      if (h.eRe) {
        hapPrezantimin({ lloji: "kerkues", emri: h.emri });
        void dergoMireseardhjen();
      }
      prekja.sukses();
    } catch (e) {
      prekja.gabim();
      setGabimi(e instanceof Error ? e.message : "Diçka shkoi keq. Provo përsëri.");
      setDukePunuar(false);
      setMeGoogle(false);
    }
  }

  // Kërkues i ri (ose i vjetër pa rol): zgjedh rolin dhe gjuhën e intervistës para se të hyjë në app.
  if (sesioni && profiliPaRol) return <Fillimi profili={profiliPaRol} />;

  // Ke hyrë, por profili s'u lexua (p.sh. pa internet) dhe s'ka asnjë të ruajtur në telefon: mos e ngec përdoruesin.
  const pamjaProfilit = pamjaEGabimit(gabimiIProfilit ?? "", "S'u lexua profili yt", "s'mund ta hapim profilin tënd tani", true, "ekrani");
  if (sesioni && gabimiIProfilit) {
    return (
      <View style={[styles.flex, styles.qender, { backgroundColor: t.sfondi }]}>
        <Karta style={styles.karta}>
          <T pesha="trashe" madhesia={17}>
            {pamjaProfilit.titulli}
          </T>
          <T zbehur madhesia={14} accessibilityLiveRegion="polite">
            {pamjaProfilit.teksti}
          </T>
          <ButoniKryesor teksti="Provo përsëri" onPress={() => rifreskoProfilin()} />
          <Prekshme onPress={() => dil().catch(() => {})} accessibilityRole="button" accessibilityLabel="Dil nga llogaria" style={styles.lidhja}>
            <T pesha="gjysme" madhesia={15} ngjyra={t.keq}>
              Dil nga llogaria
            </T>
          </Prekshme>
        </Karta>
      </View>
    );
  }

  const meX = ngaMysafiri && !sesioni && router.canGoBack();
  const [titulli, nentitulli] =
    rivendosja !== "jo"
      ? ["Fjalëkalim i ri", "Shkruaj email-in e llogarisë. Të dërgojmë një kod me 6 shifra."]
      : !regjistrim
        ? ["Mirë se u ktheve", "Ruaj punët dhe shih sa je gati."]
        : hapi === 1
          ? ["Krijo llogarinë", "Falas: CV, punë dhe intervistë."]
          : ["Të dhënat e tua", lloji === "punedhenes" ? "Emri i kompanisë del te shpalljet e tua." : "I sheh vetëm ti."];

  return (
    // Tastiera (bordi 54f): edhe në Android (edge-to-edge) faqja ngushtohet dhe fusha e fokusuar del mbi tastierë.
    <MbiTastiere style={{ backgroundColor: t.sfondi }}>
      <LinearGradient colors={[t.theksiButë, t.sfondi]} style={styles.gradienti} pointerEvents="none" />
      <ScrollMeFusha
        contentContainerStyle={[
          styles.faqja,
          { paddingTop: kufijte.top + (meX ? 62 : 36), paddingBottom: kufijte.bottom + 20 },
        ]}
        contentInsetAdjustmentBehavior="never"
      >
        {sesioniSkaduar && (
          <Karta style={styles.karta}>
            <T pesha="trashe" madhesia={17} accessibilityRole="header">
              {HYR_PERSERI.titulli}
            </T>
            <T zbehur madhesia={14} accessibilityLiveRegion="polite">
              {HYR_PERSERI.cfare}
            </T>
            <T madhesia={14}>{HYR_PERSERI.bere}</T>
            <ButoniKryesor
              teksti={HYR_PERSERI.buton}
              onPress={() => {
                prekja.zgjedhje();
                ndryshoMenyren("hyr");
                emailRef.current?.focus();
              }}
            />
          </Karta>
        )}

        <View style={styles.koka}>
          <View style={styles.unaza}>
            <Unaza madhesia={52} progresi={unaza} ngjyrat={{ gjurma: t.vija, harku: t.theksi, shenja: t.teksti }} />
          </View>
          <T pesha="trashe" madhesia={32} style={styles.titulli} accessibilityRole="header">
            {titulli}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.body}>{nentitulli}</T>
        </View>

        {regjistrim && <HapatERegjistrimit hapi={hapi} />}

        {regjistrim && hapi === 1 && (
          <>
            <ZgjedhjaMeKarta titulli="Si do ta përdorësh?" mundesite={LLOJET} vlera={lloji} onZgjidh={setLloji} />
            <T zbehur madhesia={12.5} style={styles.shenimi}>
              Qendër karriere? Llogarinë e hap ekipi ynë, pastaj hyni te «Hyr».
            </T>
            <ButoniKryesor
              teksti="Vazhdo"
              onPress={() => {
                prekja.zgjedhje();
                setHapi(2);
                setProvoi(false);
                setGabimi(null);
              }}
            />
          </>
        )}

        {regjistrim && hapi === 2 && (
          <>
            <Prekshme
              onPress={() => {
                prekja.zgjedhje();
                setHapi(1);
                setGabimi(null);
              }}
              disabled={duke_punuar}
              accessibilityRole="button"
              accessibilityLabel={`Lloji: ${EMRAT_E_LLOJEVE[lloji]}. Ndrysho`}
              style={[styles.zgjedhja, { backgroundColor: t.karta2 }]}
            >
              <Ikona emri={lloji === "kerkues" ? IKONAT.personi : IKONAT.canta} madhesia={16} ngjyra={t.teksti} />
              <T pesha="gjysme" madhesia={14} style={styles.flex}>
                {EMRAT_E_LLOJEVE[lloji]}
              </T>
              <T pesha="gjysme" madhesia={14} ngjyra={t.theksi}>
                Ndrysho
              </T>
            </Prekshme>

            <Etiketa>{lloji === "punedhenes" ? "Emri yt (personi i kontaktit)" : "Emri yt"}</Etiketa>
            <FushaMeIkone
              ikona={IKONAT.personi}
              value={emri}
              onChangeText={setEmri}
              placeholder="p.sh. Arta Krasniqi"
              autoComplete="name"
              textContentType="name"
              maxLength={80}
              editable={!duke_punuar}
              gabim={provoi && mungon.emri}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => emailRef.current?.focus()}
            />
            <Udhezimi shfaq={provoi && mungon.emri}>Shkruaj emrin, të paktën 2 shkronja.</Udhezimi>

            {lloji === "punedhenes" && (
              <>
                <Etiketa>Kompania</Etiketa>
                <FushaMeIkone
                  ikona={IKONAT.canta}
                  value={organizata}
                  onChangeText={setOrganizata}
                  placeholder="p.sh. Dardania Soft"
                  autoComplete="organization"
                  textContentType="organizationName"
                  maxLength={80}
                  editable={!duke_punuar}
                  gabim={provoi && mungon.organizata}
                />
                <Udhezimi shfaq={provoi && mungon.organizata}>Shkruaj emrin e kompanisë.</Udhezimi>
              </>
            )}
          </>
        )}

        {!regjistrim && rivendosja !== "jo" && (
          <>
            <Etiketa>Email</Etiketa>
            <FushaMeIkone
              ikona={IKONAT.email}
              value={email}
              onChangeText={setEmail}
              placeholder="emri@shembull.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              editable={!duke_punuar}
              gabim={provoi && mungon.email}
              returnKeyType="send"
              onSubmitEditing={dergoRivendosjen}
            />
            <Udhezimi shfaq={provoi && mungon.email}>Shkruaj një email të saktë.</Udhezimi>
            {gabimi && (
              <View style={[styles.gabimi, { backgroundColor: t.karta }]} accessibilityLiveRegion="polite">
                <Ikona emri={IKONAT.alarm} madhesia={18} ngjyra={t.keq} />
                <T madhesia={14} ngjyra={t.keq} style={styles.flex}>
                  {gabimi}
                </T>
              </View>
            )}
            <Animated.View style={stiliIButonit}>
              <ButoniKryesor
                teksti="Dërgo kodin"
                onPress={dergoRivendosjen}
                duke_punuar={duke_punuar}
              />
            </Animated.View>
            <Prekshme
              onPress={() => {
                prekja.zgjedhje();
                setRivendosja("jo");
                setGabimi(null);
                setProvoi(false);
              }}
              accessibilityRole="button"
              accessibilityLabel="Kthehu te hyrja"
              style={styles.lidhja}
            >
              <T pesha="trashe" madhesia={14}>
                Kthehu te hyrja
              </T>
            </Prekshme>
          </>
        )}

        {(!regjistrim || hapi === 2) && rivendosja === "jo" && (
          <>
            <Etiketa>Email</Etiketa>
            <FushaMeIkone
              ikona={IKONAT.email}
              ref={emailRef}
              value={email}
              onChangeText={setEmail}
              placeholder="emri@shembull.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType={regjistrim ? "username" : "emailAddress"}
              editable={!duke_punuar}
              gabim={provoi && mungon.email}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => fjalekalimiRef.current?.focus()}
            />
            <Udhezimi shfaq={provoi && mungon.email}>Shkruaj një email të saktë.</Udhezimi>

            <Etiketa>Fjalëkalimi</Etiketa>
            <View style={styles.fushaMeSy}>
              <FushaMeIkone
                ikona={IKONAT.kycja}
                ref={fjalekalimiRef}
                value={fjalekalimi}
                onChangeText={setFjalekalimi}
                placeholder={regjistrim ? "Të paktën 6 shkronja" : "Fjalëkalimi yt"}
                secureTextEntry={!shfaqFjalekalimin}
                style={styles.fushaPerSyrin}
                autoCapitalize="none"
                autoComplete={regjistrim ? "new-password" : "current-password"}
                textContentType={regjistrim ? "newPassword" : "password"}
                editable={!duke_punuar}
                gabim={provoi && mungon.fjalekalimi}
                returnKeyType="go"
                onSubmitEditing={dergo}
              />
              <SyriIFjalekalimit shfaq={shfaqFjalekalimin} onPress={() => setShfaqFjalekalimin((v) => !v)} />
            </View>
            <Udhezimi shfaq={provoi && mungon.fjalekalimi}>
              {regjistrim ? "Fjalëkalimi duhet të ketë të paktën 6 shkronja." : "Shkruaj fjalëkalimin."}
            </Udhezimi>
            {!regjistrim && (
              <Prekshme
                onPress={() => {
                  prekja.zgjedhje();
                  setRivendosja("forma");
                  setGabimi(null);
                  setProvoi(false);
                }}
                accessibilityRole="button"
                accessibilityLabel="Harrove fjalëkalimin?"
                accessibilityHint="Të dërgojmë një kod me email për fjalëkalim të ri"
                style={styles.harrove}
              >
                <T pesha="gjysme" madhesia={14}>
                  Harrove fjalëkalimin?
                </T>
              </Prekshme>
            )}

            {gabimi && (
              <View style={[styles.gabimi, { backgroundColor: t.karta }]} accessibilityLiveRegion="polite">
                <Ikona emri={IKONAT.alarm} madhesia={18} ngjyra={t.keq} />
                <T madhesia={14} ngjyra={t.keq} style={styles.flex}>
                  {gabimi}
                </T>
              </View>
            )}
            {konfirmo && (
              <View style={[styles.gabimi, { backgroundColor: t.karta }]} accessibilityLiveRegion="polite">
                <Ikona emri={IKONAT.email} madhesia={18} ngjyra={t.teksti} />
                <T madhesia={14} style={styles.flex}>
                  {konfirmo}
                </T>
              </View>
            )}

            <Animated.View style={stiliIButonit}>
              <ButoniKryesor
                teksti={regjistrim ? "Krijo llogarinë" : "Hyr"}
                onPress={dergo}
                duke_punuar={duke_punuar && !meGoogle}
                accessibilityHint={valide ? undefined : "Plotëso fushat që mungojnë"}
              />
            </Animated.View>

            {/* Kompania regjistrohet me email: Google s'na jep emrin e saj. */}
            {KA_GOOGLE && (!regjistrim || lloji === "kerkues") && (
              <ButoniGoogle
                onPress={vazhdoMeGoogle}
                duke_punuar={meGoogle}
                joAktiv={duke_punuar}
                shenimi={regjistrim ? undefined : "Llogaria e re me Google është për kërkues pune."}
              />
            )}
          </>
        )}

        {rivendosja === "jo" && (
          <View style={styles.fundi}>
            <T zbehur madhesia={14} style={styles.qendroj}>
              {regjistrim ? "Ke llogari?" : "S'ke llogari?"}
            </T>
            <Prekshme
              onPress={() => ndryshoMenyren(regjistrim ? "hyr" : "regjistrohu")}
              disabled={duke_punuar}
              accessibilityRole="button"
              accessibilityLabel={regjistrim ? "Ke llogari? Hyr" : "S'ke llogari? Krijo llogari"}
              style={[styles.butoniDyte, { borderColor: t.vija, backgroundColor: t.karta }]}
            >
              <T pesha="trashe" madhesia={16}>
                {regjistrim ? "Hyr" : "Krijo llogari"}
              </T>
            </Prekshme>
          </View>
        )}
      </ScrollMeFusha>
      {/* Mysafiri mund të kthehet te app-i pa hyrë (edhe me gjestin "mbrapa" të sistemit). */}
      {meX && (
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel="Mbyll dhe vazhdo pa llogari"
          hitSlop={8}
          shkalla={0.9}
          onPress={() => router.back()}
          style={[styles.mbyll, { top: kufijte.top + 6 }]}
        >
          <Ikona emri={IKONAT.mbyll} madhesia={30} ngjyra={t.zbehur} />
        </Prekshme>
      )}
    </MbiTastiere>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  qender: { justifyContent: "center", padding: 20 },
  karta: { gap: 8 },
  gradienti: { position: "absolute", left: 0, right: 0, top: 0, height: GRADIENTI },
  faqja: { flexGrow: 1, paddingHorizontal: 22, gap: 6 },
  koka: { gap: 6, marginBottom: 14 },
  unaza: { alignSelf: "flex-start", marginLeft: -9, marginBottom: 6 },
  titulli: { letterSpacing: gjurma(32), lineHeight: 38 },
  qendroj: { textAlign: "center" },
  shenimi: { marginTop: 6 },
  gabimi: { flexDirection: "row", gap: 8, alignItems: "center", borderRadius: 14, padding: 12, marginTop: 12 },
  hapat: { gap: 8, marginBottom: 16 },
  hapatShiritat: { flexDirection: "row", gap: 6 },
  hapiShiriti: { flex: 1, height: 4, borderRadius: 2 },
  zgjedhja: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  lidhja: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 12, marginTop: 6 },
  fushaMeSy: { justifyContent: "center" },
  fushaPerSyrin: { paddingRight: 52 },
  syri: { position: "absolute", right: 4, minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  harrove: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  fushaMeIkone: { justifyContent: "center" },
  fushaPerIkonen: { paddingLeft: 44 },
  ikonaEFushes: { position: "absolute", left: 14 },
  // Fundi i faqes: marginTop "auto" e zbret te fundi i ekranit kur ka vend; me tastierë rrëshqet me faqen.
  fundi: { marginTop: "auto", paddingTop: 28, gap: 10 },
  butoniDyte: { minHeight: 54, borderRadius: 999, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  mbyll: { position: "absolute", left: 14, zIndex: 2, minWidth: 44, minHeight: 44, alignItems: "flex-start", justifyContent: "center" },
});
