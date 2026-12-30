// Ndrysho një pozitë timen me kërkesat e punës (PP11/PP24): titulli, qyteti, roli, përshkrimi, aftësitë dhe kërkesat
// (të detyrueshmet, përparësitë, gjuhët, përvoja, paga). Ruhet me ruaj_poziten(): serveri lejon vetëm pozitat e mia dhe
// hedh çdo fushë tjetër. Kandidatët e shohin kontrollin "A jam gati?" kundër këtyre kërkesave.
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { MesazhiNeQender } from "@/components/Kandidatet";
import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import { MbiTastiere, ScrollMeFusha } from "@/components/Tastiera";
import Prekshme from "@/components/Prekshme";
import { Pulsi, Vije } from "@/components/Skeleti";
import { T } from "@/components/ui";
import { useDridhja } from "@/lib/levizja";
import { listaNgaTeksti, ruajPoziten } from "@/lib/organizata";
import { prekja } from "@/lib/prekja";
import { listoPunetEMia, type Puna } from "@/lib/punet";
import { KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { useTema } from "@/lib/tema";

const ROLET: Puna["roli"][] = ["SWE", "Asistent/PR", "Tjetër"];

export default function NdryshoPoziten() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const { stili, dridhu } = useDridhja();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [puna, setPuna] = useState<Puna | null | undefined>(undefined);
  const [titulli, setTitulli] = useState("");
  const [qyteti, setQyteti] = useState("");
  const [roli, setRoli] = useState<Puna["roli"]>("SWE");
  const [pershkrimi, setPershkrimi] = useState("");
  const [aftesite, setAftesite] = useState("");
  const [kerkesat, setKerkesat] = useState("");
  const [perparesi, setPerparesi] = useState("");
  const [gjuhet, setGjuhet] = useState("");
  const [pervoja, setPervoja] = useState("");
  const [paga, setPaga] = useState("");
  const [provoi, setProvoi] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const ngarko = useCallback(() => {
    meKohe(listoPunetEMia(), KOHA_E_LEXIMIT)
      .then((lista) => {
        const p = lista.find((x) => x.id === id) ?? null;
        setPuna(p);
        setGabimi(null);
        if (!p) return;
        setTitulli(p.titulli);
        setQyteti(p.qyteti);
        setRoli(p.roli);
        setPershkrimi(p.pershkrimi);
        setAftesite(p.aftesite.join(", "));
        setKerkesat(p.kerkesat?.kerkesat.join("\n") ?? "");
        setPerparesi(p.kerkesat?.perparesi.join("\n") ?? "");
        setGjuhet(p.kerkesat?.gjuhet.join(", ") ?? "");
        setPervoja(p.kerkesat?.pervoja ?? "");
        setPaga(p.kerkesat?.paga ?? "");
      })
      .catch((e) => {
        setGabimi(e instanceof Error ? e.message : "S'u lexua pozita");
      });
  }, [id]);
  useEffect(ngarko, [ngarko]);
  // Interneti u kthye: lexon vetë, por kurrë mbi një formular të hapur.
  useRrjeti(() => {
    if (!puna) ngarko();
  });

  const mungon = { titulli: titulli.trim().length < 3, qyteti: qyteti.trim().length < 2 };
  const valid = !mungon.titulli && !mungon.qyteti;

  async function ruaj() {
    setProvoi(true);
    if (!valid || !puna) {
      prekja.gabim();
      dridhu();
      return;
    }
    setDuke(true);
    setGabimi(null);
    try {
      await ruajPoziten(puna.id, {
        titulli: titulli.trim(),
        qyteti: qyteti.trim(),
        roli,
        pershkrimi: pershkrimi.trim(),
        aftesite: listaNgaTeksti(aftesite, 10, 40),
        kerkesat: {
          kerkesat: listaNgaTeksti(kerkesat, 6, 160),
          perparesi: listaNgaTeksti(perparesi, 4, 160),
          gjuhet: listaNgaTeksti(gjuhet, 5, 40),
          pervoja: pervoja.trim().slice(0, 120) || null,
          paga: paga.trim().slice(0, 80) || null,
        },
      });
      prekja.sukses();
      njofto("Pozita u ruajt", "sukses");
      router.back();
    } catch (e) {
      prekja.gabim();
      setGabimi(e instanceof Error ? e.message : "S'u ruajt. Provo përsëri.");
    } finally {
      setDuke(false);
    }
  }

  if (puna === undefined && gabimi !== null) {
    return <MesazhiNeQender titulli="S'u lexua pozita" teksti={gabimi} butoni="Provo përsëri" onPress={ngarko} />;
  }
  if (puna === undefined) {
    return (
      <View style={[styles.faqja, { backgroundColor: t.sfondi }]}>
        <Pulsi>
          <View style={styles.skeleti} accessible accessibilityLabel="Po lexohet pozita">
            <Vije gjeresia="40%" lartesia={14} />
            <Vije gjeresia="100%" lartesia={48} rrezja={16} />
            <Vije gjeresia="100%" lartesia={48} rrezja={16} />
          </View>
        </Pulsi>
      </View>
    );
  }
  if (puna === null) {
    return <MesazhiNeQender titulli="Pozita s'u gjet" teksti="Ndoshta u fshi, ose s'është e jotja." />;
  }

  return (
    <MbiTastiere style={{ backgroundColor: t.sfondi }}>
      <ScrollMeFusha
        contentContainerStyle={styles.faqja}
      >
      <View style={styles.koka}>
        <T pesha="trashe" madhesia={22} style={styles.flex} accessibilityRole="header">
          Ndrysho pozitën
        </T>
        <Prekshme onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Mbyll" hitSlop={8} style={[styles.x, { backgroundColor: t.karta2 }]}>
          <T pesha="trashe" madhesia={14} zbehur>
            ✕
          </T>
        </Prekshme>
      </View>

      <Etiketa>Titulli</Etiketa>
      <Fusha value={titulli} onChangeText={setTitulli} maxLength={120} gabim={provoi && mungon.titulli} />
      <Udhezimi shfaq={provoi && mungon.titulli}>Titulli ka të paktën 3 shkronja.</Udhezimi>
      <Etiketa>Qyteti</Etiketa>
      <Fusha value={qyteti} onChangeText={setQyteti} maxLength={60} gabim={provoi && mungon.qyteti} />
      <Udhezimi shfaq={provoi && mungon.qyteti}>Shkruaj qytetin ose &quot;Nga shtëpia&quot;.</Udhezimi>
      <Etiketa>Roli</Etiketa>
      <SegmentedControl
        values={ROLET}
        selectedIndex={ROLET.indexOf(roli)}
        onChange={(e) => {
          prekja.zgjedhje();
          setRoli(ROLET[e.nativeEvent.selectedSegmentIndex] ?? "Tjetër");
        }}
        appearance={t.errët ? "dark" : "light"}
        accessibilityLabel="Roli"
      />
      <Etiketa>Përshkrimi</Etiketa>
      <Fusha value={pershkrimi} onChangeText={setPershkrimi} multiline maxLength={1000} style={styles.gjate} />

      <T pesha="trashe" madhesia={17} style={styles.seksioni} accessibilityRole="header">
        Kërkesat
      </T>
      <T zbehur madhesia={13}>
        &quot;A jam gati?&quot; i krahason kandidatët me këto. Një për rresht; të shkurtra dhe konkrete.
      </T>
      <Etiketa>Aftësitë (me presje, maks. 10)</Etiketa>
      <Fusha value={aftesite} onChangeText={setAftesite} placeholder="React, TypeScript, Git" autoCapitalize="none" />
      <Etiketa>Të detyrueshmet (maks. 6)</Etiketa>
      <Fusha value={kerkesat} onChangeText={setKerkesat} multiline placeholder={"1 vit përvojë me React\nNjohuri bazë të SQL"} style={styles.gjate} />
      <Etiketa>Të mirëseardhurat (maks. 4)</Etiketa>
      <Fusha value={perparesi} onChangeText={setPerparesi} multiline placeholder="Testim automatik" style={styles.mesme} />
      <Etiketa>Gjuhët</Etiketa>
      <Fusha value={gjuhet} onChangeText={setGjuhet} placeholder="Anglisht B2, Gjermanisht A2" />
      <Etiketa>Përvoja</Etiketa>
      <Fusha value={pervoja} onChangeText={setPervoja} maxLength={120} placeholder="p.sh. 0–1 vit, edhe praktikë" />
      <Etiketa>Paga (opsionale)</Etiketa>
      <Fusha value={paga} onChangeText={setPaga} maxLength={80} placeholder="p.sh. 600–800 € neto" />
      {gabimi ? <Udhezimi shfaq>{gabimi}</Udhezimi> : null}
      <Animated.View style={stili}>
        <ButoniKryesor teksti="Ruaj" duke_punuar={duke} joValid={!valid} onPress={ruaj} />
      </Animated.View>
      </ScrollMeFusha>
    </MbiTastiere>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { padding: 20, gap: 6, paddingBottom: 60 },
  skeleti: { gap: 12 },
  koka: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 },
  x: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  gjate: { minHeight: 110, textAlignVertical: "top" },
  mesme: { minHeight: 70, textAlignVertical: "top" },
  seksioni: { marginTop: 18 },
});
