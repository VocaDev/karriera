// C1 / bordi 69 · Ftesat dhe bisedat e kërkuesit: "Kërkesat" si karta me "Më intereson" / "Jo tani" (pëlqimi i
// dyfishtë), pastaj "Bisedat". Ti mbetesh anonim.
import { Stack, useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import KartaENjoftimeve from "@/components/KartaENjoftimeve";
import { MesazhiNeQender } from "@/components/Kandidatet";
import { useNjoftim } from "@/components/Njoftimet";
import { Aftesia, Aftesite, ChipGjendjeje, Inicialet } from "@/components/rolet/Bordi";
import RreshtiIFteses, { oraERreshtit } from "@/components/rolet/RreshtiIFteses";
import VetemKerkuesi from "@/components/rolet/VetemKerkuesi";
import Prekshme from "@/components/Prekshme";
import { KartaSkelet } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { Butoni, IKONAT, Ikona, Karta, T } from "@/components/ui";
import Vizatimi from "@/components/Vizatimi";
import { ftesatEMia, ndryshoFazen, type FtesaIme } from "@/lib/ftesat";
import { GabimPaAktivizim } from "@/lib/organizata";
import { pershkrimiIFazes } from "@/lib/pipeline";
import { EMRI_I_LLOJIT } from "@/lib/rolet-logjika";
import { prekja } from "@/lib/prekja";
import { useRrjeti } from "@/lib/rrjeti";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

export default function Ftesat() {
  return (
    <VetemKerkuesi>
      <Stack.Screen options={{ title: "Ftesat dhe bisedat" }} />
      <FtesatEMia />
    </VetemKerkuesi>
  );
}

function FtesatEMia() {
  const t = useTema();
  const router = useRouter();
  const [ftesat, setFtesat] = useState<FtesaIme[] | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [rifreskim, setRifreskim] = useState(false);

  const ngarko = useCallback(async () => {
    try {
      setFtesat(await ftesatEMia());
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof GabimPaAktivizim ? "Ftesat s'janë aktivizuar ende në server." : e instanceof Error ? e.message : "S'u lexuan ftesat");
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

  const kerkesat = ftesat?.filter((f) => f.faza === "ftuar" && !f.bllokuar) ?? [];
  const bisedat = ftesat?.filter((f) => !(f.faza === "ftuar" && !f.bllokuar)) ?? [];

  return (
    <TabScroll
      refreshing={rifreskim}
      onRefresh={async () => {
        setRifreskim(true);
        await ngarko();
        setRifreskim(false);
      }}
    >
      <View style={[styles.shiriti, { backgroundColor: t.karta2 }]}>
        <Ikona emri={IKONAT.kycja} madhesia={15} ngjyra={t.zbehur} />
        <T zbehur madhesia={13} style={styles.flex}>
          Kompanitë të shohin si &quot;Kandidati #…&quot;. Emrin dhe kontaktin i ndan vetëm ti, kur të duash.
        </T>
      </View>

      {/* Pas ftesës së parë, një herë: a të njoftojmë kur të shkruan një kompani (leja kërkohet vetëm me prekje). */}
      {ftesat !== null && <KartaENjoftimeve ftesat={ftesat.length} />}

      {ftesat === null ? (
        gabimi ? (
          <MesazhiNeQender titulli="S'u lexuan ftesat" teksti={gabimi} butoni="Provo përsëri" onPress={ngarko} />
        ) : (
          <View style={styles.lista} accessible accessibilityLabel="Po lexohen ftesat">
            <KartaSkelet />
            <KartaSkelet />
          </View>
        )
      ) : ftesat.length === 0 ? (
        // Gjendja bosh (UX #9): vizatimi, çka është ky vend, dhe një veprim. Dukshmëria ndizet te Profili.
        <View style={styles.bosh}>
          <Vizatimi lloji="ftesat" />
          <T pesha="trashe" madhesia={16} style={styles.qendroj}>
            Kur një kompani e verifikuar të fton, e sheh këtu. Ti mbetesh anonim.
          </T>
          <T zbehur madhesia={14} style={styles.qendroj}>
            Kompanitë të gjejnë vetëm kur e lejon te Profili: &quot;Lejo punëdhënësit të më shohin anonimisht&quot;.
          </T>
          <Prekshme
            accessibilityRole="button"
            accessibilityHint="Hap Profilin, ku e ndez dukshmërinë"
            onPress={() => {
              prekja.zgjedhje();
              router.push("/profili" as Href);
            }}
            style={[styles.butoni, { backgroundColor: t.teksti }]}
          >
            <T pesha="trashe" madhesia={15} ngjyra={t.sfondi}>
              Lejo kompanitë të më gjejnë
            </T>
          </Prekshme>
        </View>
      ) : (
        <>
          {kerkesat.length > 0 && (
            <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
              Kërkesat ({kerkesat.length})
            </T>
          )}
          {kerkesat.map((f) => (
            <KartaEKerkeses key={f.id} ftesa={f} onNdryshuar={ngarko} />
          ))}
          {bisedat.length > 0 && (
            <T pesha="gjysme" madhesia={13} zbehur style={styles.grupi} accessibilityRole="header">
              Bisedat
            </T>
          )}
          {bisedat.map((f) => (
            <RreshtiIFteses
              key={f.id}
              href={{ pathname: "/ftesat/[id]", params: { id: f.id } }}
              titulli={`${f.kompania}${f.kompania_verifikuar ? " ✓" : ""}`}
              nentitulli={f.mesazhi_fundit ? `${f.titulli} · ${f.mesazhi_fundit}` : f.titulli}
              faza={f.faza}
              mbyllur={f.bllokuar ? "Mbyllur" : f.faza === "refuzuar" ? pershkrimiIFazes("refuzuar", "kandidati", f.refuzoi) : null}
              ora={oraERreshtit(f.mesazhi_fundit_me)}
              tePalexuara={f.te_palexuara}
              inicialetNga={f.kompania}
            />
          ))}
        </>
      )}
    </TabScroll>
  );
}

/**
 * Bordi 69 · një ftesë që pret përgjigje: kompania ✓ me inicialet, puna dhe qyteti, mesazhi i kompanisë, çka ndodh
 * kur pranon (pëlqimi i dyfishtë) dhe dy butonat. Paga dhe oraret e bordit s'ekzistojnë ende te ftesa: s'shfaqen.
 */
function KartaEKerkeses({ ftesa, onNdryshuar }: { ftesa: FtesaIme; onNdryshuar: () => void }) {
  const router = useRouter();
  const njofto = useNjoftim();
  const [duke, setDuke] = useState<"pranuar" | "refuzuar" | null>(null);
  const praktike = ftesa.lloji === "praktike";

  async function pergjigju(faza: "pranuar" | "refuzuar") {
    setDuke(faza);
    try {
      await ndryshoFazen(ftesa.id, faza);
      prekja.sukses();
      if (faza === "pranuar" && praktike && ftesa.puna_id) {
        // Bordi 69c: pranimi hap intervistën praktike për këtë punë; nota i shfaqet kompanisë te lista.
        njofto("Ftesa u pranua. Nis intervista.", "sukses");
        router.push({ pathname: "/intervista", params: { puna: ftesa.puna_id } } as unknown as Href);
      } else if (faza === "pranuar") {
        njofto("Ftesa u pranua", "sukses");
        router.push({ pathname: "/ftesat/[id]", params: { id: ftesa.id } });
      } else {
        njofto("U refuzua. Kompania sheh vetëm që s'je i lirë tani.", "sukses");
      }
      onNdryshuar();
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ruajt", "gabim");
    } finally {
      setDuke(null);
    }
  }

  return (
    <Karta style={styles.kerkesa}>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel={`${ftesa.kompania}${ftesa.kompania_verifikuar ? ", e verifikuar" : ""}. ${ftesa.titulli}. Hap ftesën`}
        onPress={() => router.push({ pathname: "/ftesat/[id]", params: { id: ftesa.id } })}
        style={styles.kompania}
      >
        <Inicialet emri={ftesa.kompania} />
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            {`${ftesa.kompania}${ftesa.kompania_verifikuar ? " ✓" : ""}`}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} numberOfLines={2}>
            {[ftesa.titulli, ftesa.qyteti].filter(Boolean).join(" · ")}
          </T>
        </View>
        {ftesa.te_palexuara && <ChipGjendjeje teksti="E re" lloji="neutral" />}
      </Prekshme>
      <Aftesite>
        <Aftesia teksti={EMRI_I_LLOJIT[ftesa.lloji]} />
        {ftesa.qyteti ? <Aftesia teksti={ftesa.qyteti} /> : null}
      </Aftesite>
      {ftesa.mesazhi_fundit ? <T madhesia={SHKALLA_TEKSTIT.vogel}>{`"${ftesa.mesazhi_fundit}"`}</T> : null}
      <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
        {praktike
          ? "Praktiko intervistën për këtë pozitë. Kompania sheh vetëm notën, jo përgjigjet, dhe ti mbetesh anonim."
          : "Nëse pranon, bisedoni këtu dhe mbetesh anonim. Emrin dhe kontaktin i ndan vetëm ti, kur ta zgjedhësh."}
      </T>
      <View style={styles.butonat}>
        <Butoni
          teksti={praktike ? "Praktiko tani" : "Më intereson"}
          duke_punuar={duke === "pranuar"}
          onPress={() => pergjigju("pranuar")}
          style={styles.flex}
        />
        <Butoni teksti="Jo tani" lloji="soft" duke_punuar={duke === "refuzuar"} onPress={() => pergjigju("refuzuar")} style={styles.flex} />
      </View>
    </Karta>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shiriti: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, padding: 12 },
  lista: { gap: 10 },
  bosh: { alignItems: "center", gap: 8, paddingTop: 24, paddingHorizontal: 8 },
  qendroj: { textAlign: "center" },
  butoni: { marginTop: 8, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 26, minHeight: 44, justifyContent: "center" },
  grupi: { paddingHorizontal: 6, marginTop: 6 },
  kerkesa: { gap: 10 },
  kompania: { flexDirection: "row", alignItems: "center", gap: 12 },
  butonat: { flexDirection: "row", gap: 8 },
});
