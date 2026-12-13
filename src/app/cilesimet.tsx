// Cilësimet e kërkuesit (bordi, ekrani 40): roli, gjuha e intervistës (e fshehur sa kohë VETEM_ANGLISHT), çka ruajmë, dalja.
// Pamja e listës së grupuar të sistemit: kokat e vogla mbi kartat, rreshta të ndarë me vijë të hollë.
// Ndryshimet ruhen menjëherë (segmentet), me dridhje zgjedhjeje dhe njoftim; nëse dështon, kthehet vlera e vjetër.
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import ButoniDil from "@/components/ButoniDil";
import FshiLlogarine from "@/components/FshiLlogarine";
import DukshmeriaRreshti from "@/components/DukshmeriaRreshti";
import KujtesatRreshtat from "@/components/KujtesatRreshtat";
import Prekshme from "@/components/Prekshme";
import PushRreshti from "@/components/PushRreshti";
import { ngjyraESegmentit } from "@/components/ngjyratESistemit";
import { useNjoftim } from "@/components/Njoftimet";
import { Faqja, IKONAT, Ikona, T } from "@/components/ui";
import {
  EMRAT_E_GJUHEVE,
  EMRAT_E_ROLEVE,
  GJUHET,
  ndryshoProfilin,
  ROLET,
  type Gjuha,
  type RoliSynuar,
} from "@/lib/hyrja";
import { neMesTeFjalise } from "@/lib/etiketat";
import { useIntervistuesiIZgjedhur } from "@/lib/intervista/intervistuesi";
import { PRAGU_GATI } from "@/lib/kandidatet";
import { MBESHTETEN_NJOFTIMET } from "@/lib/kujtesat";
import { hapFaqenLigjore } from "@/lib/ligjore";
import { PAMJA_E_INTERVISTUESIT, VETEM_ANGLISHT } from "@/lib/intervista/tipet";
import { ZgjidhIntervistuesin } from "@/lib/intervista/ui";
import { prekja } from "@/lib/prekja";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { paInternet, VONON } from "@/lib/mesazhet";
import { eshteGabimKohe, KOHA_E_NGARKIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { useSesioni } from "@/lib/sesioni";
import { PUSH_NGA_SERVERI } from "@/lib/vecorite";
import { useTema } from "@/lib/tema";
import { vendosPamjen, zbatoPamjenERuajtur, type Pamja } from "@/lib/pamja";
import { useGjuha, type Gjuha as GjuhaEAppit } from "@/i18n";

type EmriIkones = { ios: string; android: string };

/** Një grup: koka e vogël sipër, karta me rreshta brenda, shënimi poshtë (opsional). */
function Grupi({ titulli, shenimi, children }: { titulli: string; shenimi?: string; children: ReactNode }) {
  const t = useTema();
  return (
    <View style={styles.grupi}>
      <T pesha="gjysme" madhesia={13} zbehur style={styles.koka} accessibilityRole="header">
        {titulli}
      </T>
      <View
        style={[
          styles.karta,
          { backgroundColor: t.karta, borderColor: t.vija, borderWidth: t.errët ? StyleSheet.hairlineWidth : 0 },
        ]}
      >
        {children}
      </View>
      {shenimi ? (
        <T zbehur madhesia={12.5} style={styles.shenimi}>
          {shenimi}
        </T>
      ) : null}
    </View>
  );
}

/** Rresht informues: ikonë, titull, tekst. `kufi` vë vijën e hollë sipër; me `onPress` bëhet rresht që hap diçka (shigjetë djathtas). */
function Rreshti({
  ikona,
  titulli,
  teksti,
  kufi = false,
  onPress,
}: {
  ikona: EmriIkones;
  titulli: string;
  teksti: string;
  kufi?: boolean;
  onPress?: () => void;
}) {
  const t = useTema();
  const brenda = (
    <View
      style={[styles.rreshti, kufi && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth }]}
      accessible={!onPress}
      accessibilityLabel={onPress ? undefined : `${titulli}. ${teksti}`}
    >
      <Ikona emri={ikona} madhesia={18} ngjyra={t.theksi} />
      <View style={styles.rreshtiTeksti}>
        <T pesha="gjysme" madhesia={15}>
          {titulli}
        </T>
        <T zbehur madhesia={13.5}>
          {teksti}
        </T>
      </View>
      {onPress && <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />}
    </View>
  );
  if (!onPress) return brenda;
  return (
    <Prekshme onPress={onPress} accessibilityRole="link" accessibilityLabel={`${titulli}. ${teksti}`} shkalla={1}>
      {brenda}
    </Prekshme>
  );
}

