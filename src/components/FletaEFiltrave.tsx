// "Filtro" (Genti, 28.11): fleta e sistemit (pageSheet në iPhone) me filtrat që s'hyjnë në një rresht chip-ash:
// fushat (11; segmenti i listës ka vetëm Të gjitha · SWE · Zyrë, si bordi 09), qyteti, lloji, vetëm të hapurat, burimi,
// vetëm të ruajturat. Ndryshimet vlejnë kur prek "Shfaq n punë". Fushat dhe qytetet (listat e gjata) kanë fushën e tyre të
// kërkimit pa shenja ("prishtine" gjen "Prishtinë"); Lloji dhe Burimi mbeten chip-a.
import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Switch, View } from "react-native";

import FushaEKerkimit from "@/components/FushaEKerkimit";

import { IKONA_E_RUAJTUR } from "@/components/ikonatERuajtjes";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { FILTRI_BOSH, ndryshoKategorine, numriIFiltrave, type BurimiIFiltrit, type FiltriIPuneve } from "@/lib/filtri-punet";
import { EMRAT_E_KATEGORIVE, KATEGORITE, type Kategoria } from "@/lib/kategorite";
import { duhetKerkim, filtroOpsionet } from "@/lib/kerko-opsionet";
import { prekja } from "@/lib/prekja";
import { LLOJET } from "@/lib/profili-detajet-logjika";
import { KOMUNAT_PER_ZGJEDHJE, type Komuna } from "@/lib/qytetet";
import { MIN_PREKJA, useTema } from "@/lib/tema";

const BURIMET: { kodi: BurimiIFiltrit; emri: string }[] = [
  { kodi: "portal", emri: "Portalet (KosovaJob…)" },
  { kodi: "punedhenes", emri: "Punëdhënës në Karriera" },
  { kodi: "imi", emri: "Të shtuara nga unë" },
];

type Props = {
  hapur: boolean;
  filtri: FiltriIPuneve;
  /** Sa punë do të dalin me këtë filtër (për butonin "Shfaq n punë"). */
  numero: (f: FiltriIPuneve) => number;
  mysafir: boolean;
  kurMbyllet: () => void;
  kurZbatohet: (f: FiltriIPuneve) => void;
};

export default function FletaEFiltrave(props: Props) {
  // Përmbajtja montohet vetëm kur fleta hapet: fillon gjithmonë nga filtri aktual.
  return (
    <Modal
      visible={props.hapur}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      onRequestClose={props.kurMbyllet}
    >
      {props.hapur && <Permbajtja {...props} />}
    </Modal>
  );
}

