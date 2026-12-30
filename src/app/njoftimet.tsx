// Njoftimet (zilja lart djathtas, Genti 29.11; pamja sipas bordit 19 `.notif`): punë të reja, ftesa dhe mesazhe, të grupuara
// Sot / Më herët; të palexuarat me pllakë të errët. Prekja e
// një rreshti e shënon të lexuar dhe hap ku të çon. Vetëm kërkuesi (roja te _layout.tsx).
import { Stack, useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, RefreshControl, SectionList, StyleSheet, View } from "react-native";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import { Butoni, ChipFiltri, Ikona, Karta, T } from "@/components/ui";
import { rifreskoNjoftimetEPalexuara, useNjoftimetEPalexuara, zeroNjoftimetEPalexuara } from "@/components/njoftimet/useNjoftimetEPalexuara";
import {
  EMRAT_E_LLOJEVE,
  grupoSipasDites,
  IKONAT_E_NJOFTIMEVE,
  kohaENjoftimit,
  listoNjoftimet,
  shenjoTeLexuara,
  type Njoftimi,
} from "@/lib/njoftimet";
import { paInternet } from "@/lib/mesazhet";
import { prekja } from "@/lib/prekja";
import { KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { HAPESIRA, RREZJA, useTema } from "@/lib/tema";

export default function Njoftimet() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const [lista, setLista] = useState<Njoftimi[] | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [rifreskim, setRifreskim] = useState(false);
  const [vetemPaLexuar, setVetemPaLexuar] = useState(false);
  const tePalexuara = useNjoftimetEPalexuara();
  const leximi = useRef(0);
  const poShenon = useRef(false);

  const lexo = useCallback(async () => {
    const radha = ++leximi.current;
    try {
      const njoftimet = await meKohe(listoNjoftimet(vetemPaLexuar), KOHA_E_LEXIMIT);
      if (radha !== leximi.current) return;
      setLista(njoftimet);
      setGabimi(null);
    } catch (e) {
      if (radha === leximi.current) setGabimi(e instanceof Error ? e.message : "S'u lexuan njoftimet. Provo sërish.");
    }
  }, [vetemPaLexuar]);

  useFocusEffect(
    useCallback(() => {
      void lexo();
    }, [lexo]),
  );
  // Interneti u kthye: rilexon vetë.
  useRrjeti(() => {
    void lexo();
    rifreskoNjoftimetEPalexuara();
  });

  const kaTePalexuara = tePalexuara > 0 || !!lista?.some((n) => !n.lexuar);

  async function shenjoTeGjitha() {
    if (poShenon.current) return;
    poShenon.current = true;
    const para = lista;
    const radha = ++leximi.current;
    prekja.zgjedhje();
    setLista((l) => l?.map((n) => ({ ...n, lexuar: true })) ?? l);
    zeroNjoftimetEPalexuara();
    try {
      await meKohe(shenjoTeLexuara(), KOHA_E_LEXIMIT);
    } catch (e) {
      if (radha === leximi.current) setLista(para);
      njofto(e instanceof Error ? e.message : "S'u shënuan si të lexuara.", "gabim");
    } finally {
      poShenon.current = false;
      rifreskoNjoftimetEPalexuara();
    }
  }

  function hap(n: Njoftimi) {
    prekja.zgjedhje();
    if (!n.lexuar) {
      setLista((l) => l?.map((x) => (x.id === n.id ? { ...x, lexuar: true } : x)) ?? l);
      // Në sfond: nëse dështon, njoftimi del sërish i palexuar herën tjetër; s'e ndalim hapjen.
      shenjoTeLexuara([n.id])
        .then(rifreskoNjoftimetEPalexuara)
        .catch(() => {});
    }
    if (n.lidhja) router.push(n.lidhja as Href);
  }

  const tani = new Date();
  const dukshme = vetemPaLexuar ? lista?.filter((n) => !n.lexuar) : lista;
  const seksionet = dukshme ? grupoSipasDites(dukshme, tani).map((g) => ({ title: g.titulli, data: g.njoftimet })) : [];

  return (
    <>
      <Stack.Screen
        options={{
          title: "Njoftimet",
          // undefined kur s'ka të palexuara: në iOS 26 një buton që kthen null lë kapsulë bosh.
          headerRight: kaTePalexuara
            ? () => (
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel="Shëno të gjitha si të lexuara"
                hitSlop={8}
                onPress={shenjoTeGjitha}
                style={styles.butoniKokes}
              >
                <T pesha="gjysme" madhesia={15}>
                  Shëno të lexuara
                </T>
              </Prekshme>
              )
            : undefined,
        }}
      />
      <SectionList
        style={{ backgroundColor: t.sfondi }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.permbajtja}
        sections={seksionet}
        keyExtractor={(n) => n.id}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <>
          {lista !== null && <ShiritiPaInternet teksti={paInternet("po t'i shfaqim njoftimet që i pe herën e fundit").cfare} />}
          <View style={styles.filtrat}>
            {(
              [
                [false, "Të gjitha"],
                [true, "Të palexuarat"],
              ] as const
            ).map(([vlera, teksti]) => (
              <ChipFiltri
                key={teksti}
                teksti={teksti}
                aktiv={vetemPaLexuar === vlera}
                numri={vlera ? tePalexuara : undefined}
                onPress={() => {
                  if (vetemPaLexuar === vlera) return;
                  prekja.zgjedhje();
                  leximi.current++;
                  setLista(null);
                  setGabimi(null);
                  setVetemPaLexuar(vlera);
                }}
              />
            ))}
          </View>
          </>
        }
        refreshControl={
          <RefreshControl
            refreshing={rifreskim}
            onRefresh={async () => {
              setRifreskim(true);
              await lexo();
              rifreskoNjoftimetEPalexuara();
              setRifreskim(false);
            }}
          />
        }
        renderSectionHeader={({ section }) => (
          <T pesha="trashe" madhesia={15} zbehur accessibilityRole="header" style={styles.koka}>
            {section.title}
          </T>
        )}
        renderItem={({ item: n, index, section }) => (
          <Rreshti n={n} tani={tani} iPari={index === 0} iFundit={index === section.data.length - 1} onPress={() => hap(n)} />
        )}
        ListEmptyComponent={
          lista === null && !gabimi ? (
            <Pulsi>
              <View accessibilityLabel="Po lexohen njoftimet" style={styles.skeletet}>
                {[0, 1, 2, 3].map((i) => (
                  <View key={i} style={styles.skeleti}>
                    <View style={[styles.pllaka, { backgroundColor: t.karta2 }]} />
                    <View style={styles.flex}>
                      <Vije gjeresia="55%" lartesia={15} />
                      <Vije gjeresia="85%" lartesia={12} />
                    </View>
                  </View>
                ))}
              </View>
            </Pulsi>
          ) : gabimi ? (
            <Karta style={styles.bosh}>
              <T pesha="trashe" madhesia={16}>
                S&apos;u lexuan njoftimet
              </T>
              <T zbehur madhesia={14}>
                {gabimi}
              </T>
              <Butoni teksti="Provo sërish" onPress={lexo} style={styles.butoni} />
            </Karta>
          ) : (
            <Karta style={styles.bosh}>
              <Ikona emri={{ ios: "bell", android: "notifications_none" }} madhesia={26} ngjyra={t.teksti} />
              <T pesha="trashe" madhesia={16}>
                {vetemPaLexuar ? "S’ke njoftime të palexuara" : "S’ke njoftime ende"}
              </T>
              <T zbehur madhesia={14}>
                Këtu të njoftojmë për punë të reja për ty, afatet e punëve që ruajte dhe kur një kompani të fton ose të shkruan.
              </T>
            </Karta>
          )
        }
      />
    </>
  );
}

