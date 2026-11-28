// Fjalëkalim i ri (UX #1): hapet nga linku i email-it "Harrove fjalëkalimin?". Linku sjell sesionin e rivendosjes
// (tokenat ose kodi); këtu vendoset fjalëkalimi i ri me updateUser. Pa sesion: linku ka skaduar, kërko një tjetër.
import * as Linking from "expo-linking";
import { useRouter, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type TextInputInstance } from "react-native";
import Animated from "react-native-reanimated";

import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { Pulsi, Vije } from "@/components/Skeleti";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { hapSesioninNgaLinku, vendosFjalekaliminERi } from "@/lib/hyrja";
import { useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { useTema } from "@/lib/tema";

const IKONA_SHFAQ = { ios: "eye", android: "visibility" } as const;
const IKONA_FSHIH = { ios: "eye.slash", android: "visibility_off" } as const;

type Gjendja = { lloji: "po_hapet" } | { lloji: "forma" } | { lloji: "gabim"; mesazhi: string };

export default function FjalekalimiIRi() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const url = Linking.useURL();
  const { stili, dridhu } = useDridhja();
  const perseritRef = useRef<TextInputInstance>(null);
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: "po_hapet" });
  const [fjalekalimi, setFjalekalimi] = useState("");
  const [perserit, setPerserit] = useState("");
  const [shfaq, setShfaq] = useState(false);
  const [provoi, setProvoi] = useState(false);
  const [duke_punuar, setDukePunuar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  // Sesioni i rivendosjes nga linku (një herë për çdo URL).
  useEffect(() => {
    let aktiv = true;
    let ora: ReturnType<typeof setTimeout> | null = null;
    hapSesioninNgaLinku(url)
      .then((ka) => {
        if (!aktiv) return;
        if (ka) return setGjendja({ lloji: "forma" });
        const skadoi = () => setGjendja({ lloji: "gabim", mesazhi: "Linku ka skaduar ose është përdorur. Kërko një link të ri te hyrja." });
        // useURL e jep linkun pak më vonë: pa të, pritet pak para se të thuhet "skadoi".
        if (url) skadoi();
        else ora = setTimeout(() => aktiv && skadoi(), 3000);
      })
      .catch((e: unknown) => {
        if (aktiv) setGjendja({ lloji: "gabim", mesazhi: e instanceof Error ? e.message : "Linku s'u hap. Kërko një link të ri." });
      });
    return () => {
      aktiv = false;
      if (ora) clearTimeout(ora);
    };
  }, [url]);

  const mungon = { fjalekalimi: fjalekalimi.length < 6, perserit: perserit !== fjalekalimi };
  const valide = !mungon.fjalekalimi && !mungon.perserit;

  async function ruaj() {
    if (duke_punuar) return;
    if (!valide) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setDukePunuar(true);
    setGabimi(null);
    try {
      await vendosFjalekaliminERi(fjalekalimi);
      prekja.sukses();
      njofto("Fjalëkalimi u ndryshua", "sukses");
      router.replace("/" as Href);
    } catch (e) {
      prekja.gabim();
      setGabimi(e instanceof Error ? e.message : "Diçka shkoi keq. Provo përsëri.");
      setDukePunuar(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.faqja} keyboardShouldPersistTaps="handled">
        <T pesha="trashe" madhesia={26} accessibilityRole="header">
          Fjalëkalim i ri
        </T>

        {gjendja.lloji === "po_hapet" && (
          <Pulsi>
            <View style={styles.skeleti} accessibilityLabel="Po hapet linku">
              <Vije gjeresia="60%" lartesia={14} />
              <Vije gjeresia="100%" lartesia={48} rrezja={16} />
              <Vije gjeresia="100%" lartesia={48} rrezja={16} />
            </View>
          </Pulsi>
        )}

        {gjendja.lloji === "gabim" && (
          <Karta style={styles.karta}>
            <T madhesia={15} accessibilityLiveRegion="polite">
              {gjendja.mesazhi}
            </T>
            <ButoniKryesor teksti="Te hyrja" onPress={() => router.replace("/hyrja" as Href)} />
          </Karta>
        )}

        {gjendja.lloji === "forma" && (
          <>
            <T zbehur madhesia={14}>
              Zgjidh një fjalëkalim me të paktën 6 shkronja. Pas ruajtjes je brenda llogarisë.
            </T>
            <Etiketa>Fjalëkalimi i ri</Etiketa>
            <View style={styles.fushaMeSy}>
              <Fusha
                value={fjalekalimi}
                onChangeText={setFjalekalimi}
                placeholder="Të paktën 6 shkronja"
                secureTextEntry={!shfaq}
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                editable={!duke_punuar}
                gabim={provoi && mungon.fjalekalimi}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => perseritRef.current?.focus()}
                style={styles.fushaPerSyrin}
              />
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel={shfaq ? "Fshih fjalëkalimin" : "Shfaq fjalëkalimin"}
                accessibilityState={{ selected: shfaq }}
                shkalla={0.9}
                onPress={() => {
                  prekja.zgjedhje();
                  setShfaq((v) => !v);
                }}
                style={styles.syri}
              >
                <Ikona emri={shfaq ? IKONA_FSHIH : IKONA_SHFAQ} madhesia={20} ngjyra={t.zbehur} />
              </Prekshme>
            </View>
            <Udhezimi shfaq={provoi && mungon.fjalekalimi}>Fjalëkalimi duhet të ketë të paktën 6 shkronja.</Udhezimi>

            <Etiketa>Përsërite</Etiketa>
            <Fusha
              ref={perseritRef}
              value={perserit}
              onChangeText={setPerserit}
              placeholder="I njëjti fjalëkalim"
              secureTextEntry={!shfaq}
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              editable={!duke_punuar}
              gabim={provoi && mungon.perserit}
              returnKeyType="done"
              onSubmitEditing={ruaj}
            />
            <Udhezimi shfaq={provoi && mungon.perserit}>Dy fjalëkalimet s&apos;janë njësoj.</Udhezimi>

            {gabimi && (
              <View style={[styles.gabimi, { backgroundColor: t.karta }]} accessibilityLiveRegion="polite">
                <Ikona emri={IKONAT.alarm} madhesia={18} ngjyra={t.keq} />
                <T madhesia={14} ngjyra={t.keq} style={styles.flex}>
                  {gabimi}
                </T>
              </View>
            )}

            <Animated.View style={stili}>
              <ButoniKryesor teksti="Ruaj fjalëkalimin" onPress={ruaj} duke_punuar={duke_punuar} joValid={!valide} />
            </Animated.View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { padding: 22, paddingTop: 56, gap: 8, paddingBottom: 60 },
  skeleti: { gap: 12, marginTop: 12 },
  karta: { gap: 12, marginTop: 8 },
  fushaMeSy: { justifyContent: "center" },
  fushaPerSyrin: { paddingRight: 52 },
  syri: { position: "absolute", right: 4, minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  gabimi: { flexDirection: "row", gap: 8, alignItems: "center", borderRadius: 14, padding: 12, marginTop: 12 },
});
