// "Filtro" (Genti, 28.11): fleta e sistemit (pageSheet në iPhone) me filtrat që s'hyjnë në një rresht chip-ash:
// fushat (11; segmenti i listës ka vetëm Të gjitha · SWE · Zyrë, si bordi 09), qyteti, lloji, vetëm të hapurat, burimi,
// vetëm të ruajturat. Ndryshimet vlejnë kur prek "Shfaq n punë".
// Zgjedhësit (09.12, bordi 54b–54c): Fusha (11) dhe Qyteti (38) janë rreshta me zgjedhjen aktuale; prekja hap listën si
// faqe brenda fletës ("‹ Filtro"), me kërkimin pa shenja të PR #25 ("prishtine" gjen "Prishtinë"). Lloji dhe Burimi (3–4)
// mbeten chip-a të vegjël. Tastiera s'e mbulon listën as butonin (MbiTastiere, edhe në Android).
import { useState } from "react";
import { Modal, Platform, StyleSheet, Switch, View } from "react-native";

import { IKONA_E_RUAJTUR } from "@/components/ikonatERuajtjes";
import Prekshme from "@/components/Prekshme";
import { MbiTastiere, ScrollMeFusha } from "@/components/Tastiera";
import { IKONAT, Ikona, T } from "@/components/ui";
import { ChipatEZgjedhjes, KokaEFletes, ListaEZgjedhjes, type Opsioni } from "@/components/Zgjedhesi";
import { FILTRI_BOSH, ndryshoKategorine, numriIFiltrave, type BurimiIFiltrit, type FiltriIPuneve } from "@/lib/filtri-punet";
import { EMRAT_E_KATEGORIVE, KATEGORITE, type Kategoria } from "@/lib/kategorite";
import { prekja } from "@/lib/prekja";
import { LLOJET } from "@/lib/profili-detajet-logjika";
import { KOMUNAT_PER_ZGJEDHJE } from "@/lib/qytetet";
import { useTema } from "@/lib/tema";
import { permbledhja } from "@/lib/zgjedhesi";

const OPSIONET_E_FUSHAVE: Opsioni<Kategoria>[] = KATEGORITE.map((k) => ({ vlera: k, emri: EMRAT_E_KATEGORIVE[k] }));
// Edhe emrat e tjerë: "Pristina" gjen Prishtinën, "Kosovo Polje" gjen Fushë Kosovën.
const OPSIONET_E_QYTETEVE: Opsioni<string>[] = KOMUNAT_PER_ZGJEDHJE.map((k) => ({
  vlera: k.emri,
  emri: k.emri,
  tekstet: [k.emri, ...k.emrat_e_tjere],
}));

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

type Faqja = "filtrat" | "fusha" | "qyteti";

