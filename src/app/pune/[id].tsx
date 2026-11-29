import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { Alert, Platform, Share, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import KerkesatEPunes from "@/components/KerkesatEPunes";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import { RrugaEVogel } from "@/components/RrugaEGatishmerise";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "@/lib/kategorite";
import { Chip, Faqja, IKONAT, Ikona, Karta, T } from "@/components/ui";
import { cvEFundit, gatishmeriaEFundit } from "@/lib/gati";
import { KOHA, LEHTESIMI } from "@/lib/levizja";
import { useKycja } from "@/lib/mysafiri";
import { prekja } from "@/lib/prekja";
import { paInternet, VONON } from "@/lib/mesazhet";
import { hiqePunenNgaKeshi, lexoListenEPunes } from "@/lib/punet-kesh";
import { eshteGabimKohe, eshteGabimRrjeti, KOHA_E_LEXIMIT, meKohe, pamjaEGabimit, useRrjeti } from "@/lib/rrjeti";
import { EMRI_I_PORTALIT, fshiPunen, gjePunen, uNdryshuaPuna, type Puna } from "@/lib/punet";
import { etiketaEAfatit } from "@/components/afati";
import { IKONA_E_RUAJTUR, IKONA_RUAJ } from "@/components/ikonatERuajtjes";
import { hiqeNgaTeRuajturat, listoTeRuajturat, ruajPunen } from "@/lib/ruajtura";
import { useSesioni } from "@/lib/sesioni";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

// Ikonat e veprimeve (vetëm në këtë ekran): SF Symbols në iPhone, Material Symbols në Android.
const IKONA_NDAJE = { ios: "square.and.arrow.up", android: "share" };
const IKONA_SHFLETUESI = { ios: "safari", android: "open_in_browser" };

const IKONA_TEKSTI = { ios: "doc.text", android: "description" };

// Detajet e punës (bordi, ekrani 11).
export default function DetajetEPunes() {
  const t = useTema();
  const njofto = useNjoftim();
  const { profili, mysafir } = useSesioni();
  // RLS-i (ruajtura_shto) lejon ⭐ vetëm për kërkuesin; punëdhënësi s'e sheh butonin.
  const mundRuan = profili?.lloji === "kerkues";
  // Mysafiri i sheh "A jam gati?" dhe ⭐, por të kyçur: prekja hap fletën "Krijo llogari që të …".
  const gati = useKycja();
  const ylli = useKycja();
  const router = useRouter();
  // Lista dërgon vetëm id-në në adresë (/pune/p3); këtu e lexojmë dhe e kërkojmë në Supabase.
  const { id } = useLocalSearchParams<{ id: string }>();
  const [puna, setPuna] = useState<Puna | null | undefined>(undefined); // undefined = duke ngarkuar
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [eRuajtur, setERuajtur] = useState(false);
  const [dukeRuajtur, setDukeRuajtur] = useState(false);

  const [ngaKesh, setNgaKesh] = useState(false); // puna u hap nga lista e ruajtur në telefon (pa internet)
  const [dukeFshire, setDukeFshire] = useState(false);
  // Ku je me këtë punë (pa AI): përqindja e fundit të "A jam gati?" dhe a ke CV. null = s'dihet (pa internet).
  const [gatiPerqindja, setGatiPerqindja] = useState<number | null>(null);
  const [kaCv, setKaCv] = useState<boolean | null>(null);

  const lexo = useCallback(() => {
    Promise.all([
      meKohe(gjePunen(id, mysafir), KOHA_E_LEXIMIT),
      // ⭐ është shtesë: pa internet mbetet siç ishte (e panjohur), puna shfaqet gjithsesi
      mundRuan ? meKohe(listoTeRuajturat(), KOHA_E_LEXIMIT).catch(() => null) : Promise.resolve(new Set<string>()),
    ])
      .then(([p, yjet]) => {
        setGabimi(null);
        setNgaKesh(false);
        setPuna(p);
        if (yjet) setERuajtur(yjet.has(id));
      })
      .catch(async (e: unknown) => {
        // Pa internet ose pa përgjigje në kohë: puna nga lista e ruajtur e kësaj llogarie, nëse e kemi.
        if (eshteGabimRrjeti(e) || eshteGabimKohe(e)) {
          const iRuajtur = (await lexoListenEPunes())?.find((p) => p.id === id);
          if (iRuajtur) {
            setGabimi(null);
            setNgaKesh(true);
            setPuna(iRuajtur);
            return;
          }
        }
        setGabimi(e instanceof Error ? e.message : "Gabim i panjohur");
      });
  }, [id, mundRuan, mysafir]);

  useEffect(() => {
    lexo();
  }, [lexo]);

  // Pas fletës "Teksti i shpalljes": puna rilexohet një herë, që teksti i ri të duket këtu.
  useFocusEffect(
    useCallback(() => {
      if (uNdryshuaPuna(id)) lexo();
    }, [id, lexo]),
  );

  // Gatishmëria e kësaj pune lexohet sa herë që ekrani shfaqet (p.sh. kthehesh nga "A jam gati?"). Është shtesë:
  // nëse dështon, hyrja mbetet "A jam gati për këtë?".
  useFocusEffect(
    useCallback(() => {
      if (!mundRuan) return;
      let gjalle = true;
      Promise.all([gatishmeriaEFundit(id), cvEFundit()])
        .then(([gati, cv]) => {
          if (!gjalle) return;
          setGatiPerqindja(gati ? gati.perqindja : null);
          setKaCv(cv !== null);
        })
        .catch(() => {
          // pa internet: mbetet çka dihej
        });
      return () => {
        gjalle = false;
      };
    }, [id, mundRuan]),
  );

  // Shenja e ruajtjes "kërcen" një herë kur ruhet (hook-et para kthimeve të hershme).
  const qetesiERuajtjes = useReducedMotion();
  const shenja = useSharedValue(1);
  const stiliIShenjes = useAnimatedStyle(() => ({ transform: [{ scale: shenja.get() }] }));

  // Interneti u kthye: nga kopja e ruajtur ose nga gabimi, puna rilexohet nga burimi.
  useRrjeti(() => {
    if (ngaKesh || gabimi) lexo();
  });

  if (gabimi) {
    return (
      <View style={[styles.qendra, { backgroundColor: t.sfondi }]}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
          {pamjaEGabimit(gabimi, "S'u lexua puna", "s'kemi ende këtë punë të ruajtur për ta shfaqur").titulli}
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.body} style={styles.qendroj} accessibilityLiveRegion="polite">
          {pamjaEGabimit(gabimi, "S'u lexua puna", "s'kemi ende këtë punë të ruajtur për ta shfaqur").teksti}
        </T>
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel="Provo përsëri leximin e punës"
          onPress={() => {
            setGabimi(null);
            setPuna(undefined);
            lexo();
          }}
          style={[styles.butoniVogel, { backgroundColor: t.teksti }]}
        >
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.sfondi}>
            Provo përsëri
          </T>
        </Prekshme>
      </View>
    );
  }

  // Gjatë leximit: skeleti ka formën e faqes (chip-i, titulli, kompania, karta), që asgjë të mos kërcejë.
  if (puna === undefined) {
    return (
      <Faqja>
        <Pulsi>
          <View style={styles.skeleti} accessibilityLabel="Po ngarkohet puna">
            <Vije gjeresia={48} lartesia={22} rrezja={7} />
            <Vije gjeresia="88%" lartesia={26} rrezja={8} />
            <Vije gjeresia="55%" lartesia={15} />
            <View style={[styles.kartaSkelet, { backgroundColor: t.karta }]}>
              <Vije gjeresia="40%" lartesia={14} />
              <Vije gjeresia="80%" lartesia={12} />
              <Vije gjeresia="100%" lartesia={10} rrezja={5} />
            </View>
          </View>
        </Pulsi>
      </Faqja>
    );
  }

  // Roja: nëse id-ja nuk ekziston (p.sh. /pune/x99), nuk rrëzohet aplikacioni.
  if (puna === null) {
    return (
      <View style={[styles.qendra, { backgroundColor: t.sfondi }]}>
        <Stack.Screen options={{ title: "Nuk u gjet" }} />
        <T>Puna “{id}” nuk u gjet.</T>
      </View>
    );
  }

  // Fusha me fjalë të thjeshta (UX #15), si te kartat dhe filtri.
  const roli = EMRAT_E_KATEGORIVE[kategoriaEPunes(puna.titulli, puna.private ? null : puna.roli)];
  const afati = etiketaEAfatit(puna);
  const linku = puna.linku;
  const emriIPortalit = puna.portali ? EMRI_I_PORTALIT[puna.portali] : null;
  const orari = puna.kerkesat?.orari ?? null;
  // Shpalljet e portaleve: "Apliko te KosovaJob". Shpalljet e shtuara me link nga përdoruesi: "Hape shpalljen".
  const butoniKryesor = emriIPortalit ? `Apliko te ${emriIPortalit}` : "Hape shpalljen";

  // ⭐ ndryshon menjëherë; nëse serveri refuzon, kthehet si ishte dhe del njoftimi (si te lista).
  async function ndryshoRuajtjen() {
    if (dukeRuajtur) return;
    const ruaje = !eRuajtur;
    setDukeRuajtur(true);
    setERuajtur(ruaje);
    // Shenja "kërcen" një herë kur ruhet (si te karta); me Reduce Motion vetëm ndryshimi i ikonës.
    if (ruaje && !qetesiERuajtjes) {
      shenja.set(withSequence(withTiming(1.25, { duration: 110, easing: LEHTESIMI.hyrje }), withTiming(1, { duration: KOHA.mesme, easing: LEHTESIMI.levizje })));
    }
    try {
      if (ruaje) {
        await ruajPunen(id);
        prekja.sukses();
      } else {
        await hiqeNgaTeRuajturat(id);
        prekja.zgjedhje();
        // Zhbërje në vend të konfirmimit (UX "Also"): 5 s për ta kthyer.
        njofto("U hoq nga të ruajturat", "info", {
          teksti: "Zhbëje",
          onPress: () => {
            setERuajtur(true);
            ruajPunen(id).catch((e: unknown) => {
              setERuajtur(false);
              njofto(e instanceof Error ? e.message : "S'u ruajt.", "gabim");
            });
          },
        });
      }
    } catch (e) {
      setERuajtur(!ruaje);
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ruajt.", "gabim");
    } finally {
      setDukeRuajtur(false);
    }
  }

  async function ndaje(p: Puna) {
    const rreshti = `${p.titulli} · ${p.kompania}, ${p.qyteti}`;
    try {
      const rezultati = await Share.share(
        p.linku
          ? { title: p.titulli, message: `${rreshti}\n${p.linku}`, url: p.linku }
          : { title: p.titulli, message: rreshti },
      );
      // Android e kthen "sharedAction" edhe kur fleta mbyllet pa ndarë (react-native Share.js): sukses vetëm në iOS.
      if (rezultati.action === Share.sharedAction && Platform.OS === "ios") prekja.sukses();
    } catch {
      prekja.gabim();
      njofto("S'u nda puna. Provo përsëri.", "gabim");
    }
  }

  // Fshirja e një pune private (vetëm pronari e sheh, RLS punet_fshi): konfirmim i sistemit, pastaj mbrapa te Punët.
  function pyetPerFshirje() {
    if (dukeFshire) return;
    prekja.lehte();
    Alert.alert(
      "Ta fshijmë këtë punë?",
      "Fshihet edhe rezultati i “A jam gati?” për të. Intervistat për këtë punë mbeten te Rezultatet, por pa lidhjen me punën. Kjo s'kthehet mbrapsht.",
      [
        { text: "Anulo", style: "cancel" },
        { text: "Fshije", style: "destructive", onPress: fshije },
      ],
    );
  }

  async function fshije() {
    setDukeFshire(true);
    try {
      await meKohe(fshiPunen(id), KOHA_E_LEXIMIT, VONON.pergjithshme);
      await hiqePunenNgaKeshi(id);
      prekja.sukses();
      njofto("Puna u fshi", "sukses");
      if (router.canGoBack()) router.back();
      else router.replace("/pune");
    } catch (e) {
      prekja.gabim();
      njofto(pamjaEGabimit(e, "S'u fshi", "puna mbetet këtu", false).teksti, "gabim");
      setDukeFshire(false);
    }
  }

  async function hapeNeShfletues(url: string) {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      prekja.gabim();
      njofto("S'u hap shpallja. Provo përsëri.", "gabim");
    }
  }

  return (
    <Faqja>
      {/* Pa titull në kokë: titulli i madh poshtë e thotë (s'përsëritet kompania, UX #12). */}
      <Stack.Screen options={{ title: "" }} />
      <ShiritiPaInternet teksti={paInternet("po ta shfaqim punën që e pe herën e fundit").cfare} />
      {ngaKesh && (
        <View style={[styles.kopja, { backgroundColor: t.karta2, borderColor: t.vija }]}>
          <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} style={styles.kopjaTeksti}>
            Po shfaqim kopjen e ruajtur
          </T>
          <Prekshme accessibilityRole="button" onPress={lexo} hitSlop={8} style={styles.kopjaButoni}>
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={t.theksiTekst}>
              Provo përsëri
            </T>
          </Prekshme>
        </View>
      )}

      <View style={styles.rresht}>
        <Chip teksti={roli} />
        {orari && <Chip teksti={orari} />}
        {afati && (
          <View
            accessible
            accessibilityLabel={afati.pershkrimi}
            style={[
              styles.etiketa,
              styles.etiketaMeIkone,
              { backgroundColor: afati.kaloi ? t.keqButë : afati.afer ? t.kujdesButë : t.karta2 },
            ]}
          >
            {(afati.kaloi || afati.afer) && (
              <Ikona emri={afati.kaloi ? IKONAT.mbyll : IKONAT.alarm} madhesia={12} ngjyra={afati.kaloi ? t.keq : t.kujdes} />
            )}
            <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={afati.kaloi ? t.keq : afati.afer ? t.kujdes : t.teksti}>
              {afati.teksti}
            </T>
          </View>
        )}
        {/* Punë e shtuar me "Sill linkun tënd": RLS-i ia tregon vetëm pronarit. */}
        {puna.private ? (
          <Chip teksti="Vetëm ti e sheh" />
        ) : (
          puna.burimi === "perdoruesi" && <Chip teksti="Shtuar nga një përdorues" />
        )}
        {emriIPortalit && <Chip teksti={emriIPortalit} />}
      </View>
      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.title} style={styles.titulli} accessibilityRole="header">
        {puna.titulli}
      </T>
      <T zbehur madhesia={SHKALLA_TEKSTIT.body}>
        {puna.kompania} · {puna.qyteti}
      </T>

      {/* Veprimet (AGENTS.md, Native feel #7): çdo veprim i menysë me shtypje të gjatë është edhe buton këtu. */}
      <View style={styles.veprimet}>
        {/* "A jam gati?" (WP3): AI-ja e krahason CV-në e fundit me këtë shpallje. Rruga është vetëm për kërkuesin. */}
        {mysafir && (
          <Animated.View style={gati.stili}>
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel="A jam gati për këtë?"
              accessibilityHint="Kërkon llogari: AI-ja e krahason CV-në tënde me këtë shpallje"
              // Pas hyrjes hapet vetë "A jam gati?" për këtë punë.
              onPress={() => gati.kyc("gati", `/gati/${puna.id}`)}
              style={[styles.butoni, { backgroundColor: t.teksti }]}
            >
              <Ikona emri={IKONAT.kycja} madhesia={15} ngjyra={t.sfondi} />
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.sfondi}>
                A jam gati për këtë?
              </T>
            </Prekshme>
          </Animated.View>
        )}
        {mundRuan && (
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel={
              gatiPerqindja !== null ? `Shiko gatishmërinë: ${gatiPerqindja} për qind` : "A jam gati për këtë?"
            }
            accessibilityHint={
              gatiPerqindja !== null
                ? "Hapet rezultati i fundit, pa e kontrolluar përsëri"
                : "AI-ja e krahason CV-në tënde me këtë shpallje"
            }
            onPress={() => router.push({ pathname: "/gati/[id]", params: { id: puna.id } })}
            style={[styles.butoni, { backgroundColor: t.teksti }]}
          >
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.sfondi}>
              {gatiPerqindja !== null ? `Shiko gatishmërinë · ${gatiPerqindja}%` : "A jam gati për këtë?"}
            </T>
          </Prekshme>
        )}

        {/* Shpallja origjinale: dytësore (bordi 11), sepse hapi i parë është "A jam gati?". E mbyllur: s'thërret të aplikosh. */}
        {linku && (
          <Prekshme
            accessibilityRole="link"
            accessibilityLabel={afati?.kaloi ? "Shiko shpalljen e mbyllur" : butoniKryesor}
            accessibilityHint="Hapet shpallja origjinale në shfletuesin brenda app-it"
            onPress={() => hapeNeShfletues(linku)}
            style={[styles.butoni, styles.butoniDytesor, { borderColor: t.vija, backgroundColor: t.karta }]}
          >
            <Ikona emri={IKONA_SHFLETUESI} madhesia={18} ngjyra={t.teksti} />
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
              {afati?.kaloi ? "Shiko shpalljen e mbyllur" : butoniKryesor}
            </T>
          </Prekshme>
        )}
        {afati?.kaloi && (
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.shenimiIMbylljes}>
            {afati.pershkrimi}. S&apos;pranon më aplikime, por mund ta përdorësh për të praktikuar intervistën.
          </T>
        )}

        <View style={styles.dyshja}>
          {/* Mysafiri: pas hyrjes puna ruhet vetë dhe ai kthehet këtu. */}
          {mysafir && (
            <Animated.View style={[styles.flex, ylli.stili]}>
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel="Ruaje punën"
                accessibilityHint="Kërkon llogari"
                onPress={() => ylli.kyc("ruaj", null, { lloji: "ruaj", punaId: puna.id })}
                // Brenda Animated.View-së (që merr gjerësinë në rresht) butoni s'rritet më vetë: flex 0.
                style={[styles.veprimi, styles.paRritje, { backgroundColor: t.karta, shadowColor: t.hija }]}
              >
                <Ikona emri={IKONA_RUAJ} madhesia={16} ngjyra={t.teksti} />
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                  Ruaje
                </T>
              </Prekshme>
            </Animated.View>
          )}
          {/* Nga kopja e ruajtur s'dihet a e ke ruajtur me ⭐: butoni fshihet derisa puna të lexohet nga burimi. */}
          {mundRuan && !ngaKesh && (
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel={eRuajtur ? "E ruajtur. Hiqe nga të ruajturat" : "Ruaje punën"}
              accessibilityState={{ selected: eRuajtur, busy: dukeRuajtur }}
              onPress={ndryshoRuajtjen}
              style={[styles.veprimi, { backgroundColor: eRuajtur ? t.theksiButë : t.karta, shadowColor: t.hija }]}
            >
              <Animated.View style={stiliIShenjes}>
                <Ikona emri={eRuajtur ? IKONA_E_RUAJTUR : IKONA_RUAJ} madhesia={18} ngjyra={eRuajtur ? t.theksi : t.teksti} />
              </Animated.View>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={eRuajtur ? t.theksiTekst : t.teksti}>
                {eRuajtur ? "E ruajtur" : "Ruaje"}
              </T>
            </Prekshme>
          )}
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel="Ndaje punën"
            onPress={() => ndaje(puna)}
            style={[styles.veprimi, { backgroundColor: t.karta, shadowColor: t.hija }]}
          >
            <Ikona emri={IKONA_NDAJE} madhesia={16} />
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
              Ndaje
            </T>
          </Prekshme>
        </View>

        {/* Punë private (e shtove me link): teksti i shpalljes për "A jam gati?", dhe fshirja. Pa internet fshihen. */}
        {puna.private && !ngaKesh && (
          <>
            <View style={styles.dyshja}>
              <Prekshme
                accessibilityRole="button"
                accessibilityHint="Ngjit tekstin e shpalljes që “A jam gati?” ta dijë çka kërkon puna"
                onPress={() => router.push({ pathname: "/pune/teksti", params: { id: puna.id } })}
                style={[styles.veprimi, { backgroundColor: t.karta, shadowColor: t.hija }]}
              >
                <Ikona emri={IKONA_TEKSTI} madhesia={16} />
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                  {puna.pershkrimi.trim() ? "Ndrysho tekstin" : "Shto tekstin"}
                </T>
              </Prekshme>
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel="Fshije punën"
                accessibilityState={{ busy: dukeFshire }}
                onPress={pyetPerFshirje}
                disabled={dukeFshire}
                style={[styles.veprimi, { backgroundColor: t.karta, shadowColor: t.hija }]}
              >
                <Ikona emri={IKONAT.kosha} madhesia={16} ngjyra={t.keq} />
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.keq}>
                  Fshije
                </T>
              </Prekshme>
            </View>
            {!puna.pershkrimi.trim() && (
              <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                Pa tekstin e shpalljes, “A jam gati?” s&apos;di çka kërkon kjo punë. Shtoje me “Shto tekstin”.
              </T>
            )}
          </>
        )}
      </View>

      <KerkesatEPunes puna={puna} emriIPortalit={emriIPortalit} />

      {/* Ku je në rrugë: vetëm për kërkuesin (punëdhënësi s'ka CV). */}
      {mundRuan && (
        <Karta style={styles.rrugaKarta}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            Tani: {gatiPerqindja !== null ? "Intervista" : kaCv ? "Përputhja" : "CV"}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            {gatiPerqindja !== null
              ? `Je ${gatiPerqindja}% gati. Praktiko intervistën për ta rritur numrin.`
              : kaCv
                ? 'Prek "A jam gati për këtë?" për të parë sa je gati për këtë punë'
                : "Ngarko CV-në për të parë sa je gati për këtë punë"}
          </T>
          <RrugaEVogel tani={gatiPerqindja !== null ? 2 : kaCv ? 1 : 0} />
        </Karta>
      )}
    </Faqja>
  );
}