function Permbajtja({ filtri, numero, mysafir, kurMbyllet, kurZbatohet }: Props) {
  const t = useTema();
  const [f, setF] = useState<FiltriIPuneve>(filtri);
  const nderro = <K extends keyof FiltriIPuneve>(k: K, v: FiltriIPuneve[K]) => {
    prekja.zgjedhje();
    setF((x) => ({ ...x, [k]: v }));
  };
  const nderroNeListe = <V,>(lista: readonly V[], v: V): V[] => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);
  const sa = numero(f);

  return (
    // Tastiera s'e mbulon listën as butonin "Shfaq n punë": fleta ngushtohet sa tastiera (iOS; Android e ngushton vetë).
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.faqja, { backgroundColor: t.sfondi }]}
    >
      <View style={[styles.koka, { borderBottomColor: t.vija }]}>
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel="Pastro filtrat"
          onPress={() => {
            prekja.zgjedhje();
            setF(FILTRI_BOSH);
          }}
          style={styles.butoniKokes}
        >
          <T pesha="gjysme" madhesia={15} zbehur={numriIFiltrave(f) === 0 && f.kategorite.length === 0}>
            Pastro
          </T>
        </Prekshme>
        <T pesha="trashe" madhesia={17} accessibilityRole="header">
          Filtro
        </T>
        <Prekshme accessibilityRole="button" accessibilityLabel="Mbyll" onPress={kurMbyllet} style={styles.butoniKokes} shkalla={0.9}>
          <Ikona emri={IKONAT.mbyll} madhesia={28} ngjyra={t.zbehur} />
        </Prekshme>
      </View>

      <ScrollView contentContainerStyle={styles.permbajtja} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Seksioni titulli="Fusha">
          <ListaMeKerkim<Kategoria>
            opsionet={KATEGORITE}
            celesi={(k) => k}
            emri={(k) => EMRAT_E_KATEGORIVE[k]}
            aktiv={(k) => f.kategorite.includes(k)}
            onPress={(k) => nderro("kategorite", ndryshoKategorine(f.kategorite, k))}
            tePara={{ teksti: "Të gjitha", aktiv: f.kategorite.length === 0, onPress: () => nderro("kategorite", []) }}
            placeholder="Kërko kategorinë…"
            etiketa="Kërko kategorinë"
          />
        </Seksioni>

        <Seksioni titulli="Qyteti">
          <ListaMeKerkim<Komuna>
            opsionet={KOMUNAT_PER_ZGJEDHJE}
            celesi={(k) => k.emri}
            emri={(k) => k.emri}
            // Edhe emrat e tjerë: "Pristina" gjen Prishtinën, "Kosovo Polje" gjen Fushë Kosovën.
            tekstet={(k) => [k.emri, ...k.emrat_e_tjere]}
            aktiv={(k) => f.qyteti === k.emri}
            onPress={(k) => nderro("qyteti", f.qyteti === k.emri ? null : k.emri)}
            tePara={{ teksti: "Kudo", aktiv: f.qyteti === null, onPress: () => nderro("qyteti", null) }}
            placeholder="Kërko qytetin…"
            etiketa="Kërko qytetin"
          />
          <T zbehur madhesia={12.5}>Punët nga distanca dhe ato për gjithë Kosovën dalin edhe me një qytet të zgjedhur.</T>
        </Seksioni>

        <Seksioni titulli="Lloji">
          <View style={styles.chipat}>
            {LLOJET.map((l) => (
              <ChipFiltri
                key={l.kodi}
                teksti={l.emri}
                aktiv={f.llojet.includes(l.kodi)}
                onPress={() => nderro("llojet", nderroNeListe(f.llojet, l.kodi))}
              />
            ))}
          </View>
          <T zbehur madhesia={12.5}>Lloji gjendet te titulli dhe orari i shpalljes; shpalljet që s&apos;e thonë s&apos;dalin këtu.</T>
        </Seksioni>

        <Seksioni titulli="Burimi">
          <View style={styles.chipat}>
            {BURIMET.map((b) => (
              <ChipFiltri
                key={b.kodi}
                teksti={b.emri}
                aktiv={f.burimet.includes(b.kodi)}
                onPress={() => nderro("burimet", nderroNeListe(f.burimet, b.kodi))}
              />
            ))}
          </View>
        </Seksioni>

        <View style={[styles.grupi, { backgroundColor: t.karta }]}>
          <RreshtiCelesit
            teksti="Vetëm me afat të hapur"
            vlera={f.vetemTeHapura}
            onChange={(v) => nderro("vetemTeHapura", v)}
          />
          {!mysafir && (
            <RreshtiCelesit
              ikona={IKONA_E_RUAJTUR}
              teksti="Vetëm të ruajturat"
              vlera={f.vetemTeRuajturat}
              onChange={(v) => nderro("vetemTeRuajturat", v)}
              kufi
            />
          )}
        </View>
      </ScrollView>

      <View style={[styles.fundi, { borderTopColor: t.vija, backgroundColor: t.sfondi }]}>
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel={`Shfaq ${sa} punë`}
          onPress={() => {
            prekja.zgjedhje();
            kurZbatohet(f);
          }}
          style={[styles.kryesor, { backgroundColor: t.teksti }]}
        >
          <T pesha="trashe" madhesia={16} ngjyra={t.sfondi}>
            {sa === 0 ? "Asnjë punë me këta filtra" : `Shfaq ${sa} ${sa === 1 ? "punë" : "punë"}`}
          </T>
        </Prekshme>
      </View>
    </KeyboardAvoidingView>
  );
}

/**
 * Chip-at e një grupi; kur grupi ka më shumë se 8 opsione, fusha e kërkimit sipër tyre. Të zgjedhurat mbeten lart gjatë
 * kërkimit, "Të gjitha"/"Kudo" fshihet gjatë kërkimit, dhe pa asnjë përputhje del "S'ka rezultat për …".
 */