export default function CilesimetEkrani() {
  const t = useTema();
  const njofto = useNjoftim();
  const { sesioni, profili, rifreskoProfilin } = useSesioni();
  // Këtu hyn vetëm kërkuesi me rol të zgjedhur (rojet te _layout.tsx), prandaj roli s'është kurrë null.
  const [roli, setRoli] = useState<RoliSynuar | null>(profili?.roli_synuar ?? null);
  const [gjuha, setGjuha] = useState<Gjuha>(profili?.gjuha ?? "sq");
  const [duke_ruajtur, setDukeRuajtur] = useState(false);
  // Kur profili ndryshon (p.sh. u rilexua pas një vonese), zgjedhjet në ekran marrin vlerat e tij.
  const [profiliParaprak, setProfiliParaprak] = useState(profili);
  if (profili && profili !== profiliParaprak) {
    setProfiliParaprak(profili);
    setRoli(profili.roli_synuar);
    setGjuha(profili.gjuha);
  }
  const { intervistuesi, zgjidh: zgjidhIntervistuesin } = useIntervistuesiIZgjedhur();
  const { kaInternet } = useRrjeti();

  if (!profili || !roli) return null;

  async function ruaj(ndryshim: { roli_synuar?: RoliSynuar; gjuha?: Gjuha }, mesazhi: string, kthe: () => void) {
    if (duke_ruajtur || !profili) return;
    if (!kaInternet) {
      // Zgjedhja kthehet siç ishte (nuk shfaqim diçka që s'u ruajt) dhe përdoruesi e di pse.
      kthe();
      prekja.gabim();
      njofto(paInternet("ndryshimi s'u ruajt", false).cfare, "gabim");
      return;
    }
    setDukeRuajtur(true);
    try {
      rifreskoProfilin(await meKohe(ndryshoProfilin(ndryshim), KOHA_E_NGARKIMIT, VONON.profili));
      prekja.sukses();
      njofto(mesazhi, "sukses");
    } catch (e) {
      prekja.gabim();
      if (eshteGabimKohe(e)) {
        // Ruajtja mund të ketë mbërritur: s'e kthejmë zgjedhjen, e rilexojmë profilin dhe ekrani merr çka ka vërtet.
        rifreskoProfilin();
        njofto(`${VONON.titulli}. Po kontrollojmë çka u ruajt.`, "info");
      } else {
        kthe();
        njofto(e instanceof Error ? e.message : "S'u ruajt. Provo përsëri.", "gabim");
      }
    } finally {
      setDukeRuajtur(false);
    }
  }

  return (
    <Faqja>
      <ShiritiPaInternet teksti={paInternet("ndryshimet s'mund të ruhen tani", false).cfare} />
      <Grupi
        titulli="Roli për të cilin përgatitesh"
        shenimi={`${EMRAT_E_ROLEVE[roli].titulli}: ${EMRAT_E_ROLEVE[roli].pershkrimi}. Zgjidhet paraprakisht te praktika dhe kur shton punë me link. Gatishmëria dhe intervista varen nga puna që zgjedh.`}
      >
        <View style={styles.kontrolli}>
          <SegmentedControl
            values={[...ROLET]}
            selectedIndex={ROLET.indexOf(roli)}
            onValueChange={(v) => {
              const i_ri = ROLET.find((r) => r === v);
              if (!i_ri || i_ri === roli) return;
              const i_vjeter = roli;
              prekja.zgjedhje();
              setRoli(i_ri);
              ruaj({ roli_synuar: i_ri }, "Roli u ruajt", () => setRoli(i_vjeter));
            }}
            enabled={!duke_ruajtur}
            tintColor={ngjyraESegmentit(t)}
            style={styles.segmenti}
          />
        </View>
      </Grupi>

      {/* Gjuha e app-it (Genti, 30.11): English / Shqip; parazgjedhja shqip (10.12). Ruhet vetëm në telefon. */}
      <GjuhaEApp />

      {/* Pamja (bordi 40): Sistemi / E çelët / E errët, për gjithë app-in. */}
      <PamjaEApp />

      {/* Me një gjuhë të vetme s'ka çka të zgjidhet (VETEM_ANGLISHT te lib/intervista/tipet.ts). */}
      {!VETEM_ANGLISHT && (
        <Grupi titulli="Gjuha e intervistës" shenimi="Intervista bëhet në këtë gjuhë, e pavarur nga gjuha e app-it.">
          <View style={styles.kontrolli}>
            <SegmentedControl
              values={GJUHET.map((g) => EMRAT_E_GJUHEVE[g])}
              selectedIndex={GJUHET.indexOf(gjuha)}
              onValueChange={(v) => {
                const i_ri = GJUHET.find((g) => EMRAT_E_GJUHEVE[g] === v);
                if (!i_ri || i_ri === gjuha) return;
                const i_vjeter = gjuha;
                prekja.zgjedhje();
                setGjuha(i_ri);
                ruaj({ gjuha: i_ri }, "Gjuha u ruajt", () => setGjuha(i_vjeter));
              }}
              enabled={!duke_ruajtur}
              tintColor={ngjyraESegmentit(t)}
              style={styles.segmenti}
            />
          </View>
        </Grupi>
      )}

      <Grupi
        titulli="Kush të interviston"
        shenimi={`${PAMJA_E_INTERVISTUESIT[intervistuesi].emri} do të të bëjë pyetjet. Ruhet vetëm në këtë telefon dhe mund ta ndryshosh para çdo interviste.`}
      >
        <View style={styles.kontrolli}>
          <ZgjidhIntervistuesin vlera={intervistuesi} onZgjidh={zgjidhIntervistuesin} style={styles.segmenti} />
        </View>
      </Grupi>

      <Grupi
        titulli="Njoftimet"
        shenimi={
          MBESHTETEN_NJOFTIMET
            ? "Të gjitha të fikura si parazgjedhje. Kujtesat planifikohen në këtë telefon; kur del nga llogaria, fiken."
            : undefined
        }
      >
        <KujtesatRreshtat emriIRolit={neMesTeFjalise(EMRAT_E_ROLEVE[roli].titulli)} />
        {PUSH_NGA_SERVERI && <PushRreshti />}
      </Grupi>

      <Grupi
        titulli="Dukshmëria te punëdhënësit"
        shenimi={`E fikur si parazgjedhje. Kur e ndez, një punëdhënës të sheh vetëm për punët e veta dhe vetëm kur je të paktën ${PRAGU_GATI}% gati: një etiketë si "Kandidati #K27", përqindjen, aftësitë që ke dhe që të mungojnë, dhe notën e intervistës praktike për atë punë. Kurrë emrin, email-in apo CV-në. E fik kur të duash.`}
      >
        <DukshmeriaRreshti />
      </Grupi>

      <Grupi titulli="Privatësia: çka ruajmë">
        <Rreshti
          ikona={IKONAT.kycja}
          titulli="Vetëm ti i sheh të dhënat e tua"
          teksti="Emri, email-i, CV-ja, punët e ruajtura dhe profili yt janë private: çdo llogari sheh vetëm të dhënat e veta. I vetmi përjashtim është dukshmëria anonime më lart, nëse e ndez vetë."
        />
        <Rreshti
          kufi
          ikona={IKONAT.dokumenti}
          titulli="Çka ruhet"
          teksti={`Emri, email-i, lloji i llogarisë, roli dhe gjuha, CV-ja që ngarkon, punët që ruan, rezultatet e "A jam gati?", pyetjet dhe përgjigjet e intervistave (të shkruara ose të kthyera nga zëri në tekst) me notat dhe feedback-un, çka na tregon për veten, progresi i mësimit te Mëso dhe certifikatat që shton.`}
        />
        <Rreshti
          kufi
          ikona={IKONAT.mikrofoni}
          titulli="Çka nuk ruhet"
          teksti="Zëri dhe video e intervistës: zëri kthehet në tekst dhe ruhet vetëm teksti; kamera përpunohet në këtë telefon. Teksti i plotë i shpalljeve nga portalet: vetëm faktet, një përmbledhje dhe linku."
        />
        <Rreshti
          kufi
          ikona={IKONAT.pin}
          titulli="Vendndodhja"
          teksti={`Lexohet një herë kur prek "Afër meje" te Punët, vetëm për të gjetur qytetin. Koordinatat s'ruhen dhe s'dërgohen; mbetet vetëm emri i qytetit, në këtë telefon.`}
        />
        <Rreshti
          kufi
          ikona={IKONAT.info}
          titulli="AI"
          teksti={`Kur analizon CV-në, kontrollon "A jam gati?" për një punë ose praktikon intervistën, CV-ja, pjesë të profilit, puna dhe përgjigjet e tua shkojnë përmes serverit tonë te Claude (Anthropic). Vetëm kur Claude s'përgjigjet, teksti (jo PDF-ja) shkon te Groq, që s'trajnon modele me të. Çelësat s'janë kurrë në telefon.`}
        />
        <Rreshti
          kufi
          ikona={IKONAT.linku}
          titulli="Politika e privatësisë"
          teksti="E plota: çka ruajmë, cilat shërbime e përpunojnë dhe si fshihet llogaria."
          onPress={() => {
            hapFaqenLigjore("privatesia").catch(() => njofto("S'u hap faqja. Provo përsëri.", "gabim"));
          }}
        />
      </Grupi>

      <Grupi titulli="Llogaria">
        <Rreshti ikona={IKONAT.email} titulli={sesioni?.user.email ?? "Llogaria ime"} teksti="Ke hyrë me këtë email." />
      </Grupi>
      <ButoniDil />
      <FshiLlogarine lloji="kerkues" />
    </Faqja>
  );
}

