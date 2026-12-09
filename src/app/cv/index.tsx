import * as DocumentPicker from "expo-document-picker";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import { Chip, Faqja, Ikona, IKONAT, Karta, T, Titulli } from "@/components/ui";
import { analizaEFundit, fshiCV, GabimISkedarit, listoVersionet, ngarkoCV, type AnalizaCV, type CvRresht } from "@/lib/cv";
import { gabimiIZgjedhjes, LLOJET_E_ZGJEDHESIT } from "@/lib/cv-skedari";
import { prekja } from "@/lib/prekja";
import { paInternet, tekstiIPlote, VONON } from "@/lib/mesazhet";
import { eshteGabimKohe, eshteGabimRrjeti, KOHA_E_LEXIMIT, KOHA_E_NGARKIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { uuidIRi } from "@/lib/uuid";
import { useTema } from "@/lib/tema";

type TeDhenat = { versionet: CvRresht[]; eFundit: { cv: CvRresht; analiza: AnalizaCV } | null };

// CV-ja ime (bordi, ekrani i CV-së): ngarko PDF-në, shiko analizën e fundit dhe versionet.
export default function CvIndex() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();

  const [teDhenat, setTeDhenat] = useState<TeDhenat | null>(null); // null = ende pa ardhur
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [ngarkohet, setNgarkohet] = useState(false);
  const aktiv = useRef<symbol | null>(null);
  const ngarkimi = useRef(false);
  // PDF-ja e zgjedhur që s'u ngarkua (pa internet, ose s'mbaroi në kohë): mbahet këtu, "Provo përsëri" e ngarkon
  // pa e zgjedhur sërish. `kohe`: shkak ishte vonesa, jo mungesa e internetit.
  const [pritet, setPritet] = useState<{ skedari: DocumentPicker.DocumentPickerAsset; perpjekja: string; kohe: boolean } | null>(null);
  // Skedari s'u pranua (Word, foto, shumë i madh, s'u lexua): mesazhi mbetet në ekran derisa të zgjidhet një tjetër.
  const [gabimiSkedarit, setGabimiSkedarit] = useState<string | null>(null);

  function refuzoSkedarin(mesazhi: string) {
    prekja.gabim();
    setPritet(null);
    setGabimiSkedarit(mesazhi);
  }

  const lexo = useCallback(async () => {
    try {
      const [versionet, eFundit] = await meKohe(Promise.all([listoVersionet(), analizaEFundit()]), KOHA_E_LEXIMIT);
      setTeDhenat({ versionet, eFundit });
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : "S'u lexuan të dhënat e CV-së.");
    }
  }, []);

  // Rilexon sa herë që ekrani shfaqet (p.sh. pas një analize të re).
  useFocusEffect(
    useCallback(() => {
      aktiv.current = Symbol();
      void lexo();
      return () => { aktiv.current = null; };
    }, [lexo]),
  );

  // Interneti u kthye: rilexon versionet vetë (leximi s'përdor AI). Ngarkimi i PDF-së e bën përdoruesi me "Provo përsëri".
  const { kaInternet } = useRrjeti(() => {
    lexo();
  });

  async function zgjidhPDF() {
    if (ngarkimi.current) return;
    const fokusi = aktiv.current;
    let rezultati: DocumentPicker.DocumentPickerResult;
    try {
      // Jo vetëm "application/pdf": në Android shumë PDF vijnë si "octet-stream" dhe filtri i ngushtë i hijëzon;
      // Word dhe fotot zgjidhen që t'i themi qartë çka të bëjë (cv-skedari.ts). Kopja në cache jep një `file://` të lexueshëm.
      rezultati = await DocumentPicker.getDocumentAsync({
        type: [...LLOJET_E_ZGJEDHESIT],
        copyToCacheDirectory: true,
        multiple: false,
      });
    } catch {
      prekja.gabim();
      njofto("S'u hap zgjedhja e skedarit.", "gabim");
      return;
    }
    if (rezultati.canceled || !fokusi || aktiv.current !== fokusi) return;
    const skedari = rezultati.assets[0];
    if (!skedari) return;

    const gabimi = gabimiIZgjedhjes({ name: skedari.name, size: skedari.size ?? null, mimeType: skedari.mimeType ?? null });
    if (gabimi) {
      refuzoSkedarin(gabimi);
      return;
    }
    setGabimiSkedarit(null);

    await ngarkoSkedarin(skedari, uuidIRi());
  }

  async function ngarkoSkedarin(skedari: DocumentPicker.DocumentPickerAsset, perpjekja: string) {
    const fokusi = aktiv.current;
    if (!fokusi || ngarkimi.current) return;
    if (!kaInternet) {
      // Skedari mbetet i zgjedhur: s'ka çka të provohet pa lidhje, por as s'duhet zgjedhur sërish.
      prekja.gabim();
      setPritet({ skedari, perpjekja, kohe: false });
      return;
    }
    ngarkimi.current = true;
    setNgarkohet(true);
    try {
      const cv = await meKohe(
        ngarkoCV({
          uri: skedari.uri,
          name: skedari.name,
          size: skedari.size ?? null,
          mimeType: skedari.mimeType ?? null,
        }, perpjekja),
        KOHA_E_NGARKIMIT,
        VONON.ngarkimi,
      );
      setPritet(null);
      if (aktiv.current !== fokusi) return;
      prekja.sukses();
      njofto("CV-ja u ngarkua", "sukses");
      router.push({ pathname: "/cv/analiza", params: { id: cv.id } });
    } catch (e) {
      if (e instanceof GabimISkedarit) {
        if (aktiv.current === fokusi) refuzoSkedarin(e.message);
        return;
      }
      if (aktiv.current === fokusi) prekja.gabim();
      if (eshteGabimRrjeti(e)) setPritet({ skedari, perpjekja, kohe: false });
      else if (eshteGabimKohe(e)) setPritet({ skedari, perpjekja, kohe: true });
      else if (aktiv.current === fokusi) njofto(e instanceof Error ? e.message : "Ngarkimi i CV-së dështoi.", "gabim");
    } finally {
      ngarkimi.current = false;
      setNgarkohet(false);
    }
  }

  function provoNgarkimin() {
    if (!pritet || ngarkohet) return;
    if (!kaInternet) {
      prekja.gabim();
      njofto(paInternet("s'mund ta ngarkojmë CV-në tani", false).cfare, "info");
      return;
    }
    void ngarkoSkedarin(pritet.skedari, pritet.perpjekja);
  }

  const [duke_fshire, setDukeFshire] = useState<string | null>(null);

  async function fshije(versioni: CvRresht) {
    setDukeFshire(versioni.id);
    try {
      await meKohe(fshiCV(versioni.id), KOHA_E_NGARKIMIT, VONON.pergjithshme);
      prekja.sukses();
      njofto("CV-ja u fshi", "sukses");
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "CV-ja s'u fshi. Provo përsëri.", "gabim");
    } finally {
      setDukeFshire(null);
      lexo();
    }
  }

  function pyetPerFshirje(versioni: CvRresht) {
    if (duke_fshire) return;
    prekja.lehte();
    if (!kaInternet) {
      njofto(paInternet("CV-ja s'mund të fshihet tani", false).cfare, "gabim");
      return;
    }
    Alert.alert(
      `Ta fshijmë CV-në v${versioni.versioni}?`,
      "Fshihen skedari dhe analiza e tij. Rezultatet e “A jam gati?” dhe intervistat mbeten. Kjo s'kthehet mbrapsht.",
      [
        { text: "Anulo", style: "cancel" },
        { text: "Fshije", style: "destructive", onPress: () => fshije(versioni) },
      ],
    );
  }

  const eFundit = teDhenat?.eFundit ?? null;

  return (
    <Faqja rifresko={lexo}>
      {teDhenat && (
        <ShiritiPaInternet teksti={paInternet("po t'i shfaqim CV-të që i pe herën e fundit").cfare} />
      )}
      <View style={styles.kreu}>
        <Titulli>CV-ja ime</Titulli>
        <T zbehur>Dy rrugë të barabarta: ngarko PDF-në, ose ndërto një CV me 5 pyetje. Pastaj të themi çka është mirë dhe çka përmirësohet.</T>
      </View>

      <Prekshme
        onPress={zgjidhPDF}
        disabled={ngarkohet}
        accessibilityRole="button"
        accessibilityLabel="Ngarko CV-në si PDF, deri në 5 MB"
        accessibilityState={{ busy: ngarkohet }}
        // Dy rrugë me peshë të njëjtë (UX #2, bordi 03): shumë njerëz s'kanë PDF në telefon.
        style={[styles.veprimi, styles.veprimiSekondar, { backgroundColor: t.karta, borderColor: t.vija, opacity: ngarkohet ? 0.7 : 1 }]}
      >
        {ngarkohet ? (
          <ActivityIndicator color={t.teksti} />
        ) : (
          <Ikona emri={IKONAT.dokumenti} madhesia={24} ngjyra={t.teksti} />
        )}
        <View style={styles.veprimiTeksti}>
          <T pesha="trashe">{ngarkohet ? "Duke ngarkuar…" : "Kam CV · Ngarko PDF-në"}</T>
          <T madhesia={13} zbehur>
            PDF, deri në 5 MB
          </T>
        </View>
        {!ngarkohet && <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />}
      </Prekshme>

      <Prekshme
        onPress={() => router.push("/cv/ndertoje")}
        accessibilityRole="button"
        accessibilityLabel="S'kam CV. Ndërto një me 5 pyetje, rreth 3 minuta."
        style={[styles.veprimi, styles.veprimiSekondar, { backgroundColor: t.karta, borderColor: t.vija }]}
      >
        <Ikona emri={IKONAT.plus} madhesia={24} ngjyra={t.teksti} />
        <View style={styles.veprimiTeksti}>
          <T pesha="trashe">S&apos;kam CV · Ndërto një</T>
          <T madhesia={13} zbehur>
            5 pyetje, rreth 3 minuta
          </T>
        </View>
        <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
      </Prekshme>

      <View style={styles.privatesia}>
        <Ikona emri={IKONAT.kycja} madhesia={14} ngjyra={t.zbehur} />
        <T madhesia={12} zbehur>
          CV-ja jote shihet vetëm nga ti.
        </T>
      </View>

      {gabimiSkedarit ? (
        <Karta style={styles.gabimi}>
          <T pesha="trashe">Ky skedar s&apos;u ngarkua</T>
          <T zbehur madhesia={13} accessibilityLiveRegion="polite">
            {gabimiSkedarit}
          </T>
          <View style={styles.butonatEGabimit}>
            <Prekshme
              onPress={zgjidhPDF}
              disabled={ngarkohet}
              accessibilityRole="button"
              accessibilityLabel="Zgjidh një PDF tjetër"
              style={[styles.butoniIVogel, { backgroundColor: t.teksti }]}
            >
              <T pesha="trashe" madhesia={14} ngjyra={t.sfondi}>
                Zgjidh një PDF
              </T>
            </Prekshme>
            <Prekshme
              onPress={() => router.push("/cv/ndertoje")}
              accessibilityRole="button"
              accessibilityLabel="Ndërto CV-në me 5 pyetje"
              style={[styles.butoniIVogel, styles.butoniDyte, { borderColor: t.vija }]}
            >
              <T pesha="trashe" madhesia={14}>
                Ndërto me 5 pyetje
              </T>
            </Prekshme>
          </View>
        </Karta>
      ) : null}

      {pritet ? (
        <Karta style={styles.gabimi}>
          <T pesha="trashe">{pritet.kohe ? VONON.titulli : "Pa internet"}</T>
          <T zbehur madhesia={13} accessibilityLiveRegion="polite">
            {pritet.kohe
              ? `${VONON.ngarkimi} ${VONON.bere}`
              : tekstiIPlote(paInternet(`"${pritet.skedari.name}" mbetet i zgjedhur`, false))}
          </T>
          <Prekshme
            onPress={provoNgarkimin}
            disabled={ngarkohet}
            accessibilityRole="button"
            accessibilityLabel="Provo përsëri ngarkimin e CV-së"
            style={[styles.butoniIVogel, { backgroundColor: t.teksti }]}
          >
            <T pesha="trashe" madhesia={14} ngjyra={t.sfondi}>
              Provo përsëri
            </T>
          </Prekshme>
        </Karta>
      ) : null}

      {gabimi && teDhenat === null ? (
        <Karta style={styles.gabimi}>
          <T pesha="trashe">
            {eshteGabimRrjeti(gabimi) ? "Pa internet" : eshteGabimKohe(gabimi) ? VONON.titulli : "S'u lexuan CV-të e tua"}
          </T>
          <T zbehur madhesia={13}>
            {eshteGabimRrjeti(gabimi)
              ? tekstiIPlote(paInternet("s'kemi ende CV të ruajtura për t'i shfaqur"))
              : eshteGabimKohe(gabimi)
                ? `${gabimi} ${VONON.bere}`
                : gabimi}
          </T>
          <Prekshme
            onPress={() => {
              setGabimi(null);
              lexo();
            }}
            accessibilityRole="button"
            accessibilityLabel="Provo përsëri leximin e CV-ve"
            style={[styles.butoniIVogel, { backgroundColor: t.teksti }]}
          >
            <T pesha="trashe" madhesia={14} ngjyra={t.sfondi}>
              Provo përsëri
            </T>
          </Prekshme>
        </Karta>
      ) : null}

      {eFundit && (
        <View style={styles.seksioni}>
          <T pesha="trashe" madhesia={19}>
            Analiza e fundit
          </T>
          <Prekshme
            onPress={() => router.push({ pathname: "/cv/analiza", params: { id: eFundit.cv.id } })}
            accessibilityRole="button"
            accessibilityLabel={`Analiza e fundit, nota ${eFundit.analiza.nota} nga 100. Hape.`}
          >
            <Karta style={styles.kartaAnalizes}>
              <View style={styles.rreshti}>
                <View style={styles.flex}>
                  <T pesha="trashe" numberOfLines={1}>
                    {eFundit.cv.emri_skedarit ?? "CV-ja ime"}
                  </T>
                  <T madhesia={12} zbehur>
                    Versioni v{eFundit.cv.versioni}
                  </T>
                </View>
                <T pesha="trashe" madhesia={28} ngjyra={t.theksi} maxFontSizeMultiplier={1.2}>
                  {eFundit.analiza.nota}
                  <T zbehur madhesia={14}>
                    /100
                  </T>
                </T>
              </View>
              <T madhesia={13} zbehur>
                {eFundit.analiza.permbledhja}
              </T>
              <T pesha="gjysme" madhesia={12} zbehur>
                {eFundit.analiza.sugjerimet?.length
                  ? `${eFundit.analiza.sugjerimet.length} sugjerime për CV-në, me një prekje →`
                  : "Shiko analizën →"}
              </T>
            </Karta>
          </Prekshme>
        </View>
      )}

      <View style={styles.seksioni}>
        <View style={styles.rreshti}>
          <T pesha="trashe" madhesia={19} style={styles.flex}>
            Versionet e CV-së
          </T>
          {teDhenat && <Chip teksti={`${teDhenat.versionet.length} gjithsej`} />}
        </View>

        {teDhenat === null ? (
          gabimi ? null : (
            <Pulsi>
              <View style={styles.skeletet} accessibilityLabel="Po ngarkohen versionet">
                {[0, 1].map((i) => (
                  <Karta key={i} style={styles.kartaVersionit}>
                    <Vije gjeresia="55%" />
                    <Vije gjeresia="30%" lartesia={10} />
                  </Karta>
                ))}
              </View>
            </Pulsi>
          )
        ) : teDhenat.versionet.length === 0 ? (
          <Karta>
            <T zbehur madhesia={13}>
              Ende s&apos;ke asnjë CV. Ngarko PDF-në tënde ose ndërtoje me AI më lart.
            </T>
          </Karta>
        ) : (
          teDhenat.versionet.map((versioni) => {
            const ngarkuar = versioni.burimi === "ngarkuar";
            const permbajtja = (
              <Karta style={styles.kartaVersionit}>
                <View style={styles.rreshti}>
                  <Ikona emri={IKONAT.dokumenti} madhesia={21} ngjyra={t.zbehur} />
                  <View style={styles.flex}>
                    <T pesha="gjysme" numberOfLines={1}>
                      v{versioni.versioni} · {versioni.emri_skedarit ?? "CV e krijuar me AI"}
                    </T>
                    <T madhesia={12} zbehur>
                      {ngarkuar ? (versioni.nota === null ? "E ngarkuar · pa analizë" : "E ngarkuar") : "E krijuar"}
                    </T>
                  </View>
                  {versioni.nota !== null && <Chip teksti={`${versioni.nota}/100`} />}
                </View>
              </Karta>
            );
            // Versioni i ngarkuar hap analizën e vet (ose e nis, nëse s'është analizuar ende);
            // versioni i krijuar me AI hap dokumentin e vet.
            return (
              <View key={versioni.id} style={styles.rreshtiVersionit}>
                <Prekshme
                  onPress={() =>
                    ngarkuar
                      ? router.push({ pathname: "/cv/analiza", params: { id: versioni.id } })
                      : router.push({ pathname: "/cv/dokumenti", params: { id: versioni.id } })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Versioni ${versioni.versioni}. ${
                    ngarkuar ? (versioni.nota === null ? "Analizoje" : "Shiko analizën") : "Hap CV-në"
                  }`}
                  style={styles.flex}
                >
                  {permbajtja}
                </Prekshme>
                <Prekshme
                  onPress={() => pyetPerFshirje(versioni)}
                  disabled={duke_fshire !== null}
                  accessibilityRole="button"
                  accessibilityLabel={`Fshije versionin ${versioni.versioni} të CV-së`}
                  accessibilityState={{ busy: duke_fshire === versioni.id }}
                  style={styles.fshije}
                >
                  {duke_fshire === versioni.id ? (
                    <ActivityIndicator color={t.keq} />
                  ) : (
                    <Ikona emri={IKONAT.kosha} madhesia={18} ngjyra={t.zbehur} />
                  )}
                </Prekshme>
              </View>
            );
          })
        )}
      </View>
    </Faqja>
  );
}

const styles = StyleSheet.create({
  kreu: { gap: 8, marginBottom: 14 },
  veprimi: {
    minHeight: 78,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 10,
  },
  veprimiSekondar: { borderWidth: StyleSheet.hairlineWidth },
  veprimiTeksti: { flex: 1, gap: 4 },
  privatesia: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 2 },
  seksioni: { gap: 12, marginTop: 22 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12 },
  flex: { flex: 1 },
  kartaAnalizes: { gap: 10 },
  kartaVersionit: { paddingVertical: 13, gap: 8 },
  rreshtiVersionit: { flexDirection: "row", alignItems: "center", gap: 6 },
  fshije: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  skeletet: { gap: 10 },
  gabimi: { gap: 8, marginTop: 18 },
  butonatEGabimit: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  butoniDyte: { borderWidth: StyleSheet.hairlineWidth },
  butoniIVogel: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingVertical: 11,
    paddingHorizontal: 20,
    minHeight: 44,
    justifyContent: "center",
    marginTop: 4,
  },
});
