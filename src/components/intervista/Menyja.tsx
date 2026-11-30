// Pjesët e Stërvitjes nën "Dhomë" (bordi 44 dhe 44b): karta e rrugës, "Notat e tua" dhe "3 hapat e radhës".
// Vetëm paraqitje: të dhënat i jep ekrani. Portokallia është vetëm për progres (rruga dhe nota e fundit).
import { StyleSheet, View } from "react-native";

import { RrugaEMadhe } from "@/components/RrugaEGatishmerise";
import { Karta, Lista, NumriIGatishmerise, PillGjendjeje, T } from "@/components/ui";
import type { EcuriaENotave } from "@/lib/intervista/heroi";
import type { RrugaEPunes } from "@/lib/intervista/rruga";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const meShenje = (n: number) => `${n > 0 ? "+" : ""}${n}`;

export function KartaERruges({ kompania, rruga }: { kompania: string; rruga: RrugaEPunes }) {
  const t = useTema();
  const { perqindja, ndryshimi, hapi } = rruga;
  return (
    <Karta style={styles.rruga}>
      <View
        style={styles.rreshtiLart}
        accessible
        accessibilityLabel={`${kompania}: ${perqindja} për qind gati${ndryshimi ? `, ${meShenje(ndryshimi)} nga kontrolli i kaluar` : ""}`}
      >
        <T pesha="trashe" madhesia={14} numberOfLines={2} style={styles.flex}>
          {kompania}
        </T>
        <NumriIGatishmerise perqindja={perqindja} madhesia={SHKALLA_TEKSTIT.gatiVogel} />
        <T madhesia={14}>gati</T>
        {!!ndryshimi && (
          <T pesha="trashe" madhesia={12.5} ngjyra={ndryshimi > 0 ? t.okTekst : t.zbehur}>
            {meShenje(ndryshimi)}
          </T>
        )}
      </View>
      {/* Rruga del pak më e gjerë se teksti i kartës, që pesë emrat ("Përputhja") të mos priten në 375 pt. */}
      <View style={styles.eGjere}>
        <RrugaEMadhe tani={hapi} />
      </View>
    </Karta>
  );
}

/** Trendi i notave (bordi 31 si grafik): del vetëm me të paktën dy nota. */
export function NotatETua({ ecuria }: { ecuria: EcuriaENotave }) {
  const t = useTema();
  const { shtyllat, ndryshimi } = ecuria;
  if (ndryshimi === null) return null;
  return (
    <Karta style={styles.notat}>
      <View style={styles.rreshtiLart}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} style={styles.flex}>
          Notat e tua
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
          {shtyllat.length} të fundit
        </T>
      </View>
      <PillGjendjeje ok={ndryshimi >= 0} teksti={`Nga e para deri te e fundit: ${meShenje(ndryshimi)} pikë`} />
      <View style={styles.grafiku} accessible accessibilityLabel={`Notat: ${shtyllat.map((s) => `${s.nota} më ${s.data}`).join(", ")}`}>
        {shtyllat.map((s, i) => (
          <View key={s.id} style={styles.shtylla}>
            <T pesha="shumeTrashe" madhesia={14} maxFontSizeMultiplier={1.3} style={styles.numra}>
              {s.nota}
            </T>
            <View
              style={[styles.mbushja, { height: Math.max(4, s.nota * 0.72), backgroundColor: i === shtyllat.length - 1 ? t.theksi : t.karta2 }]}
            />
            <T zbehur pesha="gjysme" madhesia={11.5} maxFontSizeMultiplier={1.3}>
              {s.data}
            </T>
          </View>
        ))}
      </View>
      <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
        Vlerësim praktik i AI-së, jo parashikim punësimi.
      </T>
    </Karta>
  );
}

export function HapatERadhes({ hapat, burimi }: { hapat: string[]; burimi: string }) {
  const t = useTema();
  if (hapat.length === 0) return null;
  return (
    <View style={styles.hapat}>
      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} accessibilityRole="header">
        3 hapat e radhës
      </T>
      <Lista>
        {hapat.map((h, i) => (
          <View
            key={`${i}-${h}`}
            style={[styles.hapi, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}
            accessible
            accessibilityLabel={`Hapi ${i + 1}: ${h}`}
          >
            <View style={[styles.numri, { backgroundColor: t.teksti }]}>
              <T pesha="shumeTrashe" madhesia={12} ngjyra={t.sfondi} maxFontSizeMultiplier={1.2}>
                {i + 1}
              </T>
            </View>
            <T madhesia={14.5} style={styles.flex}>
              {h}
            </T>
          </View>
        ))}
      </Lista>
      <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
        {burimi}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rruga: { gap: 4, paddingVertical: 13 },
  eGjere: { marginHorizontal: -10 },
  rreshtiLart: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  notat: { gap: 10 },
  grafiku: { flexDirection: "row", alignItems: "flex-end", gap: 14 },
  shtylla: { flex: 1, alignItems: "center", gap: 6 },
  mbushja: { alignSelf: "stretch", borderRadius: 8 },
  numra: { fontVariant: ["tabular-nums"] },
  hapat: { gap: 10 },
  hapi: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 12, paddingHorizontal: 16 },
  numri: { minWidth: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
