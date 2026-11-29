// Sot i mysafirit: çka bën Karriera, "Krijo llogari", hapat (të hapurit dhe të kyçurit) dhe punët e fundit.
// Asnjë thirrje që kërkon llogari: vetëm punët publike (RLS anon). Hapat e kyçur hapin fletën "Krijo llogari që të …".
import { Link, useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { ButoniKryesor } from "@/components/Forma";
import { UnazaEGatishmerise } from "@/components/GatiPjeset";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { RrugaEMadhe } from "@/components/RrugaEGatishmerise";
import { titujtEPare } from "@/components/titujtEPuneve";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { VETEM_ANGLISHT } from "@/lib/intervista/tipet";
import { paInternet } from "@/lib/mesazhet";
import { rrugaEHyrjes, useKycja, type Arsyeja } from "@/lib/mysafiri";
import { rrugaPraktikes } from "@/lib/praktika";
import { prekja } from "@/lib/prekja";
import { listoPunet, type Puna } from "@/lib/punet";
import { KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

type Hapi =
  | { titulli: string; pershkrimi: string; lloji: "hapur"; href: Href }
  | { titulli: string; pershkrimi: string; lloji: "kycur"; arsyeja: Arsyeja; kthehu: string };

// Rruga e HARTA-s: CV → Punët → A jam gati? → Intervista, plus praktika pa internet që s'kërkon llogari.
const HAPAT: Hapi[] = [
  { titulli: "CV-ja ime", pershkrimi: "Ngarko CV-në; AI-ja të thotë çka e ngre dhe çka e ul", lloji: "kycur", arsyeja: "cv", kthehu: "/cv" },
  { titulli: "Punët", pershkrimi: "Shpallje nga Kosova, të hapura për të gjithë", lloji: "hapur", href: "/pune" },
  {
    titulli: "A jam gati?",
    pershkrimi: "Zgjidh një punë dhe shih sa i përshtatesh",
    lloji: "kycur",
    arsyeja: "gati",
    kthehu: "/pune",
  },
  {
    titulli: "Intervista me AI",
    pershkrimi: VETEM_ANGLISHT
      ? "AI-ja të pyet në anglisht për punën që zgjedh"
      : "AI-ja të pyet për punën që zgjedh, në shqip, anglisht ose gjermanisht",
    lloji: "kycur",
    arsyeja: "intervista",
    kthehu: "/stervitja",
  },
  {
    titulli: "Praktiko pa internet",
    pershkrimi: "Pyetje, karta dhe këshilla që hapen edhe pa lidhje",
    lloji: "hapur",
    href: rrugaPraktikes("/praktika"),
  },
];

export default function SotMysafir() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const [punet, setPunet] = useState<Puna[] | null | "gabim">(null); // null = ende pa ardhur
  const [rifreskim, setRifreskim] = useState(false);

  const ngarko = useCallback(async (): Promise<boolean> => {
    try {
      const p = await meKohe(listoPunet(true), KOHA_E_LEXIMIT);
      setPunet(p);
      return true;
    } catch {
      setPunet((m) => (Array.isArray(m) ? m : "gabim")); // lista që e kishim mbetet
      return false;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );

  const { kaInternet } = useRrjeti(() => {
    ngarko();
  });

  async function rifresko() {
    if (!kaInternet) {
      prekja.gabim();
      njofto(paInternet("po t'i shfaqim punët që i pe herën e fundit").cfare, "gabim");
      return;
    }
    setRifreskim(true);
    const ok = await ngarko();
    setRifreskim(false);
    if (!ok) {
      prekja.gabim();
      njofto("S'u rifreskuan punët. Provo përsëri.", "gabim");
    }
  }

  const lista = Array.isArray(punet) ? punet : null;

  return (
    <TabScroll onRefresh={rifresko} refreshing={rifreskim}>
      {lista && <ShiritiPaInternet teksti={paInternet("po t'i shfaqim punët që i pe herën e fundit").cfare} />}

      <Karta style={styles.hero}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} accessibilityRole="header" style={styles.titulli}>
          Sa je gati për punën që do?
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.body}>
          Karriera e krahason CV-në tënde me një punë konkrete, të tregon çka të mungon dhe të lë ta praktikosh
          intervistën derisa të bëhesh gati.
        </T>
        {/* Shembulli duket si gjëja e vërtetë (UX, "Guest Kreu"): unaza 62 % me etiketën "Shembull" mbi të. */}
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel="Shembull: 62 për qind gati për Asistent/e administrative. Hap shembullin"
          onPress={() => {
            prekja.zgjedhje();
            router.push("/shembull" as Href);
          }}
          style={styles.unaza}
        >
          <UnazaEGatishmerise perqindja={62} madhesia={120} />
          <View style={[styles.etiketa, { backgroundColor: t.teksti }]}>
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={t.sfondi}>
              Shembull
            </T>
          </View>
        </Prekshme>
        <RrugaEMadhe tani={0} />
        {/* Vlera para llogarisë (UX #2): shembulli është butoni kryesor, llogaria e dyta. */}
        <ButoniKryesor
          teksti="Shiko një shembull"
          onPress={() => {
            prekja.zgjedhje();
            router.push("/shembull" as Href);
          }}
        />
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel="Krijo llogari"
          onPress={() => {
            prekja.zgjedhje();
            router.push(rrugaEHyrjes({ menyra: "regjistrohu" }));
          }}
          style={styles.shembull}
        >
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            Krijo llogari
          </T>
        </Prekshme>
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.qendroj}>
          Pa llogari: shiko punët dhe praktiko pa internet.
        </T>
      </Karta>

      <Karta style={styles.lista}>
        {HAPAT.map((h, i) => (
          <RreshtiIHapit key={h.titulli} hapi={h} iFundit={i === HAPAT.length - 1} />
        ))}
      </Karta>

      <Link href="/pune" asChild>
        <Prekshme accessibilityRole="button" accessibilityLabel="Hap listën e punëve">
          <Karta style={styles.rreshtKarte}>
            <View style={[styles.pllaka, { backgroundColor: t.karta2 }]}>
              <Ikona emri={IKONAT.canta} madhesia={18} ngjyra={t.teksti} />
            </View>
            <View style={styles.flex}>
              {punet === null ? (
                <Pulsi>
                  <View style={styles.skeleti} accessibilityLabel="Po ngarkohen punët">
                    <Vije gjeresia="55%" lartesia={16} />
                    <Vije gjeresia="85%" lartesia={12} />
                  </View>
                </Pulsi>
              ) : lista === null ? (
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
                    {lista.length} punë në Karriera
                  </T>
                  <T zbehur madhesia={SHKALLA_TEKSTIT.caption} numberOfLines={2}>
                    {lista.length === 0
                      ? "Ende s'ka shpallje"
                      : titujtEPare(lista)}
                  </T>
                </>
              )}
            </View>
            <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
          </Karta>
        </Prekshme>
      </Link>
    </TabScroll>
  );
}

