// PP15 · Studenti zgjedh vetë të ndajë gatishmërinë e grumbulluar me qendrën e karrierës së universitetit të tij.
// Qendra s'e sheh kurrë një student: vetëm grupe me të paktën 5. Largimi e heq menjëherë nga çdo numër.
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { MesazhiNeQender } from "@/components/Kandidatet";
import { ButoniKryesor } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import Fleta, { RreshtZgjedhjeje } from "@/components/rolet/Fleta";
import VetemKerkuesi from "@/components/rolet/VetemKerkuesi";
import { KartaSkelet } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { Butoni, IKONAT, Ikona, Karta, T } from "@/components/ui";
import { dataEShkurter } from "@/components/GatiPjeset";
import { rrugaMeso, rrugaMesoMe } from "@/lib/meso";
import { GabimPaAktivizim } from "@/lib/organizata";
import { prekja } from "@/lib/prekja";
import {
  bashkohuMeQendren,
  largohuNgaQendra,
  qendraIme,
  qendratEVerifikuara,
  rekomandimetPerMua,
  type AnetaresiaIme,
  type QendraEVerifikuar,
  type RekomandimPerMua,
} from "@/lib/qendra";
import { EMRAT_E_FUSHAVE, EMRAT_E_VITEVE, FUSHAT, type Fusha } from "@/lib/raporti-qendres";
import { useRrjeti } from "@/lib/rrjeti";
import { useTema } from "@/lib/tema";

const VITET = [1, 2, 3, 4, 5, 6] as const;

export default function Qendra() {
  return (
    <VetemKerkuesi>
      <Stack.Screen options={{ title: "Qendra e karrierës" }} />
      <QendraIme />
    </VetemKerkuesi>
  );
}

