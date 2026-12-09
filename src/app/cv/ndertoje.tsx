// Ndërto CV-në me AI (pa CV): 5 pyetje → cv-create → ruhet si version i ri → dokumenti.
// Del tani (vendimi i Gentit, 11.11), vetëm për kërkuesin (_layout.tsx). Formati: Kosovë, shqip.
import { usePreventRemove, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Faqja, Karta, Progresi, T, Titulli } from "@/components/ui";
import { krijoCV, ruajCV } from "@/lib/cv";
import { plotesoKoken } from "@/lib/cv-koka";
import { useDridhja } from "@/lib/levizja";
import { hapiPasues, veprimiMbrapa } from "@/lib/ndertuesi";
import { prekja } from "@/lib/prekja";
import { lexoProfiliDetajet } from "@/lib/profili-detajet";
import { useSesioni } from "@/lib/sesioni";
import { paInternet, tekstiIPlote, VONON } from "@/lib/mesazhet";
import { eshteGabimKohe, eshteGabimRrjeti, KOHA_E_AI, KOHA_E_NGARKIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { SHKRONJAT, useTema } from "@/lib/tema";

const PYETJET = [
  { titulli: "Çka studion dhe në cilin vit je?", ndihma: "Shembull: Inxhinieri Kompjuterike, UMIB, viti i tretë." },
  { titulli: "Çka ke ndërtuar që je krenar?", ndihma: "Projekt shkollor, personal ose në punë. Edhe i vogël vlen." },
  {
    titulli: "Ku ke punuar ose praktikuar?",
    ndihma: "Edhe punë studentore, vullnetarizëm ose ndihmë në biznesin e familjes.",
  },
  { titulli: "Cilat vegla dhe gjuhë i njeh?", ndihma: "Programim, programe zyre, gjuhë të huaja." },
  { titulli: "Çka do të bësh pas dy vjetësh?", ndihma: "Një fjali mjafton. Shkon te profili i CV-së." },
];

export default function NdertojeCV() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const { stili: stiliIDridhjes, dridhu } = useDridhja();
  const { kaInternet } = useRrjeti();
  const { profili, sesioni } = useSesioni();

  const [hapi, setHapi] = useState(0);
  const [pergjigjet, setPergjigjet] = useState<string[]>(["", "", "", "", ""]);
  const [provoi, setProvoi] = useState(false); // shenja nën fushë del vetëm pas provës së parë
  const [dukeKrijuar, setDukeKrijuar] = useState(false);
  // Përpjekja e fundit dështoi: "rrjeti" (s'ka internet) ose "kohe" (s'mbaroi në kohë). Përgjigjet mbeten në ekran.
  const [deshtimi, setDeshtimi] = useState<"rrjeti" | "kohe" | null>(null);

  // Dalja e braktis ekranin: një krijim që mbaron më vonë s'duhet të ruajë e as të hapë gjë.
  const iHapur = useRef(true);
  const krijimi = useRef(false);
  useEffect(() => {
    iHapur.current = true;
    return () => {
      iHapur.current = false;
    };
  }, []);

  // Butoni mbrapa i Android-it, shigjeta lart dhe rrëshqitja: një hap pas, ose pyet para se të humbasin përgjigjet.
  const [poDel, setPoDel] = useState(false); // dalja u lejua: roja fiket bashkë me navigimin
  const eRuhet = !poDel && veprimiMbrapa(hapi, pergjigjet, dukeKrijuar) !== "dil";
  const lejoDaljen = usePreventRemove(eRuhet, ({ repeat }) => {
    if (veprimiMbrapa(hapi, pergjigjet, dukeKrijuar) === "hapi_meparshem") {
      kthehuNjeHap();
      return;
    }
    Alert.alert("Ta lëmë CV-në pa mbaruar?", "Përgjigjet që shkrove fshihen.", [
      { text: "Vazhdo CV-në", style: "cancel" },
      {
        text: "Dil",
        style: "destructive",
        onPress: () => {
          iHapur.current = false;
          setPoDel(true);
          repeat(); // e fik vetë rojën dhe e kryen kthimin e ndalur
        },
      },
    ]);
  });

  function kthehuNjeHap() {
    setDeshtimi(null);
    setProvoi(false);
    setHapi((h) => Math.max(0, h - 1));
  }

  const pyetja = PYETJET[hapi];
  const pergjigjja = pergjigjet[hapi];
  const eZbrazet = !pergjigjja.trim();
  const eFundit = hapi === PYETJET.length - 1;
  const paInternetKtu = eFundit && (!kaInternet || deshtimi === "rrjeti");

  function ndryshoPergjigjen(teksti: string) {
    setPergjigjet((vjetra) => vjetra.map((v, i) => (i === hapi ? teksti : v)));
  }

  async function vazhdo() {
    if (krijimi.current || !iHapur.current) return;
    if (eZbrazet) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setProvoi(false);

    if (hapi < PYETJET.length - 1) {
      setHapi((h) => hapiPasues(h, hapi, PYETJET.length));
      return;
    }

    if (!kaInternet) {
      // Përgjigjet qëndrojnë në ekran (gjendja e këtij ekrani): s'humb asgjë, "Provo përsëri" i dërgon kur lidhesh.
      setDeshtimi("rrjeti");
      prekja.gabim();
      dridhu();
      return;
    }

    krijimi.current = true;
    setDukeKrijuar(true);
    setDeshtimi(null);
    try {
      // Qyteti nga "Na trego për veten" (nëse e ka plotësuar); lexohet bashkë me AI-në, pa e vonuar.
      const qyteti = lexoProfiliDetajet()
        .then((p) => p?.qyteti ?? null)
        .catch(() => null);
      const ngaAI = await meKohe(krijoCV({ pergjigjet }, "ks", "sq"), KOHA_E_AI, VONON.krijimi);
      if (!iHapur.current) return;
      // 5 pyetjet s'e kërkojnë emrin dhe AI-ja s'shpik të dhëna personale: koka merret nga llogaria, këtu në telefon.
      const cv = plotesoKoken(ngaAI, { emri: profili?.emri, email: sesioni?.user.email, qyteti: await qyteti });
      const versioni = await meKohe(ruajCV(cv, "ks", "sq"), KOHA_E_NGARKIMIT, VONON.ruajtja);
      if (!iHapur.current) return;
      prekja.sukses();
      njofto("CV-ja u krijua", "sukses");
      setPoDel(true);
      lejoDaljen(); // zëvendësimi i ekranit s'është "dalje pa mbaruar"
      router.replace({ pathname: "/cv/dokumenti", params: { id: versioni.id } });
    } catch (e) {
      if (!iHapur.current) return;
      prekja.gabim();
      if (eshteGabimRrjeti(e)) setDeshtimi("rrjeti");
      else if (eshteGabimKohe(e)) setDeshtimi("kohe");
      else njofto(e instanceof Error ? e.message : "Krijimi i CV-së dështoi.", "gabim");
    } finally {
      krijimi.current = false;
      setDukeKrijuar(false);
    }
  }

  const butonat = (
    <View style={styles.poshte}>
      {hapi > 0 && (
        <Prekshme
          disabled={dukeKrijuar}
          onPress={kthehuNjeHap}
          accessibilityRole="button"
          accessibilityLabel="Prapa te hapi i mëparshëm"
          style={[styles.buton, styles.butonDyte, { borderColor: t.vija }]}
        >
          <T pesha="trashe">Prapa</T>
        </Prekshme>
      )}

      <Animated.View style={[styles.flex, stiliIDridhjes]}>
        <Prekshme
          disabled={dukeKrijuar}
          onPress={vazhdo}
          accessibilityRole="button"
          accessibilityLabel={eFundit ? (deshtimi ? "Provo përsëri" : "Krijo CV-në") : "Vazhdo"}
          accessibilityState={{ busy: dukeKrijuar }}
          style={[styles.buton, { backgroundColor: t.teksti, opacity: dukeKrijuar ? 0.7 : 1 }]}
        >
          {dukeKrijuar ? (
            <ActivityIndicator color={t.sfondi} />
          ) : (
            <T ngjyra={t.sfondi} pesha="trashe">
              {eFundit ? (deshtimi ? "Provo përsëri" : "Krijo CV-në") : "Vazhdo"}
            </T>
          )}
        </Prekshme>
      </Animated.View>
    </View>
  );

  return (
    <Faqja me_fusha fundi={butonat}>
      <ShiritiPaInternet teksti={paInternet("përgjigjet e tua mbeten këtu", false).cfare} />
      <View style={styles.krye}>
        <T zbehur pesha="gjysme" madhesia={12}>
          NDËRTO CV-NË · HAPI {hapi + 1} NGA {PYETJET.length}
        </T>
        <Progresi vlera={(hapi + 1) / PYETJET.length} />
      </View>

      <View style={styles.permbajtja}>
        <Titulli>{pyetja.titulli}</Titulli>
        <T zbehur>{pyetja.ndihma}</T>

        <Karta style={styles.karta}>
          <TextInput
            value={pergjigjja}
            onChangeText={ndryshoPergjigjen}
            placeholder="Shkruaj përgjigjen këtu…"
            placeholderTextColor={t.zbehur}
            multiline
            maxLength={2000}
            textAlignVertical="top"
            editable={!dukeKrijuar}
            accessibilityLabel={pyetja.titulli}
            style={[styles.input, { color: t.teksti }]}
          />
        </Karta>

        {provoi && eZbrazet ? (
          <T ngjyra={t.keq} madhesia={13}>
            Shkruaj një përgjigje para se të vazhdosh.
          </T>
        ) : paInternetKtu ? (
          <T pesha="gjysme" madhesia={13} accessibilityLiveRegion="polite">
            {tekstiIPlote(paInternet("përgjigjet e tua mbeten këtu", false))}
          </T>
        ) : deshtimi === "kohe" ? (
          <T pesha="gjysme" madhesia={13} accessibilityLiveRegion="polite">
            {`${VONON.titulli}. ${VONON.krijimi} ${VONON.bere}`}
          </T>
        ) : (
          <T zbehur madhesia={12}>
            Nuk ka përgjigje të gabuar. AI-ja i kthen në fjali profesionale, pa shtuar fakte.
          </T>
        )}
      </View>
    </Faqja>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  krye: { gap: 14, marginBottom: 32 },
  permbajtja: { gap: 16 },
  karta: { minHeight: 190, padding: 16 },
  input: { minHeight: 155, fontSize: 15, lineHeight: 24, padding: 0, fontFamily: SHKRONJAT.normal },
  poshte: { flexDirection: "row", gap: 10 },
  buton: {
    minHeight: 52,
    flex: 1,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  butonDyte: { borderWidth: StyleSheet.hairlineWidth },
});
