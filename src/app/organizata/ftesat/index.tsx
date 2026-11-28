// PP11 ekrani 65 · Pipeline-i i punëdhënësit: çdo ftesë me fazën (Ftuar · Pranuar · Intervistë · Ofertë · Punësuar),
// filtrat sipas fazës me numrin e vërtetë, dhe prekja hap bisedën. Kandidati mbetet "Kandidati #…" derisa ta ndajë vetë emrin.
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { MesazhiNeQender } from "@/components/Kandidatet";
import Prekshme from "@/components/Prekshme";
import RreshtiIFteses, { oraERreshtit } from "@/components/rolet/RreshtiIFteses";
import { PortaEVerifikimit } from "@/components/rolet/Verifikimi";
import { KartaSkelet } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { Karta, T } from "@/components/ui";
import { ftesatEPunedhenesit, type FtesaEPunedhenesit } from "@/lib/ftesat";
import { EMRAT_E_FAZAVE, FAZAT_AKTIVE, pershkrimiIFazes, type Faza } from "@/lib/pipeline";
import { prekja } from "@/lib/prekja";
import { useRrjeti } from "@/lib/rrjeti";
import { useTema } from "@/lib/tema";

type Filtri = "te_gjitha" | Faza;

export default function Pipeline() {
  return (
    <PortaEVerifikimit lloji="kompani">
      <ListaEPipelinit />
    </PortaEVerifikimit>
  );
}

function ListaEPipelinit() {
  const t = useTema();
  const [ftesat, setFtesat] = useState<FtesaEPunedhenesit[] | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [filtri, setFiltri] = useState<Filtri>("te_gjitha");
  const [rifreskim, setRifreskim] = useState(false);

  const ngarko = useCallback(async () => {
    try {
      setFtesat(await ftesatEPunedhenesit());
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : "S'u lexuan ftesat");
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );
  useRrjeti(() => {
    ngarko();
  });

  const numrat = useMemo(() => {
    const n = new Map<Filtri, number>([["te_gjitha", ftesat?.length ?? 0]]);
    for (const f of ftesat ?? []) n.set(f.faza, (n.get(f.faza) ?? 0) + 1);
    return n;
  }, [ftesat]);
  const teFiltruara = (ftesat ?? []).filter((f) => filtri === "te_gjitha" || f.faza === filtri);
  const filtrat: Filtri[] = ["te_gjitha", ...FAZAT_AKTIVE, "refuzuar"];

  return (
    <TabScroll
      refreshing={rifreskim}
      onRefresh={async () => {
        setRifreskim(true);
        await ngarko();
        setRifreskim(false);
      }}
    >
      {ftesat && ftesat.length > 0 && (
        <Karta style={styles.permbledhja}>
          <View style={styles.rrjeta}>
            {FAZAT_AKTIVE.map((f) => (
              <View key={f} style={styles.numri} accessible accessibilityLabel={`${numrat.get(f) ?? 0} ${EMRAT_E_FAZAVE[f]}`}>
                <T pesha="shumeTrashe" madhesia={20} maxFontSizeMultiplier={1.3}>
                  {numrat.get(f) ?? 0}
                </T>
                <T zbehur madhesia={11.5}>
                  {EMRAT_E_FAZAVE[f]}
                </T>
              </View>
            ))}
          </View>
        </Karta>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipet}>
        {filtrat.map((f) => {
          const aktiv = filtri === f;
          return (
            <Prekshme
              key={f}
              onPress={() => {
                prekja.zgjedhje();
                setFiltri(f);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: aktiv }}
              style={[styles.chip, { backgroundColor: aktiv ? t.teksti : t.karta2 }]}
            >
              <T pesha="gjysme" madhesia={13} ngjyra={aktiv ? t.sfondi : t.teksti}>
                {`${f === "te_gjitha" ? "Të gjitha" : EMRAT_E_FAZAVE[f]} ${numrat.get(f) ?? 0}`}
              </T>
            </Prekshme>
          );
        })}
      </ScrollView>

      {ftesat === null ? (
        gabimi ? (
          <MesazhiNeQender titulli="S'u lexuan ftesat" teksti={gabimi} butoni="Provo përsëri" onPress={ngarko} />
        ) : (
          <View style={styles.lista}>
            <KartaSkelet />
            <KartaSkelet />
          </View>
        )
      ) : ftesat.length === 0 ? (
        <MesazhiNeQender
          titulli="Ende asnjë ftesë"
          teksti={'Hapni një pozitë, zgjidhni një kandidat anonim dhe prekni "Fto". Kandidati vendos vetë kur e ndan emrin.'}
        />
      ) : teFiltruara.length === 0 ? (
        <T zbehur madhesia={14} style={styles.qender}>
          Asnjë ftesë në këtë fazë.
        </T>
      ) : (
        <View style={styles.lista}>
          {teFiltruara.map((f) => (
            <RreshtiIFteses
              key={f.id}
              href={{ pathname: "/organizata/ftesat/[id]", params: { id: f.id } }}
              titulli={f.emri ?? f.pseudonimi}
              nentitulli={f.mesazhi_fundit ? `${f.titulli} · ${f.mesazhi_fundit}` : f.titulli}
              faza={f.faza}
              mbyllur={f.bllokuar ? "Mbyllur" : f.faza === "refuzuar" ? pershkrimiIFazes("refuzuar", "punedhenesi", f.refuzoi) : null}
              ora={oraERreshtit(f.mesazhi_fundit_me)}
              tePalexuara={f.te_palexuara}
              inicialetNga={f.emri ?? f.pseudonimi.replace("Kandidati ", "")}
            />
          ))}
        </View>
      )}
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  permbledhja: { paddingVertical: 12 },
  rrjeta: { flexDirection: "row", gap: 4 },
  numri: { flex: 1, alignItems: "center", gap: 2 },
  chipet: { gap: 8, paddingVertical: 2 },
  chip: { borderRadius: 999, paddingHorizontal: 14, minHeight: 36, justifyContent: "center" },
  lista: { gap: 10 },
  qender: { textAlign: "center", marginTop: 12 },
});