function ListaMeKerkim<O>({
  opsionet,
  celesi,
  emri,
  tekstet,
  aktiv,
  onPress,
  tePara,
  placeholder,
  etiketa,
}: {
  opsionet: readonly O[];
  celesi: (o: O) => string;
  emri: (o: O) => string;
  tekstet?: (o: O) => readonly string[];
  aktiv: (o: O) => boolean;
  onPress: (o: O) => void;
  tePara: { teksti: string; aktiv: boolean; onPress: () => void };
  placeholder: string;
  etiketa: string;
}) {
  const [kerkimi, setKerkimi] = useState("");
  const kaKerkim = duhetKerkim(opsionet.length);
  const r = filtroOpsionet(opsionet, kaKerkim ? kerkimi : "", tekstet ?? ((o) => [emri(o)]), aktiv);
  return (
    <View style={styles.seksioni}>
      {kaKerkim && <FushaEKerkimit vlera={kerkimi} onChangeText={setKerkimi} placeholder={placeholder} accessibilityLabel={etiketa} />}
      <View style={styles.chipat}>
        {!r.kerkon && <ChipFiltri teksti={tePara.teksti} aktiv={tePara.aktiv} onPress={tePara.onPress} />}
        {r.lista.map((o) => (
          <ChipFiltri key={celesi(o)} teksti={emri(o)} aktiv={aktiv(o)} onPress={() => onPress(o)} />
        ))}
      </View>
      {r.paRezultat && (
        <T zbehur madhesia={14} accessibilityLiveRegion="polite">
          {`S'ka rezultat për “${kerkimi.trim()}”`}
        </T>
      )}
    </View>
  );
}

function Seksioni({ titulli, children }: { titulli: string; children: React.ReactNode }) {
  return (
    <View style={styles.seksioni}>
      <T pesha="trashe" madhesia={15} accessibilityRole="header">
        {titulli}
      </T>
      {children}
    </View>
  );
}

function ChipFiltri({ teksti, aktiv, onPress }: { teksti: string; aktiv: boolean; onPress: () => void }) {
  const t = useTema();
  return (
    <Prekshme
      accessibilityRole="checkbox"
      accessibilityState={{ checked: aktiv }}
      accessibilityLabel={teksti}
      onPress={onPress}
      style={[styles.chip, aktiv ? { backgroundColor: t.teksti } : { backgroundColor: t.karta, borderColor: t.vija, borderWidth: StyleSheet.hairlineWidth }]}
    >
      <T pesha="gjysme" madhesia={14} ngjyra={aktiv ? t.sfondi : t.teksti}>
        {teksti}
      </T>
    </Prekshme>
  );
}

function RreshtiCelesit({
  teksti,
  vlera,
  onChange,
  ikona,
  kufi = false,
}: {
  teksti: string;
  vlera: boolean;
  onChange: (v: boolean) => void;
  ikona?: { ios: string; android: string };
  kufi?: boolean;
}) {
  const t = useTema();
  return (
    <View style={[styles.rreshti, kufi && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}>
      {ikona && <Ikona emri={ikona} madhesia={17} ngjyra={t.teksti} />}
      <T madhesia={15} style={styles.flex}>
        {teksti}
      </T>
      {/* Çelësi i sistemit, me ngjyrën e sistemit (AGENTS.md #13). */}
      <Switch value={vlera} onValueChange={onChange} accessibilityLabel={teksti} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { flex: 1 },
  koka: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: Platform.OS === "ios" ? 10 : 36,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  butoniKokes: { minWidth: 64, minHeight: 44, justifyContent: "center", alignItems: "center" },
  permbajtja: { padding: 18, gap: 22, paddingBottom: 40 },
  seksioni: { gap: 10 },
  chipat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: MIN_PREKJA, minWidth: MIN_PREKJA, paddingHorizontal: 14, borderRadius: 999, justifyContent: "center" },
  grupi: { borderRadius: 16, overflow: "hidden" },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 16 },
  fundi: { padding: 16, paddingBottom: 30, borderTopWidth: StyleSheet.hairlineWidth },
  kryesor: { minHeight: 52, borderRadius: 999, alignItems: "center", justifyContent: "center" },
});
