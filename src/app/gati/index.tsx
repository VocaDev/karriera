// "A jam gati?" për punët e mia (Genti, 28.11: "duhet të të çojë te punët që ke në Saved, sepse për to po përgatitesh").
// Lista: punët e ruajtura + ato që kanë tashmë një rezultat, secila me % ose "Kontrollo" dhe hapin e rrugës. Prekja hap
// /gati/[id] (aty pyetet para se të përdoret një kontroll). Butoni "A jam gati?" te detajet e punës mbetet si ishte.
import { Link, Stack, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import Monograma from "@/components/Monograma";
import Vizatimi from "@/components/Vizatimi";
import Prekshme from "@/components/Prekshme";
import { HAPAT, RrugaEVogel } from "@/components/RrugaEGatishmerise";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { gatishmeriaPerPune } from "@/lib/gati";
import { paInternet } from "@/lib/mesazhet";
import { eshteGabimKohe, eshteGabimRrjeti, KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { listoTeRuajturatMePune } from "@/lib/ruajtura";
import { lexoKeshinETeRuajturave } from "@/lib/ruajtura-kesh";
import { useTema } from "@/lib/tema";

import { bashkoPunetEMia, type PunaEMia } from "@/components/punetPerGatishmeri";

export default function GatiEMia() {
  const t = useTema();
  const [punet, setPunet] = useState<PunaEMia[] | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [rifreskim, setRifreskim] = useState(false);

  const lexo = useCallback(async () => {
    try {
      const [ruajtura, perqindjet] = await Promise.all([
        meKohe(listoTeRuajturatMePune(), KOHA_E_LEXIMIT),
        meKohe(gatishmeriaPerPune(), KOHA_E_LEXIMIT).catch(() => new Map<string, number>()),
      ]);
      setPunet(bashkoPunetEMia(ruajtura, perqindjet));
      setGabimi(null);
    } catch (e) {
      // Pa internet: punët e ruajtura që i pe herën e fundit (pa përqindje; ajo hapet te secila punë).
      const ngaTelefoni = eshteGabimRrjeti(e) || eshteGabimKohe(e) ? await lexoKeshinETeRuajturave() : null;
      if (ngaTelefoni?.length) setPunet((p) => p ?? bashkoPunetEMia(ngaTelefoni, new Map()));
      setGabimi(e instanceof Error ? e.message : "S'u lexuan punët e tua. Provo përsëri.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      lexo();
    }, [lexo]),
  );
  // Interneti u kthye: rilexon vetë.
  useRrjeti(() => {
    void lexo();
  });

  return (
    <ScrollView
      style={{ backgroundColor: t.sfondi }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.faqja}
      refreshControl={
        <RefreshControl
          refreshing={rifreskim}
          onRefresh={async () => {
            setRifreskim(true);
            await lexo();
            setRifreskim(false);
          }}
        />
      }
    >
      <Stack.Screen options={{ title: "A jam gati?" }} />
      {punet !== null && <ShiritiPaInternet teksti={paInternet("po t'i shfaqim punët që i pe herën e fundit").cfare} />}
      <T zbehur madhesia={14}>
        Punët që ke ruajtur janë ato për të cilat po përgatitesh. Prek njërën për të parë sa je gati.
      </T>

      {punet === null && !gabimi && (
        <Pulsi>
          <View style={styles.lista} accessibilityLabel="Po lexohen punët e tua">
            {[0, 1, 2].map((i) => (
              <Karta key={i} style={styles.skeleti}>
                <Vije gjeresia="60%" lartesia={16} />
                <Vije gjeresia="40%" lartesia={12} />
              </Karta>
            ))}
          </View>
        </Pulsi>
      )}

      {gabimi && punet === null && (
        <Karta style={styles.bosh}>
          <T pesha="trashe" madhesia={16}>
            S&apos;u lexuan punët e tua
          </T>
          <T zbehur madhesia={14}>
            {gabimi}
          </T>
          <Prekshme accessibilityRole="button" onPress={lexo} style={[styles.butoni, { backgroundColor: t.teksti }]}>
            <T pesha="trashe" madhesia={15} ngjyra={t.sfondi}>
              Provo përsëri
            </T>
          </Prekshme>
        </Karta>
      )}

      {punet !== null && punet.length === 0 && (
        // Gjendja bosh që fton (UX #9): vizatimi nga Unaza, një fjali çka është ky vend, një buton.
        <View style={styles.boshEMadhe}>
          <Vizatimi lloji="ruajtura" />
          <T pesha="trashe" madhesia={17} style={styles.qendroj}>
            Ende s&apos;ke punë të ruajtura
          </T>
          <T zbehur madhesia={14.5} style={styles.qendroj}>
            Punët që të pëlqejnë i mban këtu, me afatin e tyre, dhe sheh sa je gati për secilën. Te Punët, prek
            shenjën e ruajtjes në kartë.
          </T>
          <Link href="/pune" asChild>
            <Prekshme accessibilityRole="button" style={StyleSheet.flatten([styles.butoni, { backgroundColor: t.teksti }])}>
              <T pesha="trashe" madhesia={15} ngjyra={t.sfondi}>
                Shiko punët
              </T>
            </Prekshme>
          </Link>
        </View>
      )}

      {punet !== null && punet.length > 0 && (
        <View style={styles.lista}>
          {punet.map((p) => (
            <Link key={p.puna_id} href={{ pathname: "/gati/[id]", params: { id: p.puna_id } } as Href} asChild>
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel={`${p.titulli}, ${p.kompania}. ${p.perqindja !== null ? `${p.perqindja} për qind gati` : "Ende pa kontroll"}`}
              >
                <Karta style={styles.rreshti}>
                  <Monograma kompania={p.kompania} />
                  <View style={styles.flex}>
                    <T pesha="trashe" madhesia={16} numberOfLines={2}>
                      {p.titulli}
                    </T>
                    <T zbehur madhesia={13} numberOfLines={1}>
                      {p.kompania}
                      {p.ruajtur ? "" : " · nuk është e ruajtur"}
                    </T>
                    <RrugaEVogel tani={p.perqindja !== null ? 2 : 1} />
                  </View>
                  <View style={styles.djathtas}>
                    {p.perqindja !== null ? (
                      <>
                        <T pesha="shumeTrashe" madhesia={22} ngjyra={t.theksi} maxFontSizeMultiplier={1.2}>
                          {p.perqindja}%
                        </T>
                        <T zbehur madhesia={12}>
                          gati
                        </T>
                      </>
                    ) : (
                      <View style={[styles.kontrollo, { backgroundColor: t.karta2 }]}>
                        <T pesha="trashe" madhesia={13}>
                          Kontrollo
                        </T>
                      </View>
                    )}
                    <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
                  </View>
                </Karta>
              </Prekshme>
            </Link>
          ))}
          <T zbehur madhesia={12.5} style={styles.qendroj}>
            Rruga: {HAPAT.join(" → ")}
          </T>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { padding: 18, gap: 12, paddingBottom: 60 },
  lista: { gap: 10 },
  skeleti: { gap: 8 },
  bosh: { gap: 10, alignItems: "flex-start" },
  boshEMadhe: { gap: 12, alignItems: "center", paddingVertical: 28, paddingHorizontal: 12 },
  butoni: { borderRadius: 999, paddingVertical: 13, paddingHorizontal: 26, minHeight: 44, justifyContent: "center" },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12 },
  djathtas: { alignItems: "flex-end", gap: 2, flexDirection: "row" },
  kontrollo: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6 },
  qendroj: { textAlign: "center" },
});
