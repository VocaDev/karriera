import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/plus-jakarta-sans";
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider, useSegments, type Href } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Ngarkimi from "@/components/Ngarkimi";
import { NjoftimetProvider } from "@/components/Njoftimet";
import { opsionetETabit } from "@/components/TabEkrani";
import MireSeErdhe from "@/components/MireSeErdhe";
import { rrugaNgaSegmentet, shenoEkranin, vendosPerdoruesin } from "@/lib/analitika";
import { fikTeGjitha, useHapjaNgaNjoftimi } from "@/lib/kujtesat";
import { useKthimi } from "@/lib/mysafiri";
import { mbyllPrezantimin, usePrezantimi } from "@/lib/prezantimi";
import { duhetHapurNjohja } from "@/lib/profili-detajet";
import { regjistroNeHeshtje } from "@/lib/push";
import { SesioniProvider, useSesioni } from "@/lib/sesioni";
import { SHKRONJAT, useTema, type Tema } from "@/lib/tema";
import { GjuhaProvider } from "@/i18n";
import { zbatoPamjenERuajtur } from "@/lib/pamja";
import { CV_PAS_DEMO_DAY_HAPUR, PUSH_NGA_SERVERI } from "@/lib/vecorite";

// Splash-i i telefonit mbetet derisa të ngarkohen fontet dhe ekrani i hapjes (Ngarkimi) të vizatohet
// mbi app: atëherë fshihet, dhe kalimi nga splash-i te app-i bëhet pa kërcim.
SplashScreen.preventAutoHideAsync();

// Pamja e zgjedhur te Cilësimet (Sistemi / E çelët / E errët) zbatohet sa më herët, para se të vizatohet ekrani i parë.
void zbatoPamjenERuajtur();

