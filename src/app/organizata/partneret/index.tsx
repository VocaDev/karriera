// Bordi 101 · Punëdhënësit partnerë të qendrës (PP15): kompanitë e verifikuara në Karriera me pozitat e hapura,
// "Fto si partner" (kompania e pranon te tab-i i saj Kompania) dhe ftesa me mesazh për kompanitë që s'janë ende këtu.
import { useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Share, StyleSheet, View } from "react-native";

import { MesazhiNeQender } from "@/components/Kandidatet";
import { ButoniKryesor } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { PortaEVerifikimit, useOrganizata } from "@/components/rolet/Verifikimi";
import { KartaSkelet } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { Chip, Karta, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { ftoPartnerin, kompanitePerQendren, type KompaniPartnere } from "@/lib/qendra";
import { useTema } from "@/lib/tema";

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
      <Karta style={styles.karta}>
        <T pesha="trashe" madhesia={16}>
          Fto një kompani që s&apos;është ende në Karriera
        </T>
        <T zbehur madhesia={13.5}>
          Dërgoju një mesazh me WhatsApp, email ose LinkedIn. Pasi të regjistrohen dhe t&apos;i verifikojmë, i sheh këtu dhe i fton si partnerë.
        </T>
        <ButoniKryesor teksti="Dërgo ftesën me mesazh" onPress={ftoMeMesazh} />
      </Karta>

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
          {partnere.map((k) => (
            <RreshtiIKompanise key={k.id} k={k} />
          ))}
          {teTjerat.length > 0 && (
            <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
              Kompani të verifikuara
            </T>
          )}
          {teTjerat.map((k) => (
            <RreshtiIKompanise key={k.id} k={k}>
              {k.gjendja === "ftuar" ? (
                <Chip teksti="Ftuar" />
              ) : (
                <Prekshme
                  onPress={() => fto(k)}
                  disabled={duke === k.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Fto ${k.emri} si partner`}
                  style={[styles.fto, { backgroundColor: t.teksti, opacity: duke === k.id ? 0.5 : 1 }]}
                >
                  <T pesha="trashe" madhesia={13.5} ngjyra={t.sfondi}>
                    {k.gjendja === "refuzuar" ? "Fto sërish" : "Fto"}
                  </T>
                </Prekshme>
              )}
            </RreshtiIKompanise>
          ))}
        </>
      )}
    </TabScroll>
  );
}

function RreshtiIKompanise({ k, children }: { k: KompaniPartnere; children?: ReactNode }) {
  return (
    <Karta style={styles.rreshti}>
      <View style={styles.flex}>
        <T pesha="gjysme" madhesia={15.5}>
          {k.emri} ✓
        </T>
        <T zbehur madhesia={13}>
          {`${k.qyteti} · ${k.pozita_te_hapura} ${k.pozita_te_hapura === 1 ? "pozitë e hapur" : "pozita të hapura"}`}
        </T>
      </View>
      {children}
    </Karta>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  karta: { gap: 8 },
  grupi: { paddingHorizontal: 6, marginTop: 6 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  fto: { borderRadius: 999, paddingHorizontal: 18, minHeight: 40, alignItems: "center", justifyContent: "center" },
});
