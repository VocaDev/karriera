// "Dosja ime" (bordi 51; Genti, 30.11): dokumentet që të duhen për aplikime, të ruajtura në app dhe gati për t'u ndarë.
// Ngarko (PDF ose foto), lista e grupuar sipas llojit, parapamja, riemërtimi dhe fshirja me konfirmim.
// CV-ja e ngarkuar del si zë "CV" (lexohet nga "CV-ja ime", pa skedar të dyfishtë).
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";
import { ActionSheetIOS, Alert, Platform, StyleSheet, TextInput, View } from "react-native";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import { Butoni, ChipFiltri, Faqja, IKONAT, Ikona, Karta, Lista, Rreshti, T } from "@/components/ui";
import {
  fshiDokumentin,
  lidhjaEPerkohshme,
  listoDokumentet,
  ndajDokumentet,
  ndryshoDokumentin,
  ngarkoDokument,
  type Dokumenti,
  type SkedariIZgjedhur,
} from "@/lib/dokumentet";
import {
  dukePasaporte,
  EMRI_I_LLOJIT,
  gabimiISkedarit,
  grupoSipasLlojit,
  GRUPI_I_LLOJIT,
  LLOJET_E_DOKUMENTEVE,
  madhesiaETekstit,
  PARALAJMERIMI_ID,
  TEKSTI_I_PRIVATESISE,
  titulliNgaEmri,
  type LlojiIDokumentit,
} from "@/lib/dokumentet-logjika";
import { paInternet } from "@/lib/mesazhet";
import { prekja } from "@/lib/prekja";
import { useRrjeti } from "@/lib/rrjeti";
import { SHKALLA_TEKSTIT, gjurma, hijaELehte, useTema } from "@/lib/tema";

const eshteLloj = (v: unknown): v is LlojiIDokumentit =>
  typeof v === "string" && (LLOJET_E_DOKUMENTEVE as readonly string[]).includes(v);

type NeNgarkim = { skedari: SkedariIZgjedhur; lloji: LlojiIDokumentit; titulli: string };