function QendraIme() {
  const t = useTema();
  const njofto = useNjoftim();
  const [anetaresia, setAnetaresia] = useState<AnetaresiaIme | null | undefined>(undefined);
  const [qendrat, setQendrat] = useState<QendraEVerifikuar[]>([]);
  const [rekomandimet, setRekomandimet] = useState<RekomandimPerMua[]>([]);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [fleta, setFleta] = useState(false);

  const ngarko = useCallback(async () => {
    try {
      const [a, q, r] = await Promise.all([qendraIme(), qendratEVerifikuara(), rekomandimetPerMua()]);
      setAnetaresia(a);
      setQendrat(q);
      setRekomandimet(r);
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof GabimPaAktivizim ? "Qendrat s'janë aktivizuar ende në server." : e instanceof Error ? e.message : "S'u lexua");
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );
  // Interneti u kthye: rilexon vetë.
  useRrjeti(() => {
    void ngarko();
  });

  function largohu() {
    Alert.alert("Të largohesh nga qendra?", "Gatishmëria jote s'numërohet më te paneli i saj, menjëherë.", [
      { text: "Anulo", style: "cancel" },
      {
        text: "Largohu",
        style: "destructive",
        onPress: async () => {
          try {
            await largohuNgaQendra();
            njofto("U largove nga qendra", "sukses");
            ngarko();
          } catch (e) {
            njofto(e instanceof Error ? e.message : "S'u krye", "gabim");
          }
        },
      },
    ]);
  }

  return (
    <TabScroll>
      {anetaresia === undefined ? (
        gabimi ? (
          <MesazhiNeQender titulli="S'u lexua" teksti={gabimi} butoni="Provo përsëri" onPress={ngarko} />
        ) : (
          <KartaSkelet />
        )
      ) : anetaresia ? (
        <Karta style={styles.karta}>
          <View style={styles.rreshti}>
            <View style={[styles.avatari, { backgroundColor: t.teksti }]}>
              <Ikona emri={IKONAT.shkolla} madhesia={20} ngjyra={t.sfondi} />
            </View>
            <View style={styles.flex}>
              <T pesha="trashe" madhesia={17}>
                {anetaresia.emri} ✓
              </T>
              <T zbehur madhesia={13}>
                {[anetaresia.universiteti, EMRAT_E_FUSHAVE[anetaresia.fusha], anetaresia.viti ? EMRAT_E_VITEVE[anetaresia.viti] : null]
                  .filter(Boolean)
                  .join(" · ")}
              </T>
            </View>
          </View>
          <T zbehur madhesia={13.5}>
            Qendra sheh vetëm numra të grumbulluar (gatishmëria mesatare, çka mungon më shpesh, sa praktikohet), dhe vetëm kur grupi ka të paktën 5 studentë. Kurrë emrin tënd, CV-në apo përgjigjet.
          </T>
          <View style={styles.butonat}>
            <Prekshme onPress={() => setFleta(true)} accessibilityRole="button" style={[styles.dyte, { backgroundColor: t.karta2 }]}>
              <T pesha="gjysme" madhesia={15}>
                Ndrysho fushën ose vitin
              </T>
            </Prekshme>
            <Prekshme onPress={largohu} accessibilityRole="button" style={[styles.dyte, { backgroundColor: t.karta2 }]}>
              <T pesha="gjysme" madhesia={15} ngjyra={t.keq}>
                Largohu
              </T>
            </Prekshme>
          </View>
        </Karta>
      ) : (
        <Karta style={styles.karta}>
          <T pesha="trashe" madhesia={17}>
            Ndihmo qendrën e universitetit tënd
          </T>
          <T zbehur madhesia={14}>
            Nëse e ndan gatishmërinë tënde (vetëm të grumbulluar me të tjerët), qendra e karrierës sheh çka u mungon studentëve dhe të rekomandon kurse e burime nga Mëso. S&apos;sheh kurrë emrin tënd.
          </T>
          {qendrat.length === 0 ? (
            <T zbehur madhesia={13.5}>
              Ende s&apos;ka asnjë qendër të verifikuar në Karriera.
            </T>
          ) : (
            <ButoniKryesor teksti="Zgjidh qendrën" onPress={() => setFleta(true)} />
          )}
        </Karta>
      )}

      {rekomandimet.length > 0 && (
        <>
          <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
            Rekomandimet e qendrës
          </T>
          {rekomandimet.map((r) => (
            <KartaERekomandimit key={r.id} r={r} />
          ))}
        </>
      )}

      {fleta && (
        <FletaEQendres
          qendrat={qendrat}
          anetaresia={anetaresia ?? null}
          onMbyll={() => setFleta(false)}
          onRuajtur={() => {
            setFleta(false);
            prekja.sukses();
            njofto("Gatishmëria u nda me qendrën", "sukses");
            ngarko();
          }}
        />
      )}
    </TabScroll>
  );
}

function FletaEQendres({
  qendrat,
  anetaresia,
  onMbyll,
  onRuajtur,
}: {
  qendrat: QendraEVerifikuar[];
  anetaresia: AnetaresiaIme | null;
  onMbyll: () => void;
  onRuajtur: () => void;
}) {
  const t = useTema();
  const [qendra, setQendra] = useState<string | null>(anetaresia?.qendra_id ?? (qendrat.length === 1 ? qendrat[0].id : null));
  const [fusha, setFusha] = useState<Fusha | null>(anetaresia?.fusha ?? null);
  const [viti, setViti] = useState<number | null>(anetaresia?.viti ?? null);
  const [duke, setDuke] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const valid = !!qendra && !!fusha;

  async function ruaj() {
    if (!valid || !qendra || !fusha) {
      prekja.gabim();
      return;
    }
    setDuke(true);
    try {
      await bashkohuMeQendren(qendra, fusha, viti);
      onRuajtur();
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : "S'u ruajt");
    } finally {
      setDuke(false);
    }
  }

  return (
    <Fleta
      hapur
      titulli="Qendra e karrierës"
      nentitulli="Ndaj vetëm numra të grumbulluar. Mund të largohesh kur të duash."
      onMbyll={onMbyll}
      poshte={<ButoniKryesor teksti="Ndaj me qendrën" duke_punuar={duke} joValid={!valid} onPress={ruaj} />}
    >
      <T pesha="gjysme" madhesia={14}>
        Qendra
      </T>
      {qendrat.map((q) => (
        <RreshtZgjedhjeje
          key={q.id}
          teksti={q.emri}
          pershkrimi={[q.universiteti, q.qyteti].filter(Boolean).join(" · ")}
          zgjedhur={qendra === q.id}
          onPress={() => {
            prekja.zgjedhje();
            setQendra(q.id);
          }}
        />
      ))}
      <T pesha="gjysme" madhesia={14} style={styles.ndarje}>
        Fusha e studimeve
      </T>
      <View style={styles.chipet}>
        {FUSHAT.map((f) => (
          <Prekshme
            key={f}
            onPress={() => {
              prekja.zgjedhje();
              setFusha(f);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: fusha === f }}
            style={[styles.chip, { backgroundColor: fusha === f ? t.teksti : t.karta2 }]}
          >
            <T pesha="gjysme" madhesia={13} ngjyra={fusha === f ? t.sfondi : t.teksti}>
              {EMRAT_E_FUSHAVE[f]}
            </T>
          </Prekshme>
        ))}
      </View>
      <T pesha="gjysme" madhesia={14} style={styles.ndarje}>
        Viti (opsional)
      </T>
      <SegmentedControl
        values={VITET.map((v) => (v === 6 ? "Diplomuar" : v === 5 ? "Master" : String(v)))}
        selectedIndex={viti ? VITET.indexOf(viti as (typeof VITET)[number]) : -1}
        onChange={(e) => {
          prekja.zgjedhje();
          setViti(VITET[e.nativeEvent.selectedSegmentIndex] ?? null);
        }}
        appearance={t.errët ? "dark" : "light"}
        accessibilityLabel="Viti i studimeve"
      />
      {gabimi ? (
        <T madhesia={13} ngjyra={t.keq}>
          {gabimi}
        </T>
      ) : null}
    </Fleta>
  );
}