// Rresht si te listat e iPhone-it: i hapuri të çon atje; i kyçuri dridhet, jep prekjen e lehtë dhe hap fletën.
function RreshtiIHapit({ hapi, iFundit }: { hapi: Hapi; iFundit: boolean }) {
  const t = useTema();
  const router = useRouter();
  const { stili, kyc } = useKycja();
  const kycur = hapi.lloji === "kycur";

  return (
    <Pressable
      onPress={() => {
        if (hapi.lloji === "kycur") {
          kyc(hapi.arsyeja, hapi.kthehu);
        } else {
          prekja.zgjedhje();
          router.push(hapi.href);
        }
      }}
      style={({ pressed }) => [
        !iFundit && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.vija },
        pressed && { backgroundColor: t.karta2 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${hapi.titulli}, ${hapi.pershkrimi}`}
      accessibilityHint={kycur ? "Kërkon llogari" : undefined}
    >
      <Animated.View style={[styles.rreshti, stili]}>
        <View style={styles.info}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            {hapi.titulli}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            {hapi.pershkrimi}
          </T>
        </View>
        {kycur ? (
          // Jo vetëm një dry: me fjalë, çka e hap (UX #13).
          <View style={[styles.meLlogari, { backgroundColor: t.karta2 }]}>
            <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} zbehur>
              Me llogari
            </T>
          </View>
        ) : (
          <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shembull: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  unaza: { alignSelf: "center", alignItems: "center", marginVertical: 4 },
  etiketa: { position: "absolute", bottom: -6, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pllaka: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  meLlogari: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  flex: { flex: 1 },
  hero: { gap: 8 },
  titulli: { letterSpacing: -0.4 },
  qendroj: { textAlign: "center", marginTop: 2 },
  lista: { padding: 0, overflow: "hidden" },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 56 },
  info: { flex: 1, gap: 2 },
  rreshtKarte: { flexDirection: "row", alignItems: "center", gap: 12 },
  skeleti: { gap: 7, paddingVertical: 2 },
});
