// "Përgatit dokumentet" (bordi 52, Genti 30.11): çka kërkon shpallja kundrejt asaj që ke te "Dosja ime",
// dhe "Ndaj dokumentet" me fletën e sistemit. Pa AI: kërkesat lexohen nga teksti i shpalljes (dokumentetQeKerkon).
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { Pulsi, Vije } from "@/components/Skeleti";
import { etiketaEAfatit } from "@/components/afati";
import { Butoni, Faqja, IKONAT, Ikona, Karta, Lista, PillGjendjeje, Rreshti, T } from "@/components/ui";
import { listoDokumentet, ndajDokumentet, type Dokumenti } from "@/lib/dokumentet";
import {
  dokumentetQeKerkon,
  EMRI_I_LLOJIT,
  listaEKontrollit,
  PARALAJMERIMI_ID,
  TEKSTI_I_PRIVATESISE,
} from "@/lib/dokumentet-logjika";
import { prekja } from "@/lib/prekja";
import { gjePunen, type Puna } from "@/lib/punet";
import { useRrjeti } from "@/lib/rrjeti";
import { SHKALLA_TEKSTIT, gjurma, useTema } from "@/lib/tema";

/** Teksti i shpalljes ku kërkohen dokumentet: përshkrimi, kërkesat dhe "si të aplikosh". */
function tekstiIShpalljes(p: Puna): string {
  const k = p.kerkesat;
  return [p.pershkrimi, k?.aplikimi, k?.arsimi, ...(k?.kerkesat ?? []), ...(k?.perparesi ?? [])].filter(Boolean).join("\n");
}