export default function DosjaIme() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const params = useLocalSearchParams<{ lloji?: string }>();
  const llojiIParë: LlojiIDokumentit = eshteLloj(params.lloji) ? params.lloji : "diplome";

  const [lista, setLista] = useState<Dokumenti[] | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [neNgarkim, setNeNgarkim] = useState<NeNgarkim | null>(null);
  const [dukeRuajtur, setDukeRuajtur] = useState(false);
  const [riemerton, setRiemerton] = useState<{ id: string; titulli: string } | null>(null);

  const lexo = useCallback(async () => {
    try {
      setLista(await listoDokumentet());
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : "Dosja s'u lexua.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void lexo();
    }, [lexo]),
  );
  // Interneti u kthye: rilexon vetë.
  useRrjeti(() => {
    void lexo();
  });

  function filloNgarkimin(skedari: SkedariIZgjedhur) {
    const g = gabimiISkedarit(skedari);
    if (g) {
      prekja.gabim();
      njofto(g, "gabim");
      return;
    }
    setNeNgarkim({ skedari, lloji: llojiIParë, titulli: titulliNgaEmri(skedari.name) });
  }

  async function zgjidhDokument() {
    try {
      const r = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (r.canceled || !r.assets[0]) return;
      const a = r.assets[0];
      filloNgarkimin({ uri: a.uri, name: a.name, size: a.size ?? null, mimeType: a.mimeType ?? null });
    } catch {
      prekja.gabim();
      njofto("S'u hap zgjedhja e skedarit.", "gabim");
    }
  }

  async function zgjidhFoto() {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85, exif: false });
      if (r.canceled || !r.assets[0]) return;
      const a = r.assets[0];
      const emri = a.fileName ?? `Foto-${Date.now()}.jpg`;
      filloNgarkimin({ uri: a.uri, name: emri, size: a.fileSize ?? null, mimeType: a.mimeType ?? "image/jpeg" });
    } catch {
      prekja.gabim();
      njofto("S'u hapën fotot.", "gabim");
    }
  }

  async function ruaj() {
    if (!neNgarkim || dukeRuajtur) return;
    setDukeRuajtur(true);
    try {
      await ngarkoDokument(neNgarkim.skedari, neNgarkim.lloji, neNgarkim.titulli);
      prekja.sukses();
      njofto("Dokumenti u ruajt", "sukses");
      setNeNgarkim(null);
      await lexo();
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "Dokumenti s'u ruajt.", "gabim");
    } finally {
      setDukeRuajtur(false);
    }
  }

  async function hape(d: Dokumenti) {
    try {
      await WebBrowser.openBrowserAsync(await lidhjaEPerkohshme(d));
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "Dokumenti s'u hap.", "gabim");
    }
  }

  async function ndaj(d: Dokumenti) {
    try {
      await ndajDokumentet([d]);
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "Dokumenti s'u nda.", "gabim");
    }
  }

  function pyetPerFshirje(d: Dokumenti) {
    Alert.alert(`Ta fshij “${d.titulli}”?`, "Skedari fshihet nga Karriera. Kjo s'kthehet mbrapsht.", [
      { text: "Anulo", style: "cancel" },
      {
        text: "Fshije",
        style: "destructive",
        onPress: async () => {
          try {
            await fshiDokumentin(d);
            prekja.sukses();
            njofto("Dokumenti u fshi", "sukses");
            await lexo();
          } catch (e) {
            prekja.gabim();
            njofto(e instanceof Error ? e.message : "Dokumenti s'u fshi.", "gabim");
          }
        },
      },
    ]);
  }

  async function ruajEmrin() {
    if (!riemerton) return;
    try {
      await ndryshoDokumentin(riemerton.id, { titulli: riemerton.titulli });
      prekja.sukses();
      setRiemerton(null);
      await lexo();
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "Emri s'u ndryshua.", "gabim");
    }
  }

  /** Veprimet e një dokumenti: menyja e sistemit në iPhone, Alert në Android. */
  function veprimet(d: Dokumenti) {
    prekja.zgjedhje();
    const eshteCV = d.bucket === "cv";
    const opsionet: { teksti: string; bej: () => void; fshi?: boolean }[] = eshteCV
      ? [
          { teksti: "Hape", bej: () => void hape(d) },
          { teksti: "Ndaje", bej: () => void ndaj(d) },
          { teksti: "Menaxho te CV-ja ime", bej: () => router.push("/cv") },
        ]
      : [
          { teksti: "Hape", bej: () => void hape(d) },
          { teksti: "Ndaje", bej: () => void ndaj(d) },
          { teksti: "Riemërto", bej: () => setRiemerton({ id: d.id, titulli: d.titulli }) },
          { teksti: "Fshije", bej: () => pyetPerFshirje(d), fshi: true },
        ];
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: d.titulli,
          options: [...opsionet.map((o) => o.teksti), "Anulo"],
          cancelButtonIndex: opsionet.length,
          destructiveButtonIndex: opsionet.findIndex((o) => o.fshi),
        },
        (i) => opsionet[i]?.bej(),
      );
    } else {
      Alert.alert(d.titulli, undefined, [
        ...opsionet.map((o) => ({ text: o.teksti, onPress: o.bej, style: o.fshi ? ("destructive" as const) : ("default" as const) })),
        { text: "Anulo", style: "cancel" as const },
      ]);
    }
  }

  const fundi = neNgarkim ? undefined : (
    <>
      <Butoni teksti="Shto dokument" ikona={IKONAT.plus} onPress={zgjidhDokument} hint="PDF, JPG, PNG ose WebP, deri në 10 MB" />
      <Butoni teksti="Nga fotot" lloji="ghost" onPress={zgjidhFoto} hint="Zgjidh një foto të dokumentit" />
    </>
  );

  const grupet = lista ? grupoSipasLlojit(lista) : [];

  return (
    <Faqja fundi={fundi} me_fusha rifresko={lexo}>
      <Stack.Screen options={{ title: "" }} />
      <View style={styles.koka}>
        <T
          pesha="trashe"
          madhesia={SHKALLA_TEKSTIT.title}
          accessibilityRole="header"
          style={[styles.flex, { letterSpacing: gjurma(SHKALLA_TEKSTIT.title) }]}
        >
          Dosja ime
        </T>
        {lista !== null && (
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            {lista.length} {lista.length === 1 ? "dokument" : "dokumente"}
          </T>
        )}
      </View>
      <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
        Dokumentet që të duhen për aplikime, gati për t&apos;i ndarë kur aplikon.
      </T>

      {neNgarkim && (
        <Karta style={styles.ngarkimi}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline}>
            Ruaje në dosje
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption} numberOfLines={1}>
            {neNgarkim.skedari.name}
            {neNgarkim.skedari.size ? ` · ${madhesiaETekstit(neNgarkim.skedari.size)}` : ""}
          </T>
          {dukePasaporte(neNgarkim.skedari.name) && (
            <View style={[styles.paralajmerimi, { backgroundColor: t.kujdesButë }]} accessibilityRole="alert">
              <Ikona emri={IKONAT.alarm} madhesia={16} ngjyra={t.kujdes} />
              <T madhesia={SHKALLA_TEKSTIT.caption} ngjyra={t.kujdes} style={styles.flex}>
                {PARALAJMERIMI_ID}
              </T>
            </View>
          )}
          <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel}>
            Çfarë dokumenti është?
          </T>
          <View style={styles.chipat}>
            {LLOJET_E_DOKUMENTEVE.filter((l) => l !== "cv").map((l) => (
              <ChipFiltri
                key={l}
                teksti={EMRI_I_LLOJIT[l]}
                aktiv={neNgarkim.lloji === l}
                onPress={() => {
                  prekja.zgjedhje();
                  setNeNgarkim((n) => (n ? { ...n, lloji: l } : n));
                }}
              />
            ))}
          </View>
          <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel}>
            Titulli
          </T>
          <TextInput
            value={neNgarkim.titulli}
            onChangeText={(v) => setNeNgarkim((n) => (n ? { ...n, titulli: v } : n))}
            maxLength={120}
            accessibilityLabel="Titulli i dokumentit"
            placeholder="p.sh. Diploma · Bachelor · UMIB"
            placeholderTextColor={t.zbehur}
            style={[styles.fusha, { backgroundColor: t.sfondi, color: t.teksti, boxShadow: hijaELehte(t) }]}
          />
          <Butoni teksti="Ruaje" onPress={ruaj} duke_punuar={dukeRuajtur} />
          <Butoni teksti="Anulo" lloji="ghost" onPress={() => setNeNgarkim(null)} />
        </Karta>
      )}

      {lista !== null && <ShiritiPaInternet teksti={paInternet("po t'i shfaqim dokumentet që i pe herën e fundit").cfare} />}
      {lista === null && gabimi === null ? (
        <Pulsi>
          <Karta style={styles.skeleti}>
            <Vije gjeresia="60%" lartesia={16} />
            <Vije gjeresia="40%" lartesia={12} />
            <Vije gjeresia="70%" lartesia={16} />
          </Karta>
        </Pulsi>
      ) : gabimi !== null && lista === null ? (
        <Karta style={styles.skeleti}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            Dosja s&apos;u lexua
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            {gabimi}
          </T>
          <Butoni teksti="Provo përsëri" lloji="soft" onPress={() => void lexo()} />
        </Karta>
      ) : grupet.length === 0 ? (
        <Karta style={styles.skeleti}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            Ende s&apos;ke dokumente
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            Shto diplomën, certifikatat ose një letër reference. Kur aplikon, i ke gati te “Përgatit dokumentet”.
          </T>
        </Karta>
      ) : (
        grupet.map((g) => (
          <View key={g.lloji} style={styles.grupi}>
            <T zbehur pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} accessibilityRole="header" style={styles.titulliIGrupit}>
              {GRUPI_I_LLOJIT[g.lloji]}
            </T>
            <Lista>
              {g.dokumentet.map((d, i) =>
                riemerton?.id === d.id ? (
                  <View key={d.id} style={[styles.riemerto, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}>
                    <TextInput
                      value={riemerton.titulli}
                      onChangeText={(v) => setRiemerton((r) => (r ? { ...r, titulli: v } : r))}
                      maxLength={120}
                      autoFocus
                      accessibilityLabel="Emri i ri i dokumentit"
                      onSubmitEditing={() => void ruajEmrin()}
                      style={[styles.fusha, styles.flex, { backgroundColor: t.sfondi, color: t.teksti }]}
                    />
                    <Prekshme accessibilityRole="button" onPress={() => void ruajEmrin()} hitSlop={8} style={styles.butoniIVogel}>
                      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={t.theksiTekst}>
                        Ruaj
                      </T>
                    </Prekshme>
                    <Prekshme accessibilityRole="button" accessibilityLabel="Anulo" onPress={() => setRiemerton(null)} hitSlop={8} style={styles.butoniIVogel}>
                      <Ikona emri={{ ios: "xmark", android: "close" }} madhesia={14} ngjyra={t.zbehur} />
                    </Prekshme>
                  </View>
                ) : (
                  <RreshtiIDokumentit
                    key={d.id}
                    dokumenti={d}
                    ndares={i > 0}
                    hape={() => void hape(d)}
                    veprimet={() => veprimet(d)}
                  />
                ),
              )}
            </Lista>
          </View>
        ))
      )}

      <View style={styles.privatesia}>
        <Ikona emri={IKONAT.kycja} madhesia={13} ngjyra={t.zbehur} />
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.flex}>
          {TEKSTI_I_PRIVATESISE} {PARALAJMERIMI_ID}
        </T>
      </View>
    </Faqja>
  );
}