export default function RootLayout() {
  const t = useTema();
  const [fontet_gati, gabimi_fonteve] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  // Nëse fontet dështojnë, app-i vazhdon me fontin e sistemit.
  if (!fontet_gati && !gabimi_fonteve) return null;

  // Ngjyrat e navigimit = ngjyrat e temës: kalimet mes ekraneve (sidomos në dark mode) pa blic të bardhë.
  const baza = t.errët ? DarkTheme : DefaultTheme;
  const temaENavigimit = {
    ...baza,
    colors: {
      ...baza.colors,
      primary: t.theksi,
      background: t.sfondi,
      card: t.karta,
      text: t.teksti,
      border: t.vija,
      notification: t.keq,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* Ora dhe bateria ndjekin temën e app-it: në Android dilnin të bardha mbi sfondin e çelët. */}
      <StatusBar style={t.errët ? "light" : "dark"} />
      <ThemeProvider value={temaENavigimit}>
      <NjoftimetProvider>
        <SesioniProvider>
          <GjuhaProvider>
            <Navigimi t={t} />
          </GjuhaProvider>
        </SesioniProvider>
      </NjoftimetProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

// Rojet (J6 + mysafiri): kush s'ka hyrë është mysafir dhe sheh tab-at e kërkuesit me Punët, detajet e punës dhe praktikën
// pa internet; çdo gjë personale ose me AI kërkon llogari (src/lib/mysafiri.ts). Pas hyrjes secili lloj llogarie sheh
// vetëm grupin e vet të ekraneve. Roja fsheh ekranet; të dhënat i mbron RLS-i në server.
function Navigimi({ t }: { t: Tema }) {
  const { sesioni, mysafir, profili, profiliPaRol, duke_ngarkuar } = useSesioni();
  const kthimi = useKthimi();
  const [hapja_mbaroi, setHapjaMbaroi] = useState(false);
  const prezantimi = usePrezantimi();
  const lloji = profili?.lloji;
  const organizate = lloji === "punedhenes" || lloji === "qender";
  const kerkues = lloji === "kerkues";
  // Mysafiri sapo hyri (ose po regjistrohet) nga hyrja që e hapi vetë: ekranet nga erdhi mbeten në stack derisa
  // hyrja ta kthejë atje (hyrja.tsx). Kur del se është organizatë, ato hiqen dhe hyrja e çon te Punët e mia.
  const nePritjeTeKthimit = !!sesioni && kthimi !== null && !organizate && (profiliPaRol?.lloji ?? lloji ?? "kerkues") === "kerkues";
  // Kërkuesi dhe mysafiri: tab-at, praktika pa internet.
  const tabat = mysafir || kerkues || nePritjeTeKthimit;
  // Ku shkon secili kur një ekran i mbyllet: mysafiri → Punët; kush ka sesion pa profil → hyrja;
  // kërkuesi → tab-at; organizata → Punët e mia.
  const kreu = mysafir ? "/pune" : !profili ? "/hyrja" : organizate ? "/organizata" : "/";

  // Prekja e një njoftimi (kujtesat, J10) hap Punët ose nisjen e intervistës, pasi ekrani i hapjes mbaron.
  useHapjaNgaNjoftimi(!duke_ngarkuar && hapja_mbaroi);
  // Kujtesat i takojnë llogarisë: pa llogari (dalja, ose sesioni mbaroi) fiken dhe anulohen në telefon.
  useEffect(() => {
    if (mysafir) fikTeGjitha();
  }, [mysafir]);
  // Push nga serveri: pas hyrjes, token-i rifreskohet në heshtje vetëm kur leja është dhënë tashmë (s'pyet kurrë këtu;
  // leja kërkohet te Cilësimet → Njoftimet ose pas ftesës së parë). src/lib/push.ts.
  const uid = sesioni?.user.id ?? null;
  useEffect(() => {
    if (PUSH_NGA_SERVERI && uid && kerkues) void regjistroNeHeshtje(uid);
  }, [uid, kerkues]);
  // Njohja pret kthimin nga hyrja e mysafirit, që mbyllja e hyrjes të mos heqë modalin e sapohapur.
  // Më pas hapet për kërkuesin derisa ta mbyllë ose ta përfundojë në këtë telefon.
  const segmentet = useSegments();
  const neNjohje = segmentet[0] === "njohja";
  const njohjaUKontrollua = useRef<string | null>(null);
  useEffect(() => {
    if (!uid) {
      njohjaUKontrollua.current = null;
      return;
    }
    if (!kerkues || !hapja_mbaroi || kthimi || njohjaUKontrollua.current === uid) return;
    if (neNjohje) {
      njohjaUKontrollua.current = uid;
      return;
    }
    let aktiv = true;
    duhetHapurNjohja(uid).then((po) => {
      if (!aktiv) return;
      njohjaUKontrollua.current = uid;
      if (po) router.push("/njohja" as Href);
    });
    return () => {
      aktiv = false;
    };
  }, [kerkues, uid, hapja_mbaroi, neNjohje, kthimi]);
  // Analitika (WP19): vetëm me llogari; mysafiri s'regjistrohet. Ekrani = rruga pa id (/pune/:id).
  const uidAnalitike = mysafir ? null : uid;
  const ekrani = rrugaNgaSegmentet(segmentet);
  useEffect(() => {
    vendosPerdoruesin(uidAnalitike);
  }, [uidAnalitike]);
  useEffect(() => {
    if (uidAnalitike) shenoEkranin(ekrani);
  }, [uidAnalitike, ekrani]);

  return (
    <>
      {(!duke_ngarkuar || hapja_mbaroi) && (
        // Sa është hapur "Mirë se erdhe", TalkBack-u s'e lexon ekranin poshtë tij (në iPhone e bën accessibilityViewIsModal).
        <View style={styles.flex} importantForAccessibility={sesioni && prezantimi ? "no-hide-descendants" : "auto"}>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: t.theksiButë },
              headerShadowVisible: false,
              headerTintColor: t.teksti,
              headerTitleStyle: { fontFamily: SHKRONJAT.trashe },
              // Shigjeta "‹ Prapa" e dukshme në çdo ekran të shtyrë (Flutura, 30.11: s'gjente dot rrugën mbrapa).
              headerBackTitle: "Prapa",
              headerBackButtonDisplayMode: "default",
              contentStyle: { backgroundColor: t.sfondi },
            }}
          >
            {/* Fjalëkalimi i ri (linku i rivendosjes nga email-i): jashtë rojeve, që hapet me sesionin e përkohshëm të linkut. */}
            <Stack.Screen name="fjalekalimi-i-ri" options={{ headerShown: false }} />
            {/* Hyrja mbetet e hapur edhe derisa të lexohet profili pas hyrjes, dhe për mysafirin derisa ta kthejë atje nga erdhi. */}
            <Stack.Protected guard={!sesioni || !profili || (kerkues && kthimi !== null)} redirectTo={kreu}>
              <Stack.Screen name="hyrja" options={{ headerShown: false }} />
            </Stack.Protected>
            {/* E hapur edhe për mysafirin: tab-at (Punët, Sot e mysafirit) dhe praktika pa internet me të dhëna në telefon. */}
            <Stack.Protected guard={tabat} redirectTo={kreu}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="praktika/index" options={{ title: "" }} />
              <Stack.Screen name="praktika/kartat" options={{ title: "" }} />
              <Stack.Screen name="praktika/keshillat/index" options={{ title: "" }} />
              <Stack.Screen name="praktika/keshillat/[id]" options={{ title: "" }} />
              {/* "Afër meje" (J10): vendndodhja një herë ose qyteti me dorë. Pa llogari: qyteti mbetet vetëm në telefon. */}
              <Stack.Screen
                name="pune/qyteti"
                options={{
                  presentation: "formSheet",
                  headerShown: false,
                  sheetGrabberVisible: true,
                  sheetAllowedDetents: [0.75, 1],
                  sheetCornerRadius: 24,
                }}
              />
            </Stack.Protected>
            {/* Vetëm mysafiri: "Krijo llogari që të …", kur prek një veçori që kërkon llogari. */}
            <Stack.Protected guard={mysafir} redirectTo={kreu}>
              {/* Mirëseardhja (bordi 01): hapja e parë pa llogari, para punëve. */}
              <Stack.Screen name="mirese-vjen" options={{ headerShown: false, gestureEnabled: false }} />
              {/* "Shiko një shembull": rezultati shembull për mysafirin, pa AI (UX #2). */}
              <Stack.Screen name="shembull" options={{ title: "Shembull" }} />
              <Stack.Screen
                name="kycja"
                options={{
                  presentation: "formSheet",
                  headerShown: false,
                  sheetGrabberVisible: true,
                  sheetAllowedDetents: "fitToContents",
                  sheetCornerRadius: 24,
                }}
              />
            </Stack.Protected>
            <Stack.Protected guard={kerkues} redirectTo={kreu}>
              {/* Punët e ruajtura (Edonik, #23): titulli i madh i sistemit, si te tab-at (AGENTS.md, "Native feel" #1). */}
              <Stack.Screen name="pune/ruajtura" options={{ ...opsionetETabit(t), title: "Punët e ruajtura" }} />
              {/* CV-ja: vetëm kërkuesi. Titulli i madh është në ekran, prandaj koka mbetet pa tekst. */}
              <Stack.Screen name="cv/index" options={{ title: "" }} />
              <Stack.Screen name="cv/analiza" options={{ title: "" }} />
              {/* Ndërtuesi i CV-së del tani (vendimi i Gentit, 11.11). */}
              <Stack.Screen name="cv/ndertoje" options={{ title: "" }} />
              <Stack.Screen name="cv/dokumenti" options={{ title: "" }} />
              {/* Rrugët e javës (placeholder-at): A jam gati?, Intervista, Cilësimet. */}
              {/* "A jam gati?" për punët e ruajtura (Genti, 28.11). */}
              <Stack.Screen name="gati/index" options={{ title: "A jam gati?" }} />
              <Stack.Screen name="gati/[id]" options={{ title: "A jam gati?" }} />
              <Stack.Screen name="intervista/index" options={{ title: "" }} />
              <Stack.Screen name="intervista/[id]" options={{ title: "Intervista" }} />
              <Stack.Screen name="intervista/rezultatet" options={{ title: "Rezultatet" }} />
              <Stack.Screen name="intervista/historiku" options={{ title: "" }} />
              <Stack.Screen name="cilesimet" options={{ title: "Cilësimet" }} />
              {/* Pa internet (J7): rezultatet e fundit të ruajtura. Praktika është më lart (e hapur edhe për mysafirin). */}
              <Stack.Screen name="permbledhja" options={{ title: "" }} />
              {/* Dosja ime dhe "Përgatit dokumentet" (bordi 51–52): dokumentet private të kërkuesit (RLS: vetëm pronari). */}
              <Stack.Screen name="dosja/index" options={{ title: "" }} />
              <Stack.Screen name="dosja/pakoja" options={{ title: "" }} />
              {/* Rindërto CV-në: sugjerimet e pranuara të analizës, të zbatuara pa AI (14.11). */}
              <Stack.Screen name="cv/rindertoje" options={{ title: "" }} />
              {/* Përmirësoje CV-në: AI-ja e rishkruan, kandidati sheh çka ndryshoi dhe plotëson numrat (10.12). */}
              <Stack.Screen name="cv/permireso" options={{ title: "" }} />
              {/* "Na trego për veten" (Njohja): koka e vet (hapi, progresi, X), pa kokën e Stack-ut. */}
              <Stack.Screen name="njohja/index" options={{ presentation: "modal", headerShown: false }} />
              <Stack.Screen name="profili/ndrysho" options={{ title: "" }} />
              {/* Ftesat dhe biseda anonime me kompanitë, dhe qendra e karrierës (vetëm kërkuesi; RLS e mbron në server). */}
              <Stack.Screen name="ftesat/index" options={{ title: "Ftesat dhe bisedat" }} />
              <Stack.Screen name="ftesat/[id]" options={{ title: "" }} />
              <Stack.Screen name="njoftimet" options={{ title: "Njoftimet" }} />
              {/* "Si funksionon Karriera?" (UX #14): fletë e shkurtër nga Kreu. */}
              <Stack.Screen
                name="si-funksionon"
                options={{ presentation: "formSheet", headerShown: false, sheetGrabberVisible: true, sheetAllowedDetents: "fitToContents", sheetCornerRadius: 24 }}
              />
              {/* "Ndërro punën" (10.12): cilën punë tregon karta "Hapi i radhës" te Kreu. */}
              <Stack.Screen
                name="nderro-punen"
                options={{ presentation: "formSheet", headerShown: false, sheetGrabberVisible: true, sheetAllowedDetents: "fitToContents", sheetCornerRadius: 24 }}
              />
              <Stack.Screen name="qendra/index" options={{ title: "Qendra e karrierës" }} />
              {/* "Raporto përgjigjen" (Google Play, bordi 15s): fletë me dorezë për tekstin e AI-së. */}
              <Stack.Screen
                name="raporto"
                options={{ presentation: "formSheet", headerShown: false, sheetGrabberVisible: true, sheetAllowedDetents: [0.75, 1], sheetCornerRadius: 24 }}
              />
              {/* "Sill linkun tënd" (J7): fletë me dorezë; X-i i rrumbullakët është brenda ekranit. */}
              <Stack.Screen
                name="pune/sill-linkun"
                options={{
                  presentation: "formSheet",
                  headerShown: false,
                  sheetGrabberVisible: true,
                  sheetAllowedDetents: [0.75, 1],
                  sheetCornerRadius: 24,
                }}
              />
              {/* Teksti i shpalljes së një pune private (J7): fletë e gjatë, e njëjta formë. */}
              <Stack.Screen
                name="pune/teksti"
                options={{
                  presentation: "formSheet",
                  headerShown: false,
                  sheetGrabberVisible: true,
                  sheetAllowedDetents: [0.75, 1],
                  sheetCornerRadius: 24,
                }}
              />
            </Stack.Protected>
            {/* Pas Demo Day-t: karta "Ndaje" për rrjetet sociale. Kodi mbetet, ekrani s'hapet. */}
            <Stack.Protected guard={kerkues && CV_PAS_DEMO_DAY_HAPUR} redirectTo={kreu}>
              <Stack.Screen name="cv/ndaje" options={{ title: "" }} />
            </Stack.Protected>
            <Stack.Protected guard={organizate} redirectTo={kreu}>
              <Stack.Screen name="organizata" options={{ headerShown: false }} />
              {/* Fletë me dorezë (AGENTS.md "Native feel" #2); formular i gjatë, prandaj hapet e plotë dhe ulet te gjysma.
                  Vetëm në iPhone: aty fleta e mban kokën me titullin dhe X-in e pune/shto. Në Android, react-native-screens
                  s'vizaton kokë te "formSheet" (X-i dhe titulli do të zhdukeshin), prandaj mbetet "modal" derisa
                  pune/shto t'i ketë brenda përmbajtjes. */}
              <Stack.Screen
                name="pune/shto"
                options={{
                  title: "Shto një punë",
                  headerStyle: { backgroundColor: t.karta },
                  ...(Platform.OS === "ios"
                    ? {
                        presentation: "formSheet" as const,
                        sheetGrabberVisible: true,
                        sheetAllowedDetents: [0.5, 1],
                        sheetInitialDetentIndex: "last" as const,
                        sheetCornerRadius: 24,
                      }
                    : { presentation: "modal" as const }),
                }}
              />
            </Stack.Protected>
            {/* Raporti anonim i kandidatit: vetëm punëdhënësi (serveri, kandidatet_anonim, e refuzon çdo lloj tjetër llogarie). */}
            <Stack.Protected guard={lloji === "punedhenes"} redirectTo={kreu}>
              <Stack.Screen name="kandidati/[kodi]" options={{ title: "" }} />
            </Stack.Protected>
            {/* Detajet e punës: çdo llogari dhe mysafiri (RLS-i i jep anon vetëm punët publike aktive). */}
            <Stack.Protected guard={!!profili || mysafir || nePritjeTeKthimit} redirectTo={kreu}>
              <Stack.Screen name="pune/[id]" options={{ title: "" }} />
            </Stack.Protected>
          </Stack>
        </View>
      )}
      {/* Pas regjistrimit: prezantimi i shkurtër, një herë, mbi ekranin ku të çoi roja. */}
      {!!sesioni && prezantimi && <MireSeErdhe prezantimi={prezantimi} onVazhdo={mbyllPrezantimin} />}
      {!hapja_mbaroi && (
        <Ngarkimi
          gati={!duke_ngarkuar}
          kurShfaqet={() => {
            SplashScreen.hideAsync().catch(() => {});
          }}
          kurMbaron={() => setHapjaMbaroi(true)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