function Permbajtja({ filtri, numero, mysafir, kurMbyllet, kurZbatohet }: Props) {
  const t = useTema();
  const [f, setF] = useState<FiltriIPuneve>(filtri);
  const [faqja, setFaqja] = useState<Faqja>("filtrat");
  const nderro = <K extends keyof FiltriIPuneve>(k: K, v: FiltriIPuneve[K]) => {
    prekja.zgjedhje();
    setF((x) => ({ ...x, [k]: v }));
  };
  const sa = numero(f);
  const kthehu = () => setFaqja("filtrat");

  if (faqja === "fusha") {
    return (
      <MbiTastiere style={{ backgroundColor: t.sfondi }}>
        <KokaEFletes titulli="Fusha" majtas={{ teksti: "‹ Filtro", etiketa: "Kthehu te Filtro", onPress: kthehu }} mbyll={kurMbyllet} />
        <ScrollMeFusha contentContainerStyle={styles.permbajtja}>
          <ListaEZgjedhjes<Kategoria>
            opsionet={OPSIONET_E_FUSHAVE}
            zgjedhur={f.kategorite}
            onPrek={(k) => nderro("kategorite", ndryshoKategorine(f.kategorite, k))}
            asnjeTeksti={{ teksti: "Të gjitha", onPress: () => nderro("kategorite", []) }}
            placeholder="Kërko kategorinë…"
            etiketaEKerkimit="Kërko kategorinë"
          />
        </ScrollMeFusha>
        <ButoniShfaq sa={sa} onPress={() => kurZbatohet(f)} />
      </MbiTastiere>
    );
  }

  if (faqja === "qyteti") {
    return (
      <MbiTastiere style={{ backgroundColor: t.sfondi }}>
        <KokaEFletes titulli="Qyteti" majtas={{ teksti: "‹ Filtro", etiketa: "Kthehu te Filtro", onPress: kthehu }} mbyll={kurMbyllet} />
        <ScrollMeFusha contentContainerStyle={styles.permbajtja}>
          <ListaEZgjedhjes<string>
            opsionet={OPSIONET_E_QYTETEVE}
            zgjedhur={f.qyteti === null ? [] : [f.qyteti]}
            njeEVetme
            // Një zgjedhje: prekja e zgjedh dhe kthehet te Filtro (bordi 54c).
            onPrek={(q) => {
              nderro("qyteti", f.qyteti === q ? null : q);
              kthehu();
            }}
            asnjeTeksti={{
              teksti: "Kudo",
              onPress: () => {
                nderro("qyteti", null);
                kthehu();
              },
            }}
            placeholder="Kërko qytetin…"
            etiketaEKerkimit="Kërko qytetin"
          />
          <T zbehur madhesia={12.5}>Punët nga distanca dhe ato për gjithë Kosovën dalin edhe me një qytet të zgjedhur.</T>
        </ScrollMeFusha>
      </MbiTastiere>
    );
  }

  return (
    <MbiTastiere style={{ backgroundColor: t.sfondi }}>
      <KokaEFletes
        titulli="Filtro"
        majtas={{
          teksti: "Pastro",
          etiketa: "Pastro filtrat",
          zbehur: numriIFiltrave(f) === 0 && f.kategorite.length === 0,
          onPress: () => setF(FILTRI_BOSH),
        }}
        mbyll={kurMbyllet}
      />

      <ScrollMeFusha contentContainerStyle={styles.permbajtja}>
        <View style={[styles.grupi, { backgroundColor: t.karta }]}>
          <RreshtiIFaqes
            titulli="Fusha"
            vlera={permbledhja(f.kategorite.map((k) => EMRAT_E_KATEGORIVE[k]), "Të gjitha")}
            aktiv={f.kategorite.length > 0}
            onPress={() => setFaqja("fusha")}
          />
          <RreshtiIFaqes
            titulli="Qyteti"
            vlera={f.qyteti ?? "Kudo"}
            aktiv={f.qyteti !== null}
            onPress={() => setFaqja("qyteti")}
            kufi
          />
        </View>

        <Seksioni titulli="Lloji">
          <ChipatEZgjedhjes
            etiketa="Lloji"
            opsionet={LLOJET.map((l) => ({ vlera: l.kodi, emri: l.emri }))}
            zgjedhur={f.llojet}
            ndrysho={(llojet) => setF((x) => ({ ...x, llojet }))}
          />
          <T zbehur madhesia={12.5}>Lloji gjendet te titulli dhe orari i shpalljes; shpalljet që s&apos;e thonë s&apos;dalin këtu.</T>
        </Seksioni>

        <Seksioni titulli="Burimi">
          <ChipatEZgjedhjes
            etiketa="Burimi"
            opsionet={BURIMET.map((b) => ({ vlera: b.kodi, emri: b.emri }))}
            zgjedhur={f.burimet}
            ndrysho={(burimet) => setF((x) => ({ ...x, burimet }))}
          />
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
      </ScrollMeFusha>

      <ButoniShfaq sa={sa} onPress={() => kurZbatohet(f)} />
    </MbiTastiere>
  );
}

function ButoniShfaq({ sa, onPress }: { sa: number; onPress: () => void }) {
  const t = useTema();
  return (
    <View style={[styles.fundi, { borderTopColor: t.vija, backgroundColor: t.sfondi }]}>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel={`Shfaq ${sa} punë`}
        onPress={() => {
          prekja.zgjedhje();
          onPress();
        }}
        style={[styles.kryesor, { backgroundColor: t.teksti }]}
      >
        <T pesha="trashe" madhesia={16} ngjyra={t.sfondi}>
          {sa === 0 ? "Asnjë punë me këta filtra" : `Shfaq ${sa} punë`}
        </T>
      </Prekshme>
    </View>
  );
}

/** Rresht që hap një listë brenda fletës: "Fusha · IT · Programim ›". */
function RreshtiIFaqes({
  titulli,
  vlera,
  aktiv,
  onPress,
  kufi = false,
}: {
  titulli: string;
  vlera: string;
  aktiv: boolean;
  onPress: () => void;
  kufi?: boolean;
}) {
  const t = useTema();
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={`${titulli}: ${vlera}`}
      accessibilityHint="Hap listën"
      shkalla={1}
      onPress={() => {
        prekja.zgjedhje();
        onPress();
      }}
      style={[styles.rreshti, kufi && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}
    >
      <T madhesia={15} style={styles.flex}>
        {titulli}
      </T>
      <T pesha={aktiv ? "gjysme" : "normal"} madhesia={15} zbehur={!aktiv} numberOfLines={1} style={styles.vlera}>
        {vlera}
      </T>
      <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
    </Prekshme>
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
  permbajtja: { padding: 18, gap: 22, paddingBottom: 40 },
  seksioni: { gap: 10 },
  grupi: { borderRadius: 16, overflow: "hidden" },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 16 },
  vlera: { flexShrink: 1, maxWidth: "60%", textAlign: "right" },
  fundi: { padding: 16, paddingBottom: 30, borderTopWidth: StyleSheet.hairlineWidth },
  kryesor: { minHeight: 52, borderRadius: 999, alignItems: "center", justifyContent: "center" },
});