const styles = StyleSheet.create({
  etiketaMeIkone: { flexDirection: "row", alignItems: "center", gap: 4 },
  flex: { flex: 1 },
  paRritje: { flex: 0 },
  kopja: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
  },
  kopjaTeksti: { flex: 1 },
  kopjaButoni: { minHeight: 44, justifyContent: "center" },
  qendra: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 8 },
  qendroj: { textAlign: "center" },
  skeleti: { gap: 12 },
  kartaSkelet: { borderRadius: 22, padding: 16, gap: 10, marginTop: 4 },
  rresht: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  etiketa: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3, alignSelf: "flex-start" },
  titulli: { letterSpacing: -0.5, lineHeight: 31 },
  veprimet: { gap: 10, marginTop: 8 },
  dyshja: { flexDirection: "row", gap: 10 },
  veprimi: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  butoni: {
    flexDirection: "row",
    gap: 8,
    borderRadius: 999,
    paddingVertical: 16,
    paddingHorizontal: 20,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  butoniDytesor: { borderWidth: 1.5 },
  shenimiIMbylljes: { textAlign: "center", marginTop: -2 },
  rrugaKarta: { marginTop: 18 },
  butoniVogel: { marginTop: 8, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 26, minHeight: 44, justifyContent: "center" },
});