const PAMJET: { kodi: Pamja; emri: string }[] = [
  { kodi: "sistemi", emri: "Sistemi" },
  { kodi: "celet", emri: "E çelët" },
  { kodi: "erret", emri: "E errët" },
];

function PamjaEApp() {
  const t = useTema();
  const [pamja, setPamja] = useState<Pamja>("sistemi");
  useEffect(() => {
    let aktiv = true;
    zbatoPamjenERuajtur().then((p) => aktiv && setPamja(p));
    return () => {
      aktiv = false;
    };
  }, []);
  return (
    <Grupi titulli="Pamja" shenimi="Sistemi ndjek telefonin (ditë/natë).">
      <View style={styles.kontrolli}>
        <SegmentedControl
          values={PAMJET.map((p) => p.emri)}
          selectedIndex={PAMJET.findIndex((p) => p.kodi === pamja)}
          onValueChange={(v) => {
            const e_re = PAMJET.find((p) => p.emri === v);
            if (!e_re || e_re.kodi === pamja) return;
            prekja.zgjedhje();
            setPamja(e_re.kodi);
            vendosPamjen(e_re.kodi);
          }}
          tintColor={ngjyraESegmentit(t)}
          style={styles.segmenti}
        />
      </View>
    </Grupi>
  );
}

