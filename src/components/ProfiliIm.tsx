// Profili (bordi, ekrani 18): kush je, lloji i llogarisë, dhe "Dil". Për kërkuesin edhe ⭐ të ruajturat:
// lista private që e kthen RLS-i, pa asnjë filtër në kod (dëshmia e J6 "secili sheh të vetat").
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import ButoniDil from "@/components/ButoniDil";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { IKONAT, Ikona, Karta, T, Titulli } from "@/components/ui";
import { EMRAT_E_GJUHEVE, EMRAT_E_LLOJEVE, EMRAT_E_ROLEVE } from "@/lib/hyrja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

type EmriIkones = { ios: string; android: string };

/** Rresht i listës (stili iOS): sfondi ndryshon kur prekesh, pa zmadhim. */
function RreshtiLista({
  ikona,
  titulli,
  nentitulli,
  kufi = false,
  onPress,
}: {
  ikona: EmriIkones;
  titulli: string;
  nentitulli?: string;
  kufi?: boolean;
  onPress: () => void;
}) {
  const t = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={nentitulli ? `${titulli}. ${nentitulli}` : titulli}
      android_ripple={{ color: t.vija }}
      style={({ pressed }) => [
        styles.rreshtiLista,
        { backgroundColor: pressed ? t.karta2 : "transparent" },
        kufi && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth },
      ]}
    >
      <Ikona emri={ikona} madhesia={18} ngjyra={t.theksi} />
      <View style={styles.flex}>
        <T pesha="gjysme" madhesia={15.5}>
          {titulli}
        </T>
        {nentitulli ? (
          <T zbehur madhesia={13}>
            {nentitulli}
          </T>
        ) : null}
      </View>
      <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
    </Pressable>
  );
}

/** Skeleti i listës së ruajtur: i njëjti formë si rreshtat e vërtetë (titulli + kompania, qyteti). */




export default function ProfiliIm() {
  const t = useTema();
  const router = useRouter();
  const { sesioni, profili } = useSesioni();
  const kerkues = profili?.lloji === "kerkues";

  // Lexon të ruajturat; kthen funksionin që e injoron përgjigjen nëse ekrani u largua.


  if (!profili) return null;
  const ikona = profili.lloji === "kerkues" ? IKONAT.personi : profili.lloji === "qender" ? IKONAT.shkolla : IKONAT.canta;

  return (
    // Rrënja është ScrollView me contentInsetAdjustmentBehavior="automatic": kërkuesi e ka titullin e madh të sistemit
    // (Stack-u i tab-it "Profili"), prandaj palos kur rrëshqet përmbajtja. Gradienti rri brenda përmbajtjes.
    <ScrollView
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      contentContainerStyle={styles.faqja}
      contentInsetAdjustmentBehavior="automatic"
    >
      <LinearGradient colors={[t.theksiButë, t.sfondi]} locations={[0, 1]} style={styles.gradienti} pointerEvents="none" />
      <ShiritiPaInternet />
      {/* Punëdhënësi dhe qendra s'kanë kokë të sistemit (tab-at e tyre janë pa Stack): titulli mbetet në faqe. */}
      {!kerkues && <Titulli>Profili</Titulli>}

      <Karta style={styles.koka}>
        <View style={[styles.avatari, { backgroundColor: t.teksti }]}>
          <Ikona emri={ikona} madhesia={26} ngjyra={t.sfondi} />
        </View>
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={17}>
            {profili.emri || "Pa emër"}
          </T>
          <T zbehur madhesia={13.5}>
            {sesioni?.user.email}
          </T>
          <View style={[styles.lloji, { backgroundColor: t.theksiButë }]}>
            <T pesha="gjysme" madhesia={12} ngjyra={t.theksi}>
              {EMRAT_E_LLOJEVE[profili.lloji]}
              {profili.organizata ? ` · ${profili.organizata}` : ""}
            </T>
          </View>
          {/* Roli dhe gjuha: vetëm për kërkuesin (punëdhënësi dhe qendra s'i kanë). */}
          {kerkues && profili.roli_synuar && (
            <T zbehur madhesia={13} style={styles.roli}>
              {EMRAT_E_ROLEVE[profili.roli_synuar].titulli}, intervista në {EMRAT_E_GJUHEVE[profili.gjuha]}
            </T>
          )}
        </View>
      </Karta>

           {kerkues && (
        <Karta style={styles.lista}>
          <View style={styles.listaBrenda}>
            <RreshtiLista
              ikona={IKONAT.dokumenti}
              titulli="CV-ja ime"
              nentitulli="Ngarko, analizo dhe ndërto CV-në"
              onPress={() => router.push("/cv")}
            />
            <RreshtiLista
              kufi
              ikona={IKONAT.mikrofoni}
              titulli="Intervistat e tua"
              nentitulli="Rezultatet dhe ndryshimi i gatishmërisë"
              onPress={() => router.push("/intervista/historiku")}
            />
            <RreshtiLista
              kufi
              ikona={IKONAT.grafiku}
              titulli="Përmbledhja ime"
              nentitulli="Rezultatet e fundit, edhe pa internet"
              onPress={() => router.push("/permbledhja")}
            />
            <RreshtiLista
              kufi
              ikona={IKONAT.personi}
              titulli="Cilësimet"
              nentitulli="Roli, gjuha, dukshmëria te punëdhënësit"
              onPress={() => router.push("/cilesimet")}
            />
            <RreshtiLista
              kufi
              ikona={IKONAT.ylli}
              titulli="Punët e ruajtura"
              nentitulli="Shiko punët që ke ruajtur"
              onPress={() => router.push("/pune/ruajtura")}
            />
          </View>
        </Karta>
      )}

      <ButoniDil />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3 },
  koka: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatari: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  lloji: { alignSelf: "flex-start", borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3, marginTop: 4 },
  roli: { marginTop: 2 },
  faqja: { padding: 18, gap: 12, paddingBottom: 120 },
  gradienti: { position: "absolute", left: 0, right: 0, top: 0, height: 320 },
  lista: { padding: 0 },
  listaBrenda: { borderRadius: 22, overflow: "hidden" },
  rreshtiLista: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56 },



});
