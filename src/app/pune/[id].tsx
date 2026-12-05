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
import TiPerKetePune, { TiPerKetePuneSkeleti } from "@/components/TiPerKetePune";
import { HAPAT, hapatDeriTeGati } from "@/components/RrugaEGatishmerise";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "@/lib/kategorite";
import { Butoni, Chip, Faqja, IKONAT, Ikona, Lista, PillGjendjeje, Rreshti, T } from "@/components/ui";
import { cvEFundit } from "@/lib/gati";
import { veprimiKryesorIPunes } from "@/lib/gati-momentet";
import { lexoKartenEPunes, type KartaEPunes } from "@/lib/karta-e-punes";
import { rrugaMesoMe } from "@/lib/meso";
import { KOHA, LEHTESIMI } from "@/lib/levizja";
import { useKycja } from "@/lib/mysafiri";
import { prekja } from "@/lib/prekja";
import { paInternet, VONON } from "@/lib/mesazhet";
import { hiqePunenNgaKeshi, lexoListenEPunes } from "@/lib/punet-kesh";
import { eshteGabimKohe, eshteGabimRrjeti, KOHA_E_LEXIMIT, meKohe, pamjaEGabimit, useRrjeti } from "@/lib/rrjeti";
import { EMRI_I_PORTALIT, fshiPunen, gjePunen, uNdryshuaPuna, type Puna } from "@/lib/punet";
import { etiketaEAfatit } from "@/components/afati";
import { IKONA_E_RUAJTUR, IKONA_RUAJ } from "@/components/ikonatERuajtjes";
import { listoTeRuajturat, ndryshoYllin, useYjet } from "@/lib/ruajtura";
import { useSesioni } from "@/lib/sesioni";
import { SHKALLA_TEKSTIT, gjurma, useTema } from "@/lib/tema";

// Ikonat e veprimeve (vetëm në këtë ekran): SF Symbols në iPhone, Material Symbols në Android.
const IKONA_NDAJE = { ios: "square.and.arrow.up", android: "share" };

const IKONA_TEKSTI = { ios: "doc.text", android: "description" };