const GJUHET_E_APP: { kodi: GjuhaEAppit; emri: string }[] = [
  { kodi: "en", emri: "English" },
  { kodi: "sq", emri: "Shqip" },
];

/** Zgjedhësi i gjuhës së app-it: English e para, pastaj Shqip (Genti, 30.11). */
function GjuhaEApp() {
  const t = useTema();
  const { gjuha, vendos, t: tr } = useGjuha();
  return (
    <Grupi titulli={tr("cilesimet.gjuhaEApp")} shenimi={tr("cilesimet.gjuhaShenim")}>
      <View style={styles.kontrolli}>
        <SegmentedControl
          values={GJUHET_E_APP.map((g) => g.emri)}
          selectedIndex={GJUHET_E_APP.findIndex((g) => g.kodi === gjuha)}
          onValueChange={(v) => {
            const e_re = GJUHET_E_APP.find((g) => g.emri === v);
            if (!e_re || e_re.kodi === gjuha) return;
            prekja.zgjedhje();
            vendos(e_re.kodi);
          }}
          tintColor={ngjyraESegmentit(t)}
          style={styles.segmenti}
        />
      </View>
    </Grupi>
  );
}

const styles = StyleSheet.create({
  grupi: { gap: 6 },
  koka: { paddingHorizontal: 6 },
  karta: { borderRadius: 18, overflow: "hidden" },
  shenimi: { paddingHorizontal: 6 },
  kontrolli: { padding: 12 },
  segmenti: { minHeight: 36 },
  rreshti: { flexDirection: "row", gap: 12, alignItems: "flex-start", paddingHorizontal: 14, paddingVertical: 12, minHeight: 56 },
  rreshtiTeksti: { flex: 1, gap: 2 },
});
