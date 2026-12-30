// Bordi 101 · Punëdhënësit partnerë të qendrës (PP15): kompanitë e verifikuara në Karriera me pozitat e hapura,
// "Fto si partner" (kompania e pranon te tab-i i saj Kompania) dhe ftesa me mesazh për kompanitë që s'janë ende këtu.
import { useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Share, StyleSheet, View } from "react-native";

import { MesazhiNeQender } from "@/components/Kandidatet";

import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { ChipGjendjeje, Inicialet } from "@/components/rolet/Bordi";
import { PortaEVerifikimit, useOrganizata } from "@/components/rolet/Verifikimi";
import { KartaSkelet } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { Butoni, IKONAT, Lista, Rreshti, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { ftoPartnerin, kompanitePerQendren, type KompaniPartnere } from "@/lib/qendra";
import { useRrjeti } from "@/lib/rrjeti";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

export default function Partneret() {
  return (
    <PortaEVerifikimit lloji="qender">
      <ListaEPartnereve />
    </PortaEVerifikimit>
  );
}

function ListaEPartnereve() {
  const t = useTema();
  const njofto = useNjoftim();
  const { organizata } = useOrganizata();
  const [kompanite, setKompanite] = useState<KompaniPartnere[] | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [duke, setDuke] = useState<string | null>(null);
  const [rifreskim, setRifreskim] = useState(false);

  const ngarko = useCallback(async () => {
    try {
      setKompanite(await kompanitePerQendren());
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : "S'u lexuan kompanitë");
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

  async function fto(k: KompaniPartnere) {
    setDuke(k.id);
    try {
      await ftoPartnerin(k.id);
      prekja.sukses();
      njofto(`${k.emri} u ftua si partner`, "sukses");
      ngarko();
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ftua", "gabim");
    } finally {
      setDuke(null);
    }
  }

  function ftoMeMesazh() {
    Share.share({
      message: `${organizata?.emri ?? "Qendra e karrierës"} ju fton të bëheni partner në Karriera: publikoni pozita dhe praktika, shihni studentë të gatshëm për to (anonimisht, derisa ata të vendosin vetë) dhe ftojini në intervistë. Regjistrimi dhe verifikimi janë falas.`,
    }).catch(() => {});
  }

  const partnere = kompanite?.filter((k) => k.gjendja === "pranuar") ?? [];
  const teTjerat = kompanite?.filter((k) => k.gjendja !== "pranuar") ?? [];

  return (
    <TabScroll
      refreshing={rifreskim}
      onRefresh={async () => {
        setRifreskim(true);
        await ngarko();
        setRifreskim(false);
      }}
    >
      <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
        Kompanitë që punësojnë nga studentët e tu. Partnerët shohin studentët e dukshëm (anonimisht) dhe u dërgojnë ftesa.
      </T>
      <Butoni teksti="Fto kompani" ikona={IKONAT.plus} onPress={ftoMeMesazh} hint="Dërgo një mesazh me WhatsApp, email ose LinkedIn" />

      {kompanite === null ? (
        gabimi ? (
          <MesazhiNeQender titulli="S'u lexuan kompanitë" teksti={gabimi} butoni="Provo përsëri" onPress={ngarko} />
        ) : (
          <KartaSkelet />
        )
      ) : kompanite.length === 0 ? (
        <MesazhiNeQender titulli="Ende asnjë kompani e verifikuar" teksti="Kur kompanitë të verifikohen në Karriera, i sheh këtu." />
      ) : (
        <>
          {partnere.length > 0 && (
            <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
              Partnerët ({partnere.length})
            </T>
          )}
          {partnere.length > 0 && (
            <Lista>
              {partnere.map((k, i) => (
                <RreshtiIKompanise key={k.id} k={k} ndares={i > 0}>
                  <ChipGjendjeje teksti="Partner" />
                </RreshtiIKompanise>
              ))}
            </Lista>
          )}
          {teTjerat.length > 0 && (
            <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
              Kompani të verifikuara
            </T>
          )}
          {teTjerat.length > 0 && (
            <Lista>
              {teTjerat.map((k, i) => (
                <RreshtiIKompanise key={k.id} k={k} ndares={i > 0}>
                  {k.gjendja === "ftuar" ? (
                    <ChipGjendjeje teksti="Ftuar" lloji="neutral" />
                  ) : (
                    <Prekshme
                      onPress={() => fto(k)}
                      disabled={duke === k.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Fto ${k.emri} si partner`}
                      hitSlop={6}
                      style={[styles.fto, { backgroundColor: t.teksti, opacity: duke === k.id ? 0.5 : 1 }]}
                    >
                      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={t.sfondi}>
                        {k.gjendja === "refuzuar" ? "Fto sërish" : "Fto"}
                      </T>
                    </Prekshme>
                  )}
                </RreshtiIKompanise>
              ))}
            </Lista>
          )}
        </>
      )}
    </TabScroll>
  );
}

function RreshtiIKompanise({ k, children, ndares = false }: { k: KompaniPartnere; children?: ReactNode; ndares?: boolean }) {
  return (
    <Rreshti
      ndares={ndares}
      titulli={
        <View style={styles.kompania}>
          <Inicialet emri={k.emri} />
          <View style={styles.flex}>
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
              {k.emri} ✓
            </T>
            <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
              {`${k.pozita_te_hapura} ${k.pozita_te_hapura === 1 ? "pozitë e hapur" : "pozita të hapura"} · ${k.qyteti}`}
            </T>
          </View>
        </View>
      }
      djathtas={children}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  grupi: { paddingHorizontal: 6, marginTop: 6 },
  kompania: { flexDirection: "row", alignItems: "center", gap: 12 },
  fto: { height: 36, borderRadius: 999, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", minWidth: 64 },
});