function RreshtiIDokumentit({
  dokumenti: d,
  ndares,
  hape,
  veprimet,
}: {
  dokumenti: Dokumenti;
  ndares: boolean;
  hape: () => void;
  veprimet: () => void;
}) {
  const t = useTema();
  const data = new Date(d.krijuar_me);
  const dataTekst = Number.isNaN(data.getTime())
    ? ""
    : `${String(data.getDate()).padStart(2, "0")}.${String(data.getMonth() + 1).padStart(2, "0")}`;
  const nen = [
    d.formati.toUpperCase(),
    dataTekst,
    d.bucket === "cv" ? "nga CV-ja ime" : d.madhesia > 0 ? madhesiaETekstit(d.madhesia) : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <View style={styles.rreshtiMeVeprime}>
      <View style={styles.flex}>
        <Rreshti
          ndares={ndares}
          ikona={d.formati === "pdf" ? IKONAT.dokumenti : IKONA_FOTO}
          titulli={d.titulli}
          nentitulli={nen}
          onPress={hape}
          etiketa={`${d.titulli}, ${nen}. Hape`}
        />
      </View>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel={`Veprimet për ${d.titulli}`}
        onPress={veprimet}
        onLongPress={veprimet}
        hitSlop={6}
        style={[styles.me, ndares && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}
      >
        <Ikona emri={IKONA_ME_SHUME} madhesia={20} ngjyra={t.zbehur} />
      </Prekshme>
    </View>
  );
}

const IKONA_FOTO = { ios: "photo", android: "image" } as const;
const IKONA_ME_SHUME = { ios: "ellipsis.circle", android: "more_horiz" } as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  koka: { flexDirection: "row", alignItems: "baseline", gap: 12, marginTop: 4 },
  ngarkimi: { gap: 10 },
  paralajmerimi: { flexDirection: "row", gap: 8, alignItems: "flex-start", borderRadius: 12, padding: 10 },
  chipat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  fusha: { borderRadius: 16, minHeight: 50, paddingHorizontal: 14, fontSize: 16 },
  skeleti: { gap: 10 },
  grupi: { gap: 6 },
  titulliIGrupit: { marginLeft: 16 },
  riemerto: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, minHeight: 56 },
  butoniIVogel: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  rreshtiMeVeprime: { flexDirection: "row", alignItems: "stretch" },
  me: { width: 48, alignItems: "center", justifyContent: "center" },
  privatesia: { flexDirection: "row", gap: 8, alignItems: "flex-start", marginTop: 4 },
});
