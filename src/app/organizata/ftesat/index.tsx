// PP11 ekrani 65 · Pipeline-i i punëdhënësit: çdo ftesë me fazën (Ftuar · Pranuar · Intervistë · Ofertë · Punësuar),
// filtrat sipas fazës me numrin e vërtetë, grupet sipas fazës si në bord (`.kgroup` / `.kcard`), prekja hap bisedën. Kandidati mbetet "Kandidati #…" derisa ta ndajë vetë emrin.
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { MesazhiNeQender } from "@/components/Kandidatet";
import { GrupiIPipelinit, KartaEPipelinit } from "@/components/rolet/Bordi";
import { oraERreshtit } from "@/components/rolet/RreshtiIFteses";
import { PortaEVerifikimit } from "@/components/rolet/Verifikimi";
import { KartaSkelet } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { ChipFiltri, T } from "@/components/ui";
import { ftesatEPunedhenesit, type FtesaEPunedhenesit } from "@/lib/ftesat";
import { EMRAT_E_FAZAVE, FAZAT_AKTIVE, pershkrimiIFazes, type Faza } from "@/lib/pipeline";
import { prekja } from "@/lib/prekja";
import { useRrjeti } from "@/lib/rrjeti";
import { SHKALLA_TEKSTIT, useTema, type Tema } from "@/lib/tema";

const RENDI: readonly Faza[] = [...FAZAT_AKTIVE, "refuzuar"];

/** Vija majtas e kartës (bordi `.kcard`): portokalli për fazat në lëvizje, e gjelbër kur pranohet / punësohet. */
function ngjyraEFazes(f: Faza, t: Tema): string {
  if (f === "pranuar" || f === "punesuar") return t.ok;
  if (f === "refuzuar") return t.zbehur;
  return t.theksi;
}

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
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipet}>
        {filtrat.map((f) => (
          <ChipFiltri
            key={f}
            teksti={f === "te_gjitha" ? "Të gjitha" : EMRAT_E_FAZAVE[f]}
            numri={numrat.get(f) ?? 0}
            aktiv={filtri === f}
            onPress={() => {
              prekja.zgjedhje();
              setFiltri(f);
            }}
          />
        ))}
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
        // Bordi 65: një grup për çdo fazë (`.kgroup`), kartat me vijë majtas me ngjyrën e fazës (`.kcard`).
        <View style={styles.grupet}>
          {RENDI.map((faza) => {
            const teFazes = teFiltruara.filter((f) => f.faza === faza);
            if (teFazes.length === 0) return null;
            return (
              <GrupiIPipelinit key={faza} emri={EMRAT_E_FAZAVE[faza]} numri={teFazes.length}>
                {teFazes.map((f) => {
                  const mbyllur = f.bllokuar ? "Mbyllur" : f.faza === "refuzuar" ? pershkrimiIFazes("refuzuar", "punedhenesi", f.refuzoi) : null;
                  const pershkrimi = [mbyllur ?? f.titulli, f.mesazhi_fundit].filter(Boolean).join(" · ");
                  return (
                    <KartaEPipelinit
                      key={f.id}
                      href={{ pathname: "/organizata/ftesat/[id]", params: { id: f.id } }}
                      ngjyraEVijes={ngjyraEFazes(f.faza, t)}
                      etiketa={`${f.emri ?? f.pseudonimi}. ${pershkrimi}.${f.te_palexuara ? " Ka diçka të re." : ""} Hap bisedën`}
                    >
                      <View style={styles.flex}>
                        <T pesha={f.te_palexuara ? "trashe" : "gjysme"} madhesia={SHKALLA_TEKSTIT.body} numberOfLines={1}>
                          {f.emri ? `${f.emri} · ${f.pseudonimi.replace("Kandidati ", "")}` : f.pseudonimi}
                        </T>
                        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} numberOfLines={2}>
                          {pershkrimi}
                        </T>
                      </View>
                      <View style={styles.djathtas}>
                        <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>{oraERreshtit(f.mesazhi_fundit_me)}</T>
                        {f.te_palexuara && <View style={[styles.pika, { backgroundColor: t.teksti }]} />}
                      </View>
                    </KartaEPipelinit>
                  );
                })}
              </GrupiIPipelinit>
            );
          })}
        </View>
      )}
    </TabScroll>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  chipet: { gap: 8, paddingVertical: 4, paddingHorizontal: 2 },
  lista: { gap: 10 },
  grupet: { gap: 14 },
  djathtas: { alignItems: "flex-end", gap: 6 },
  pika: { width: 9, height: 9, borderRadius: 5 },
  qender: { textAlign: "center", marginTop: 12 },
});