/**
 * Bordi 102b · një rekomandim i qendrës me veprimin e vet: puna hap "A jam gati?" për atë punë, burimi hap Mëso
 * (me aftësinë, kur ka). Puna shfaqet vetëm sa është aktive (serveri e filtron).
 */
function KartaERekomandimit({ r }: { r: RekomandimPerMua }) {
  const router = useRouter();
  const meta = r.puna
    ? [r.qendra, r.puna.kompania, r.puna.afati ? `afati ${dataEShkurter(r.puna.afati)}` : null]
    : [r.qendra, r.aftesia ? `për: ${r.aftesia}` : null, r.kategoria ? EMRAT_E_FUSHAVE[r.kategoria] : null];
  return (
    <Karta style={styles.rek}>
      <View style={styles.rreshtiRek}>
        <Ikona emri={r.puna ? IKONAT.canta : IKONAT.ylli} madhesia={16} />
        <T pesha="trashe" madhesia={15.5} style={styles.flex}>
          {r.titulli}
        </T>
      </View>
      {r.teksti ? <T madhesia={14}>{r.teksti}</T> : null}
      <T zbehur madhesia={12.5}>
        {meta.filter(Boolean).join(" · ")}
      </T>
      {r.puna ? (
        <Butoni
          lloji="soft"
          teksti="Shiko sa gati je"
          onPress={() => r.puna && router.push({ pathname: "/gati/[id]", params: { id: r.puna.id } })}
        />
      ) : (
        <Butoni
          lloji="soft"
          teksti="Hap Mëso"
          onPress={() => router.push(r.aftesia ? rrugaMesoMe({ aftesi: r.aftesia }) : rrugaMeso("/stervitja/meso"))}
        />
      )}
    </Karta>
  );
}

const styles = StyleSheet.create({
  rreshtiRek: { flexDirection: "row", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  karta: { gap: 12 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatari: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  butonat: { gap: 8 },
  dyte: { borderRadius: 999, minHeight: 46, alignItems: "center", justifyContent: "center" },
  grupi: { paddingHorizontal: 6, marginTop: 6 },
  rek: { gap: 4 },
  ndarje: { marginTop: 10 },
  chipet: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 12, minHeight: 36, justifyContent: "center" },
});