function Rreshti({ n, tani, iPari, iFundit, onPress }: { n: Njoftimi; tani: Date; iPari: boolean; iFundit: boolean; onPress: () => void }) {
  const t = useTema();
  const koha = kohaENjoftimit(n.krijuar_me, tani);
  return (
    // Rresht liste (AGENTS.md, "Motion"): prekja ndez sfondin karta2, pa shkallëzim.
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${n.lexuar ? "" : "I palexuar. "}${EMRAT_E_LLOJEVE[n.lloji]}: ${n.titulli}. ${n.teksti} ${koha}`}
      accessibilityHint={n.lidhja ? "E hap" : undefined}
      onPress={onPress}
      android_ripple={{ color: t.karta2 }}
      style={({ pressed }) => [
        styles.rreshti,
        { backgroundColor: pressed ? t.karta2 : t.karta, borderColor: t.vija },
        iPari && styles.iPari,
        iFundit && styles.iFundit,
        !iFundit && { borderBottomWidth: StyleSheet.hairlineWidth },
      ]}
    >
      <View style={[styles.pllaka, { backgroundColor: n.lexuar ? t.karta2 : t.teksti }]}>
        <Ikona emri={IKONAT_E_NJOFTIMEVE[n.lloji]} madhesia={18} ngjyra={n.lexuar ? t.teksti : t.sfondi} />
      </View>
      <View style={styles.flex}>
        <View style={styles.rreshtiITitullit}>
          <T pesha={n.lexuar ? "gjysme" : "trashe"} madhesia={15} numberOfLines={2} style={styles.flex}>
            {n.titulli}
          </T>
          <T zbehur madhesia={12.5}>
            {koha}
          </T>
        </View>
        {!!n.teksti && (
          <T zbehur madhesia={14.5} numberOfLines={2} style={styles.teksti}>
            {n.teksti}
          </T>
        )}
      </View>
      {/* I palexuar: pikë e vogël plus teksti i fortë (jo vetëm ngjyra). */}
      {!n.lexuar && <View style={[styles.pika, { backgroundColor: t.teksti }]} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  permbajtja: { padding: HAPESIRA.ekrani, paddingBottom: 48 },
  koka: { marginTop: 16, marginBottom: 8, marginLeft: 4 },
  filtrat: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  teksti: { lineHeight: 20 },
  butoniKokes: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  rreshti: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 64 },
  iPari: { borderTopLeftRadius: RREZJA.karta, borderTopRightRadius: RREZJA.karta },
  iFundit: { borderBottomLeftRadius: RREZJA.karta, borderBottomRightRadius: RREZJA.karta },
  rreshtiITitullit: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  pllaka: { width: 38, height: 38, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  pika: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  skeletet: { gap: 10, marginTop: 14 },
  skeleti: { flexDirection: "row", gap: 12, alignItems: "center" },
  bosh: { gap: 10, alignItems: "flex-start", marginTop: 14 },
  butoni: { alignSelf: "stretch" },
});