export default function PergatitDokumentet() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const { puna: punaId } = useLocalSearchParams<{ puna?: string }>();
  const [puna, setPuna] = useState<Puna | null | undefined>(undefined);
  const [dokumentet, setDokumentet] = useState<Dokumenti[] | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [dukeNdare, setDukeNdare] = useState(false);

  const lexo = useCallback(async () => {
    if (!punaId) {
      setPuna(null);
      return;
    }
    try {
      const [p, d] = await Promise.all([gjePunen(punaId), listoDokumentet()]);
      setPuna(p);
      setDokumentet(d);
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : "S'u lexua.");
    }
  }, [punaId]);

  useFocusEffect(
    useCallback(() => {
      void lexo();
    }, [lexo]),
  );
  // Interneti u kthye: rilexon vetë.
  useRrjeti(() => {
    void lexo();
  });

  if (gabimi !== null && (puna === undefined || dokumentet === null)) {
    return (
      <Faqja rifresko={lexo}>
        <Stack.Screen options={{ title: "" }} />
        <Karta style={styles.karta}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            S&apos;u lexuan dokumentet
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            {gabimi}
          </T>
          <Butoni teksti="Provo përsëri" lloji="soft" onPress={() => void lexo()} />
        </Karta>
      </Faqja>
    );
  }
  if (puna === undefined || dokumentet === null) {
    return (
      <Faqja>
        <Stack.Screen options={{ title: "" }} />
        <Pulsi>
          <View style={styles.karta} accessibilityLabel="Po lexohen dokumentet">
            <Vije gjeresia="40%" lartesia={13} />
            <Vije gjeresia="80%" lartesia={26} />
            <Vije gjeresia="90%" lartesia={60} />
          </View>
        </Pulsi>
      </Faqja>
    );
  }
  if (puna === null) {
    return (
      <Faqja>
        <Stack.Screen options={{ title: "" }} />
        <T>Puna nuk u gjet.</T>
      </Faqja>
    );
  }

  const kerkesat = dokumentetQeKerkon(tekstiIShpalljes(puna));
  const kontrolli = listaEKontrollit(kerkesat, dokumentet);
  const gati = kontrolli.flatMap((r) => (r.dokumenti ? [r.dokumenti] : []));
  const mungojne = kontrolli.filter((r) => !r.dokumenti).length;
  const afati = etiketaEAfatit(puna);
  const pershkrimi =
    kerkesat.length === 1
      ? "Shpallja s'përmend dokumente të tjera; zakonisht mjafton CV-ja."
      : `Shpallja kërkon: ${kerkesat.map((k) => EMRI_I_LLOJIT[k.lloji].toLowerCase()).join(", ")}.`;

  async function ndaj() {
    if (dukeNdare || gati.length === 0) return;
    setDukeNdare(true);
    try {
      await ndajDokumentet(gati);
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "Dokumentet s'u ndanë.", "gabim");
    } finally {
      setDukeNdare(false);
    }
  }

  const fundi = (
    <>
      <Butoni
        teksti={gati.length > 1 ? `Ndaj dokumentet (${gati.length})` : "Ndaj dokumentin"}
        ikona={{ ios: "square.and.arrow.up", android: "share" }}
        onPress={ndaj}
        duke_punuar={dukeNdare}
        jashtePune={gati.length === 0}
        hint={gati.length > 1 ? "Fleta e ndarjes hapet për secilin dokument, njëri pas tjetrit" : undefined}
      />
      <Butoni teksti="Hap Dosjen time" lloji="ghost" onPress={() => router.push("/dosja")} />
    </>
  );

  return (
    <Faqja fundi={fundi} rifresko={lexo}>
      <Stack.Screen options={{ title: "" }} />
      <View style={styles.koka}>
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
          Pakoja për
        </T>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.title} accessibilityRole="header" style={{ letterSpacing: gjurma(SHKALLA_TEKSTIT.title), lineHeight: 33 }}>
          {puna.titulli}
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
          {puna.kompania}, {puna.qyteti}
        </T>
      </View>
      {afati && !afati.kaloi && <PillGjendjeje teksti={`Afati: ${afati.teksti}`} />}
      <T madhesia={SHKALLA_TEKSTIT.vogel}>{pershkrimi}</T>

      <Lista>
        {kontrolli.map((r, i) => (
          <Rreshti
            key={r.lloji}
            ndares={i > 0}
            titulli={
              <View style={styles.rreshtiTitulli}>
                <Ikona
                  emri={r.dokumenti ? IKONAT.check : { ios: "xmark", android: "close" }}
                  madhesia={16}
                  ngjyra={r.dokumenti ? t.okTekst : t.keq}
                />
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} style={styles.flex}>
                  {EMRI_I_LLOJIT[r.lloji]}
                </T>
              </View>
            }
            nentitulli={
              <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.nen}>
                {r.dokumenti ? `${r.dokumenti.titulli} · nga Dosja ime` : `Mungon · ${r.arsyeja.toLowerCase()}`}
              </T>
            }
            djathtas={
              r.dokumenti ? null : (
                <Prekshme
                  accessibilityRole="button"
                  accessibilityLabel={`Shto ${EMRI_I_LLOJIT[r.lloji]}`}
                  onPress={() =>
                    router.push(r.lloji === "cv" ? "/cv" : { pathname: "/dosja", params: { lloji: r.lloji } })
                  }
                  style={[styles.shto, { backgroundColor: t.teksti }]}
                >
                  <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={t.sfondi}>
                    Shto
                  </T>
                </Prekshme>
              )
            }
          />
        ))}
      </Lista>
      <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
        {mungojne === 0
          ? "Gjithçka që kërkon shpallja është gati."
          : `${mungojne === 1 ? "Mungon 1 dokument" : `Mungojnë ${mungojne} dokumente`}. Lexuar nga teksti i shpalljes, pa AI: kontrolloje edhe te shpallja origjinale.`}
      </T>

      <View style={styles.privatesia}>
        <Ikona emri={IKONAT.kycja} madhesia={13} ngjyra={t.zbehur} />
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.flex}>
          {TEKSTI_I_PRIVATESISE} {PARALAJMERIMI_ID}
        </T>
      </View>
    </Faqja>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  karta: { gap: 10 },
  koka: { gap: 2, marginTop: 4 },
  rreshtiTitulli: { flexDirection: "row", alignItems: "center", gap: 8 },
  nen: { marginLeft: 24 },
  shto: { borderRadius: 999, paddingHorizontal: 16, minHeight: 36, alignItems: "center", justifyContent: "center" },
  privatesia: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
});