// Detajet e punës (bordi, ekrani 11).
export default function DetajetEPunes() {
  const t = useTema();
  const njofto = useNjoftim();
  const { profili, mysafir, sesioni } = useSesioni();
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
  const uid = mundRuan ? sesioni?.user.id ?? null : null;
  const { ids: yjet, nePritje } = useYjet(uid);
  const eRuajtur = yjet.has(id);
  const dukeRuajtur = nePritje.has(id);

  const [ngaKesh, setNgaKesh] = useState(false); // puna u hap nga lista e ruajtur në telefon (pa internet)
  const [dukeFshire, setDukeFshire] = useState(false);
  // Ku je me këtë punë (pa AI): rezultati i fundit i "A jam gati?" me ndryshimin dhe hapin, dhe a ke CV.
  // karta: undefined = duke u lexuar (skeleti mban vendin), null = pa kontroll për këtë punë (ose s'u lexua).
  const [karta, setKarta] = useState<KartaEPunes | null | undefined>(undefined);
  const [kaCv, setKaCv] = useState<boolean | null>(null);

  const lexo = useCallback(() => {
    Promise.all([
      meKohe(gjePunen(id, mysafir), KOHA_E_LEXIMIT),
      // ⭐ është shtesë: pa internet mbetet siç ishte (e panjohur), puna shfaqet gjithsesi
      uid ? meKohe(listoTeRuajturat(uid), KOHA_E_LEXIMIT).catch(() => null) : null,
    ])
      .then(([p]) => {
        setGabimi(null);
        setNgaKesh(false);
        setPuna(p);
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
  }, [id, uid, mysafir]);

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
      // Rezultati kthehet në fokus pa e fshehur atë që e kemi (s'rikthehet te skeleti); një lexim që dështon e lë "pa kartë".
      meKohe(lexoKartenEPunes(id), KOHA_E_LEXIMIT).then(
        (k) => {
          if (gjalle) setKarta(k);
        },
        () => {
          if (gjalle) setKarta((m) => m ?? null);
        },
      );
      cvEFundit().then(
        (cv) => {
          if (gjalle) setKaCv(cv !== null);
        },
        () => {
          // s'dihet: kaCv mbetet siç ishte
        },
      );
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
  async function ndryshoRuajtjen(ruaje: boolean) {
    if (!uid) return;
    // Shenja "kërcen" një herë kur ruhet (si te karta); me Reduce Motion vetëm ndryshimi i ikonës.
    if (ruaje && !qetesiERuajtjes) {
      shenja.set(withSequence(withTiming(1.25, { duration: 110, easing: LEHTESIMI.hyrje }), withTiming(1, { duration: KOHA.mesme, easing: LEHTESIMI.levizje })));
    }
    try {
      if (!(await ndryshoYllin(uid, id, ruaje))) return;
      if (ruaje) {
        prekja.sukses();
      } else {
        prekja.zgjedhje();
        njofto("U hoq nga të ruajturat", "info", {
          teksti: "Zhbëje",
          onPress: () => void ndryshoRuajtjen(true),
        });
      }
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ruajt.", "gabim");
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

  // Pa kartë (s'ka kontroll për këtë punë): pill-i "Tani: …" si më parë. Me kartë, rruga e madhe e zëvendëson.
  const hapiPaKarte = kaCv ? 1 : 0;
  const dukeLexuar = mundRuan && karta === undefined;
  // Butoni i zi = hapi tjetër i rrugës (i njëjti rregull si te Kreu). Pa internet s'dihet: "A jam gati për këtë?" si më parë.
  const hapiIPunes: 0 | 1 | 2 | 3 | 4 = karta ? karta.hapi : kaCv === false ? 0 : 1;
  const mundApliko = !!linku && !afati?.kaloi;
  let veprimi = veprimiKryesorIPunes({ hapi: hapiIPunes, aftesiaEPare: karta?.rezultati.mungon[0]?.aftesia ?? null });
  // "Apliko" kërkon shpallje të hapur me lidhje; përndryshe praktikohet intervista (shpallja e mbyllur është për praktikë).
  if (veprimi.lloji === "apliko" && !mundApliko) veprimi = veprimiKryesorIPunes({ hapi: 2, aftesiaEPare: null });
  const punaId = puna.id; // funksioni poshtë s'e trashëgon ngushtimin e `puna`
  function kryejVeprimin() {
    prekja.zgjedhje();
    switch (veprimi.lloji) {
      case "cv":
        router.push("/cv");
        break;
      case "gati":
        router.push({ pathname: "/gati/[id]", params: { id: punaId } });
        break;
      case "intervista":
        router.push({ pathname: "/intervista", params: { puna: punaId } });
        break;
      case "meso":
        router.push(rrugaMesoMe({ aftesi: veprimi.aftesia, puna: punaId }));
        break;
      case "apliko":
        if (linku) void hapeNeShfletues(linku);
        break;
    }
  }
  const ngjyraEAfatit = afati?.kaloi ? t.keq : afati?.afer ? t.kujdes : t.teksti;

  // Bordi 11: Ndaje dhe Ruaje si ikona në kokë (kapsula e xhamit); butoni kryesor dhe aplikimi të ngulur poshtë.
  const kokaDjathtas = () => (
    <View style={styles.koka}>
      <Prekshme accessibilityRole="button" accessibilityLabel="Ndaje punën" hitSlop={6} onPress={() => ndaje(puna)} style={styles.butoniKokes}>
        <Ikona emri={IKONA_NDAJE} madhesia={21} ngjyra={t.teksti} />
      </Prekshme>
      {mysafir ? (
        <Animated.View style={ylli.stili}>
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel="Ruaje punën"
            accessibilityHint="Kërkon llogari"
            hitSlop={6}
            onPress={() => ylli.kyc("ruaj", null, { lloji: "ruaj", punaId: puna.id })}
            style={styles.butoniKokes}
          >
            <Ikona emri={IKONA_RUAJ} madhesia={21} ngjyra={t.teksti} />
          </Prekshme>
        </Animated.View>
      ) : (
        // Nga kopja e ruajtur s'dihet a e ke ruajtur: butoni fshihet derisa puna të lexohet nga burimi.
        mundRuan &&
        !ngaKesh && (
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel={eRuajtur ? "E ruajtur. Hiqe nga të ruajturat" : "Ruaje punën"}
            accessibilityState={{ selected: eRuajtur, busy: dukeRuajtur }}
            hitSlop={6}
            onPress={() => void ndryshoRuajtjen(!eRuajtur)}
            style={styles.butoniKokes}
          >
            <Animated.View style={stiliIShenjes}>
              <Ikona emri={eRuajtur ? IKONA_E_RUAJTUR : IKONA_RUAJ} madhesia={21} ngjyra={eRuajtur ? t.theksi : t.teksti} />
            </Animated.View>
          </Prekshme>
        )
      )}
    </View>
  );

  const fundi = (
    <>
      {mysafir && (
        <Animated.View style={gati.stili}>
          <Butoni
            teksti="A jam gati për këtë?"
            ikona={IKONAT.kycja}
            hint="Kërkon llogari: AI-ja e krahason CV-në tënde me këtë shpallje"
            // Pas hyrjes hapet vetë "A jam gati?" për këtë punë.
            onPress={() => gati.kyc("gati", `/gati/${puna.id}`)}
          />
        </Animated.View>
      )}
      {mundRuan &&
        (dukeLexuar ? (
          // Etiketa vjen me rezultatin: një buton që ndërron fjalë s'duhet të "rrëshqasë" nën gishtin.
          <Butoni teksti="Po lexohet gatishmëria jote" duke_punuar />
        ) : (
          <Butoni
            teksti={veprimi.lloji === "apliko" ? butoniKryesor : veprimi.teksti}
            ikona={veprimi.lloji === "intervista" ? IKONAT.mikrofoni : undefined}
            hint={
              veprimi.lloji === "gati"
                ? "AI-ja e krahason CV-në tënde me këtë shpallje"
                : veprimi.lloji === "apliko"
                  ? "Hapet shpallja origjinale në shfletuesin brenda app-it"
                  : veprimi.lloji === "meso"
                    ? "Hapen burimet falas për këtë mungesë"
                    : undefined
            }
            onPress={kryejVeprimin}
          />
        ))}
      {/* Shpallja origjinale: dytësore (bordi 11). E mbyllur: s'thërret të aplikosh. Kur "Apliko" është vetë butoni i zi, s'përsëritet. */}
      {linku && !afati?.kaloi && !(mundRuan && veprimi.lloji === "apliko") && (
        <Butoni lloji="ghost" teksti={butoniKryesor} hint="Hapet shpallja origjinale në shfletuesin brenda app-it" onPress={() => hapeNeShfletues(linku)} />
      )}
    </>
  );

  return (
    <Faqja fundi={fundi}>
      {/* Pa titull në kokë: titulli i madh poshtë e thotë (s'përsëritet kompania, UX #12). */}
      <Stack.Screen options={{ title: "", headerRight: kokaDjathtas }} />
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

      {/* Bordi 11: tag-u, titulli 28/700, pill-i "Tani: …", lista me ikona, përshkrimi dhe aftësitë. */}
      <View style={styles.krye}>
        <View style={styles.rresht}>
          <Chip teksti={roli} />
          {/* Punë e shtuar me "Sill linkun tënd": RLS-i ia tregon vetëm pronarit. */}
          {puna.private ? (
            <Chip teksti="Vetëm ti e sheh" />
          ) : (
            puna.burimi === "perdoruesi" && <Chip teksti="Shtuar nga një përdorues" />
          )}
        </View>
        <T
          pesha="trashe"
          madhesia={SHKALLA_TEKSTIT.title}
          style={{ letterSpacing: gjurma(SHKALLA_TEKSTIT.title), lineHeight: 33 }}
          accessibilityRole="header"
        >
          {puna.titulli}
        </T>
        {/* Kërkuesi: kompania poshtë titullit (si bordi 11), që faqja të ketë të njëjtën formë me kartë a pa kartë. */}
        {mundRuan && (
          <T zbehur madhesia={SHKALLA_TEKSTIT.body}>
            {puna.kompania} · {puna.qyteti}
          </T>
        )}
      </View>

      {/* Ku je me këtë punë: vetëm për kërkuesin (punëdhënësi s'ka CV). Me rezultat: karta "Ti për këtë punë"; pa të: pill-i. */}
      {dukeLexuar && <TiPerKetePuneSkeleti />}
      {mundRuan && karta && (
        <TiPerKetePune karta={karta} onHap={() => router.push({ pathname: "/gati/[id]", params: { id: puna.id } })} />
      )}
      {mundRuan && karta === null && !afati?.kaloi && (
        <PillGjendjeje teksti={`Tani: ${HAPAT[hapiPaKarte]}`} djathtas={hapatDeriTeGati(hapiPaKarte)} />
      )}

      <Lista>
        {mundRuan ? (
          // Kompania është poshtë titullit: këtu mbetet vetëm orari (kur e ka shpallja).
          orari ? <Rreshti ikona={IKONAT.canta} titulli={orari} /> : null
        ) : (
          <Rreshti
            ikona={IKONAT.canta}
            titulli={`${puna.kompania}, ${puna.qyteti}`}
            nentitulli={orari ?? (emriIPortalit ? `Nga ${emriIPortalit}` : undefined)}
          />
        )}
        {afati && (
          <Rreshti
            ndares={!!orari || !mundRuan}
            ikona={afati.kaloi ? IKONAT.mbyll : IKONA_AFATI}
            titulli={
              <T madhesia={SHKALLA_TEKSTIT.body} ngjyra={ngjyraEAfatit} accessibilityLabel={afati.pershkrimi}>
                Afati: {afati.teksti}
              </T>
            }
          />
        )}
        {/* "Përgatit dokumentet" (bordi 11 → 52): çka kërkon shpallja kundrejt Dosjes sime. Vetëm kërkuesi. */}
        {mundRuan && (
          <Rreshti
            ndares={!!afati || !!orari}
            ikona={IKONAT.dokumenti}
            titulli="Përgatit dokumentet"
            etiketa="Përgatit dokumentet për këtë punë"
            onPress={() => router.push({ pathname: "/dosja/pakoja", params: { puna: puna.id } })}
          />
        )}
        {/* Shpallja e hapur hapet nga butoni "Apliko" poshtë; ky rresht mbetet vetëm kur është mbyllur (për ta parë). */}
        {linku && afati?.kaloi && (
          <Rreshti
            ndares
            ikona={IKONAT.linku}
            titulli={afati?.kaloi ? "Shiko shpalljen e mbyllur" : emriIPortalit ? `Hape në ${emriIPortalit}` : "Hape shpalljen"}
            etiketa={afati?.kaloi ? "Shiko shpalljen e mbyllur" : butoniKryesor}
            onPress={() => hapeNeShfletues(linku)}
          />
        )}
      </Lista>
      {afati?.kaloi && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
          {afati.pershkrimi}. S&apos;pranon më aplikime, por mund ta përdorësh për të praktikuar intervistën.
        </T>
      )}

      {/* Punë private (e shtove me link): teksti i shpalljes për "A jam gati?", dhe fshirja. Pa internet fshihen. */}
      {puna.private && !ngaKesh && (
        <>
          <View style={styles.dyshja}>
            <Butoni
              lloji="soft"
              teksti={puna.pershkrimi.trim() ? "Ndrysho tekstin" : "Shto tekstin"}
              ikona={IKONA_TEKSTI}
              hint="Ngjit tekstin e shpalljes që “A jam gati?” ta dijë çka kërkon puna"
              onPress={() => router.push({ pathname: "/pune/teksti", params: { id: puna.id } })}
              style={styles.flex}
            />
            <Butoni lloji="soft" teksti="Fshije" ikona={IKONAT.kosha} duke_punuar={dukeFshire} onPress={pyetPerFshirje} style={styles.flex} />
          </View>
          {!puna.pershkrimi.trim() && (
            <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
              Pa tekstin e shpalljes, “A jam gati?” s&apos;di çka kërkon kjo punë. Shtoje me “Shto tekstin”.
            </T>
          )}
        </>
      )}

      {!puna.kerkesat && !puna.pershkrimi && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.body}>
          Kjo shpallje s&apos;ka përshkrim. Hape origjinalin për detaje.
        </T>
      )}
      <KerkesatEPunes puna={puna} emriIPortalit={emriIPortalit} />
    </Faqja>
  );
}

const IKONA_AFATI = { ios: "clock", android: "schedule" } as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  kopja: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  kopjaTeksti: { flex: 1 },
  kopjaButoni: { minHeight: 44, justifyContent: "center" },
  qendra: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 8 },
  qendroj: { textAlign: "center" },
  skeleti: { gap: 12 },
  kartaSkelet: { borderRadius: 22, padding: 16, gap: 10, marginTop: 4 },
  krye: { gap: 10 },
  rresht: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  dyshja: { flexDirection: "row", gap: 10 },
  koka: { flexDirection: "row", alignItems: "center" },
  butoniKokes: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  butoniVogel: { marginTop: 8, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 26, minHeight: 44, justifyContent: "center" },
});
