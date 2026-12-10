// "Përmirësoje CV-në" (10.12, testi i Gentit me APK-në: CV-ja "e përmirësuar" ishte vetëm më e rregullt).
// Hapet pas "Rindërto CV-në" (ose nga dokumenti) me një version të ruajtur: AI-ja e rishkruan CV-në një herë (cv-create
// "permireso"), serveri kontrollon që s'është shpikur asgjë dhe kthen listën "çka ndryshoi". Këtu kandidati:
//   1. sheh çka ndryshoi dhe pse (tekstet tona, jo të AI-së),
//   2. plotëson numrat që mungojnë (AI-ja la "[…]") ose e heq pikën,
//   3. krahason "E re / Origjinali" dhe e ruan si version të ri → dokumenti → PDF.
// Asgjë s'ruhet pa prekjen e tij. I gjithë ekrani në dy gjuhë (src/i18n/tekstet.ts).
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";

import { useNjoftim } from "@/components/Njoftimet";
import { ngjyraESegmentit } from "@/components/ngjyratESistemit";
import ParapamjaECV from "@/components/ParapamjaECV";
import Prekshme from "@/components/Prekshme";
import { SkeletiIDokumentit } from "@/components/SkeletetECv";
import { Butoni, Faqja, Ikona, Karta, T, Titulli } from "@/components/ui";
import { useGjuha } from "@/i18n";
import { merrCVTeFundit, permiresoCV, ruajCV, type CvStrukturuar, type FormatiCV, type GjuhaCV } from "@/lib/cv";
import { hiqVendin, plotesoVendin, vendetEPlotesimit, type NdryshimiCV } from "@/lib/cv-permbajtja";
import { useDridhja } from "@/lib/levizja";
import { VONON } from "@/lib/mesazhet";
import { prekja } from "@/lib/prekja";
import { gjePunen } from "@/lib/punet";
import { KOHA_E_AI, KOHA_E_LEXIMIT, KOHA_E_NGARKIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { SHKRONJAT, useTema } from "@/lib/tema";

type Gati = {
  lloji: "gati";
  origjinali: CvStrukturuar;
  ndryshimet: NdryshimiCV[];
  versioni: number;
  formati: FormatiCV;
  gjuha: GjuhaCV;
};
// mesazhi null = CV-ja s'u gjet (teksti përkthehet te pamja, që ndërrimi i gjuhës mos ta nisë AI-në përsëri).
type Gjendja = { lloji: "duke" } | Gati | { lloji: "gabim"; mesazhi: string | null };

const HAPAT = ["cv.permireso.hapi1", "cv.permireso.hapi2", "cv.permireso.hapi3"] as const;

export default function PermiresoCV() {
  const tema = useTema();
  const { t } = useGjuha();
  const router = useRouter();
  const njofto = useNjoftim();
  const { stili: stiliIDridhjes, dridhu } = useDridhja();
  const { id, puna } = useLocalSearchParams<{ id?: string; puna?: string }>();
  const { kaInternet } = useRrjeti();

  const [gjendja, setGjendja] = useState<Gjendja>(() => (id ? { lloji: "duke" } : { lloji: "gabim", mesazhi: null }));
  const [provimi, setProvimi] = useState(0);
  const [cvRi, setCvRi] = useState<CvStrukturuar | null>(null);
  const [vlerat, setVlerat] = useState<Record<string, string>>({});
  const [provoi, setProvoi] = useState<Record<string, boolean>>({});
  const [provoiRuajtjen, setProvoiRuajtjen] = useState(false);
  const [pamja, setPamja] = useState<"pas" | "para">("pas");
  const [dukeRuajtur, setDukeRuajtur] = useState(false);
  const [sekondat, setSekondat] = useState(0);

  useEffect(() => {
    if (!id) return; // gjendja fillestare e gabimit
    let aktiv = true;
    (async () => {
      const r = await meKohe(merrCVTeFundit(id), KOHA_E_LEXIMIT);
      if (!r) {
        if (aktiv) setGjendja({ lloji: "gabim", mesazhi: null });
        return;
      }
      // Puna e zgjedhur (opsionale): CV-ja përshtatet vetëm për të. Pa të: CV e përgjithshme.
      const p = puna ? await meKohe(gjePunen(puna), KOHA_E_LEXIMIT).catch(() => null) : null;
      const punaPerCV = p
        ? { titulli: p.titulli, kompania: p.kompania, aftesite: p.aftesite.slice(0, 30), pershkrimi: p.pershkrimi.slice(0, 3000) }
        : null;
      const rez = await meKohe(permiresoCV(r.cv, r.gjuha, punaPerCV), KOHA_E_AI, VONON.pergjithshme);
      if (!aktiv) return;
      setCvRi(rez.cv);
      setVlerat({});
      setProvoi({});
      setGjendja({ lloji: "gati", origjinali: r.cv, ndryshimet: rez.ndryshimet, versioni: r.versioni, formati: r.formati, gjuha: r.gjuha });
      prekja.sukses();
    })().catch((e: unknown) => {
      if (!aktiv) return;
      prekja.gabim();
      setGjendja({ lloji: "gabim", mesazhi: e instanceof Error ? e.message : "" });
    });
    return () => {
      aktiv = false;
    };
  }, [id, puna, provimi]);

  // Sekondat gjatë pritjes: koha e vërtetë, jo një shirit i rremë.
  useEffect(() => {
    if (gjendja.lloji !== "duke") return;
    const ora = setInterval(() => setSekondat((s) => s + 1), 1000);
    return () => clearInterval(ora);
  }, [gjendja.lloji]);

  const vendet = useMemo(() => (cvRi ? vendetEPlotesimit(cvRi) : []), [cvRi]);

  if (gjendja.lloji === "duke") {
    return (
      <Faqja>
        <View style={styles.krye}>
          <T zbehur pesha="gjysme" madhesia={12}>
            {t("cv.permireso.kicker")}
          </T>
          <Titulli>{t("cv.permireso.titulli")}</Titulli>
        </View>
        <Karta style={styles.pritja}>
          <T pesha="trashe" accessibilityLiveRegion="polite">
            {t(HAPAT[Math.min(HAPAT.length - 1, Math.floor(sekondat / 6))])}
          </T>
          <T zbehur madhesia={13}>
            {t("cv.permireso.koha", { s: sekondat })}
          </T>
        </Karta>
        <SkeletiIDokumentit etiketa={t("cv.permireso.duke")} />
      </Faqja>
    );
  }

  if (gjendja.lloji === "gabim" || !cvRi) {
    const mesazhi = gjendja.lloji === "gabim" && gjendja.mesazhi !== null ? gjendja.mesazhi || t("cv.permireso.gabimTitulli") : t("cv.permireso.paCV");
    return (
      <Faqja>
        <View style={styles.krye}>
          <T zbehur pesha="gjysme" madhesia={12}>
            {t("cv.permireso.kicker")}
          </T>
          <Titulli>{t("cv.permireso.gabimTitulli")}</Titulli>
        </View>
        <Karta style={styles.karta}>
          <T accessibilityLiveRegion="polite">{kaInternet ? mesazhi : t("cv.permireso.paInternet")}</T>
          {id && !(gjendja.lloji === "gabim" && gjendja.mesazhi === null) ? (
            <Butoni
              teksti={t("cv.permireso.provo")}
              onPress={() => {
                setGjendja({ lloji: "duke" });
                setSekondat(0);
                setProvimi((v) => v + 1);
              }}
            />
          ) : null}
          {id ? (
            <Butoni
              teksti={t("cv.permireso.kalo")}
              lloji="ghost"
              onPress={() => router.replace({ pathname: "/cv/dokumenti", params: { id } })}
            />
          ) : null}
        </Karta>
      </Faqja>
    );
  }

  const g = gjendja;
  const cv = cvRi;
  const celesi = (v: { celesi: string; placeholder: string }) => `${v.celesi}|${v.placeholder}`;

  function vendose(v: { celesi: string; placeholder: string }) {
    const k = celesi(v);
    const vlera = (vlerat[k] ?? "").trim();
    if (!vlera) {
      setProvoi((p) => ({ ...p, [k]: true }));
      prekja.gabim();
      return;
    }
    prekja.zgjedhje();
    setCvRi(plotesoVendin(cv, v.celesi, v.placeholder, vlera));
    njofto(t("cv.permireso.vendiPlotesuar"), "sukses");
  }

  function hiqe(v: { celesi: string; placeholder: string }) {
    prekja.zgjedhje();
    setCvRi(hiqVendin(cv, v.celesi, v.placeholder));
    njofto(t("cv.permireso.vendiHequr"), "sukses");
  }

  async function ruaje() {
    if (dukeRuajtur) return;
    if (vendet.length > 0) {
      setProvoiRuajtjen(true);
      prekja.gabim();
      dridhu();
      return;
    }
    if (!kaInternet) {
      prekja.gabim();
      njofto(t("cv.permireso.paInternet"), "gabim");
      return;
    }
    setDukeRuajtur(true);
    try {
      const iRi = await meKohe(ruajCV(cv, g.formati, g.gjuha, `Përmirësuar nga v${g.versioni}`), KOHA_E_NGARKIMIT, VONON.ruajtja);
      prekja.sukses();
      njofto(t("cv.permireso.ruajtur", { v: iRi.versioni }), "sukses");
      router.replace({ pathname: "/cv/dokumenti", params: { id: iRi.id } });
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : t("cv.permireso.gabimTitulli"), "gabim");
    } finally {
      setDukeRuajtur(false);
    }
  }

  const fundi = (
    <View style={styles.fundi}>
      {provoiRuajtjen && vendet.length > 0 ? (
        <T ngjyra={tema.keq} madhesia={13} accessibilityLiveRegion="polite">
          {t("cv.permireso.mbeten", { n: vendet.length })}
        </T>
      ) : null}
      <Animated.View style={stiliIDridhjes}>
        <Butoni
          teksti={t("cv.permireso.ruaj")}
          ikona={{ ios: "doc.text", android: "description" }}
          onPress={ruaje}
          duke_punuar={dukeRuajtur}
          jashtePune={vendet.length > 0}
        />
      </Animated.View>
    </View>
  );

  return (
    <Faqja me_fusha fundi={fundi}>
      <View style={styles.krye}>
        <T zbehur pesha="gjysme" madhesia={12}>
          {t("cv.permireso.kicker")}
        </T>
        <Titulli>{t("cv.permireso.titulli")}</Titulli>
      </View>

      {/* 1. Çka ndryshoi dhe pse: e llogarit serveri nga para/pas, jo AI-ja. */}
      <Karta style={styles.karta}>
        <T pesha="trashe" madhesia={17}>
          {t("cv.permireso.ndryshimet")}
        </T>
        {g.ndryshimet.length === 0 ? (
          <T zbehur>{t("cv.permireso.paNdryshime")}</T>
        ) : (
          g.ndryshimet.map((n) => (
            <View key={n.lloji} style={styles.ndryshimi}>
              <Ikona emri={{ ios: "checkmark.circle.fill", android: "check_circle" }} madhesia={18} ngjyra={tema.ok} />
              <T style={styles.flex}>{t(`cv.permireso.ndryshimi.${n.lloji}`, { n: n.numri, detaji: n.detaji ?? "" })}</T>
            </View>
          ))
        )}
      </Karta>

      {/* 2. Vendet për t'u plotësuar: numrat që AI-ja s'i di. */}
      {vendet.length > 0 ? (
        <Karta style={styles.karta}>
          <T pesha="trashe" madhesia={17}>
            {t("cv.permireso.plotesoTitulli", { n: vendet.length })}
          </T>
          <T zbehur madhesia={13}>
            {t("cv.permireso.plotesoShenim")}
          </T>
          {vendet.map((v) => {
            const k = celesi(v);
            const gabim = provoi[k] && !(vlerat[k] ?? "").trim();
            return (
              <View key={k} style={[styles.vendi, { borderTopColor: tema.vija }]}>
                <T madhesia={14}>{v.teksti}</T>
                <T pesha="trashe" madhesia={13} ngjyra={tema.theksiTekst}>
                  {v.placeholder}
                </T>
                <TextInput
                  value={vlerat[k] ?? ""}
                  onChangeText={(x) => setVlerat((p) => ({ ...p, [k]: x }))}
                  onSubmitEditing={() => vendose(v)}
                  placeholder={t("cv.permireso.vlera")}
                  placeholderTextColor={tema.zbehur}
                  returnKeyType="done"
                  maxLength={80}
                  accessibilityLabel={`${t("cv.permireso.vlera")}: ${v.placeholder}`}
                  style={[
                    styles.input,
                    { color: tema.teksti, borderColor: gabim ? tema.keq : tema.vija, backgroundColor: tema.sfondi },
                  ]}
                />
                {gabim ? (
                  <T ngjyra={tema.keq} madhesia={13} accessibilityLiveRegion="polite">
                    {t("cv.permireso.boshHint")}
                  </T>
                ) : null}
                <View style={styles.veprimet}>
                  <Prekshme
                    onPress={() => vendose(v)}
                    accessibilityRole="button"
                    style={[styles.butonIVogel, { backgroundColor: tema.teksti }]}
                  >
                    <T pesha="trashe" madhesia={14} ngjyra={tema.sfondi}>
                      {t("cv.permireso.vendose")}
                    </T>
                  </Prekshme>
                  <Prekshme
                    onPress={() => hiqe(v)}
                    accessibilityRole="button"
                    style={[styles.butonIVogel, styles.butonKufi, { borderColor: tema.vija }]}
                  >
                    <T pesha="trashe" madhesia={14}>
                      {t("cv.permireso.hiqe")}
                    </T>
                  </Prekshme>
                </View>
              </View>
            );
          })}
        </Karta>
      ) : null}

      {/* 3. Parapamja: e reja ose origjinali. */}
      <T pesha="trashe" style={styles.nentitull}>
        {t("cv.permireso.parapamja")}
      </T>
      <SegmentedControl
        values={[t("cv.permireso.eRe"), t("cv.permireso.origjinali")]}
        selectedIndex={pamja === "pas" ? 0 : 1}
        onChange={(e) => {
          prekja.zgjedhje();
          setPamja(e.nativeEvent.selectedSegmentIndex === 0 ? "pas" : "para");
        }}
        appearance={tema.errët ? "dark" : "light"}
        tintColor={ngjyraESegmentit(tema)}
        accessibilityLabel={t("cv.permireso.parapamja")}
      />
      <View style={styles.parapamja}>
        <ParapamjaECV cv={pamja === "pas" ? cv : g.origjinali} formati={g.formati} gjuha={g.gjuha} />
      </View>
      <T zbehur madhesia={12} style={styles.shenim}>
        {t("cv.permireso.shenimAI")}
      </T>
    </Faqja>
  );
}

const styles = StyleSheet.create({
  krye: { gap: 6, marginBottom: 16 },
  pritja: { gap: 6, marginBottom: 16 },
  karta: { gap: 10, marginBottom: 14 },
  ndryshimi: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  flex: { flex: 1 },
  vendi: { gap: 6, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  input: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontFamily: SHKRONJAT.normal,
  },
  veprimet: { flexDirection: "row", gap: 10 },
  butonIVogel: { minHeight: 44, borderRadius: 22, justifyContent: "center", paddingHorizontal: 18 },
  butonKufi: { borderWidth: StyleSheet.hairlineWidth },
  nentitull: { marginTop: 10, marginBottom: 10 },
  parapamja: { marginTop: 12 },
  shenim: { marginTop: 10, marginBottom: 20 },
  fundi: { gap: 8 },
});
