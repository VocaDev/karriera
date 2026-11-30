// "Shto certifikatën": fletë e sistemit (AGENTS.md, "Native feel" #2) me X të rrumbullakët.
// Gabimet dalin pas provës së parë, nën fushën përkatëse; butoni dridhet.
import { useRef, useState } from "react";
import { Alert, Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { useDridhja } from "@/lib/levizja";
import { ndryshoCertifikaten, shtoCertifikaten } from "@/lib/meso";
import { KUFIJTE_E_CERTIFIKATES, pastroCertifikaten, type CertifikataHyrje } from "@/lib/meso-logjika";
import { prekja } from "@/lib/prekja";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { VONON } from "@/lib/mesazhet";
import { useTema } from "@/lib/tema";
import { uuidIRi } from "@/lib/uuid";

type Props = {
  hapur: boolean;
  /** Vlerat fillestare (p.sh. nga burimi që sapo u mbarua). */
  fillimi?: Partial<CertifikataHyrje>;
  mbyll: () => void;
  kurShtohet: () => void;
};

export default function FletaECertifikates({ hapur, fillimi, mbyll, kurShtohet }: Props) {
  return (
    <Modal visible={hapur} animationType="slide" presentationStyle="pageSheet" onRequestClose={mbyll}>
      {/* Montohet vetëm kur është hapur: çdo hapje nis me formular të ri dhe me id të re. */}
      {hapur && <Formulari fillimi={fillimi} mbyll={mbyll} kurShtohet={kurShtohet} />}
    </Modal>
  );
}

function Formulari({ fillimi, mbyll, kurShtohet }: Omit<Props, "hapur">) {
  const t = useTema();
  const { stili, dridhu } = useDridhja();
  const kufijte = useSafeAreaInsets();
  const [h, setH] = useState<CertifikataHyrje>({ emri: "", leshuesi: "", data: "", linku: "", ...fillimi });
  const [provuar, setProvuar] = useState(false);
  const [duke_ruajtur, setDukeRuajtur] = useState(false);
  const [gabimiIRuajtjes, setGabimiIRuajtjes] = useState<string | null>(null);
  // E njëjta id te çdo provë e këtij formulari: një provë e dytë s'krijon kopje.
  const [id] = useState(uuidIRi);
  const zene = useRef(false);

  const kontrolli = pastroCertifikaten(h);
  const gabimet = !provuar || kontrolli.ok ? {} : kontrolli.gabimet;
  const ndrysho = (fusha: keyof CertifikataHyrje) => (vlera: string) => setH((p) => ({ ...p, [fusha]: vlera }));

  async function shto(perditeso = false) {
    if (zene.current) return;
    setProvuar(true);
    if (!kontrolli.ok) {
      prekja.gabim();
      dridhu();
      return;
    }
    zene.current = true;
    setDukeRuajtur(true);
    setGabimiIRuajtjes(null);
    try {
      if (perditeso) {
        await meKohe(ndryshoCertifikaten(id, kontrolli.vlera), KOHA_E_LEXIMIT, VONON.pergjithshme);
      } else {
        const rezultati = await meKohe(shtoCertifikaten(id, kontrolli.vlera), KOHA_E_LEXIMIT, VONON.pergjithshme);
        if (rezultati === "perplasje") {
          Alert.alert("Ta përditësosh certifikatën?", "Prova e mëparshme e ruajti certifikatën. Ruaj mbi të me ndryshimet që sapo bëre.", [
            { text: "Anulo", style: "cancel" },
            { text: "Përditëso", onPress: () => void shto(true) },
          ]);
          return;
        }
      }
      prekja.sukses();
      kurShtohet();
    } catch (e) {
      prekja.gabim();
      setGabimiIRuajtjes(e instanceof Error ? e.message : "Certifikata s'u ruajt. Provo përsëri.");
    } finally {
      zene.current = false;
      setDukeRuajtur(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: t.sfondi }}
      // iPhone: fleta e sistemit nis poshtë shiritit të gjendjes; Android: modali e mbulon gjithë ekranin.
      contentContainerStyle={[styles.permbajtja, Platform.OS === "android" && { paddingTop: kufijte.top + 14 }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="interactive"
    >
      <View style={styles.koka}>
        <T pesha="trashe" madhesia={22} accessibilityRole="header" style={styles.flex}>
          Shto certifikatën
        </T>
        <Prekshme accessibilityRole="button" accessibilityLabel="Mbyll" hitSlop={8} shkalla={0.9} onPress={mbyll} style={styles.mbyll}>
          <Ikona emri={IKONAT.mbyll} madhesia={30} ngjyra={t.zbehur} />
        </Prekshme>
      </View>

      <Etiketa>Emri i certifikatës</Etiketa>
      <Fusha
        value={h.emri}
        onChangeText={ndrysho("emri")}
        maxLength={KUFIJTE_E_CERTIFIKATES.emri}
        placeholder="p.sh. Responsive Web Design"
        accessibilityLabel="Emri i certifikatës"
        gabim={!!gabimet.emri}
      />
      <Udhezimi shfaq={!!gabimet.emri}>{gabimet.emri ?? ""}</Udhezimi>

      <Etiketa>Kush e ka lëshuar</Etiketa>
      <Fusha
        value={h.leshuesi}
        onChangeText={ndrysho("leshuesi")}
        maxLength={KUFIJTE_E_CERTIFIKATES.leshuesi}
        placeholder="p.sh. freeCodeCamp"
        accessibilityLabel="Kush e ka lëshuar certifikatën"
        gabim={!!gabimet.leshuesi}
      />
      <Udhezimi shfaq={!!gabimet.leshuesi}>{gabimet.leshuesi ?? ""}</Udhezimi>

      <Etiketa>Data</Etiketa>
      <Fusha
        value={h.data}
        onChangeText={ndrysho("data")}
        maxLength={10}
        placeholder="dd.mm.vvvv"
        keyboardType="numbers-and-punctuation"
        accessibilityLabel="Data e certifikatës, ditë, muaj, vit"
        gabim={!!gabimet.data}
      />
      <Udhezimi shfaq={!!gabimet.data}>{gabimet.data ?? ""}</Udhezimi>

      <Etiketa>Linku (opsional)</Etiketa>
      <Fusha
        value={h.linku}
        onChangeText={ndrysho("linku")}
        maxLength={KUFIJTE_E_CERTIFIKATES.url}
        placeholder="https://…"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Linku i certifikatës, opsional"
        gabim={!!gabimet.linku}
      />
      <Udhezimi shfaq={!!gabimet.linku}>{gabimet.linku ?? ""}</Udhezimi>

      {gabimiIRuajtjes && (
        <T madhesia={13.5} ngjyra={t.keq} accessibilityLiveRegion="polite" style={styles.gabimi}>
          {gabimiIRuajtjes}
        </T>
      )}
      <Animated.View style={stili}>
        <ButoniKryesor teksti="Shto" onPress={() => void shto()} duke_punuar={duke_ruajtur} joValid={!kontrolli.ok} />
      </Animated.View>
      <T zbehur madhesia={12.5} style={styles.shenimi}>
        E sheh vetëm ti. App-i s&apos;e verifikon certifikatën.
      </T>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  permbajtja: { padding: 22, paddingBottom: 48, gap: 6 },
  koka: { flexDirection: "row", alignItems: "center", gap: 12 },
  mbyll: { minWidth: 44, minHeight: 44, alignItems: "flex-end", justifyContent: "center" },
  gabimi: { marginTop: 12 },
  shenimi: { textAlign: "center", marginTop: 6 },
});
