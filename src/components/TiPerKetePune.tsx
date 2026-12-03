// "Ti për këtë punë" (Shkëndija, Genti 03.12; bordi 11): përshtatja jote me këtë punë, para se të aplikosh. Numri, ndryshimi
// nga kontrolli i kaluar, rruga, çka ke dhe çka të mungon, dhe një rresht për "Pse ky numër". Vetëm paraqitje: të dhënat
// vijnë nga lexoKartenEPunes (rezultati i vërtetë i "A jam gati?"). Pa rezultat s'shfaqet; gjatë leximit del skeleti.
import { StyleSheet, View } from "react-native";

import EtiketaEAftesise from "@/components/EtiketaEAftesise";
import { dataEPlote } from "@/components/GatiPjeset";
import Prekshme from "@/components/Prekshme";
import { RrugaEMadhe } from "@/components/RrugaEGatishmerise";
import { Pulsi, Vije } from "@/components/Skeleti";
import { Chip, IKONAT, Ikona, Karta, NumriIGatishmerise, T } from "@/components/ui";
import type { KartaEPunes } from "@/lib/karta-e-punes";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

/** Sa etiketa shfaqen për secilën grup; pjesa tjetër del si "+N" dhe lista e plotë është te "Pse ky numër". */
const SA_ETIKETA = 6;

export default function TiPerKetePune({ karta, onHap }: { karta: KartaEPunes; onHap: () => void }) {
  const t = useTema();
  const { rezultati, ndryshimi, hapi } = karta;
  const nga = rezultati.burimi === "intervista" ? "Pas intervistës" : "Nga CV-ja";
  const mungon = rezultati.mungon;
  const titulliIMungesave =
    mungon.length === 0 ? "Asgjë thelbësore s'të mungon" : mungon.length === 1 ? "1 gjë për ta mbyllur" : `${mungon.length} gjëra për t'i mbyllur`;
  return (
    <Karta style={styles.karta}>
      <View
        style={styles.siper}
        accessible
        accessibilityLabel={`${rezultati.perqindja} për qind gati për këtë punë. ${nga}, ${dataEPlote(rezultati.krijuar_me)}${
          ndryshimi !== null && ndryshimi > 0 ? `. Plus ${ndryshimi} nga kontrolli i kaluar` : ""
        }`}
      >
        <NumriIGatishmerise perqindja={rezultati.perqindja} madhesia={SHKALLA_TEKSTIT.gatiMadh} />
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.kartes}>
            gati për këtë punë
          </T>
          {ndryshimi !== null && ndryshimi > 0 && (
            <T pesha="trashe" madhesia={13} ngjyra={t.okTekst}>
              +{ndryshimi} nga kontrolli i kaluar
            </T>
          )}
          {ndryshimi === 0 && (
            <T zbehur madhesia={13}>
              Njësoj si kontrolli i kaluar
            </T>
          )}
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            {nga} · {dataEPlote(rezultati.krijuar_me)}
          </T>
        </View>
      </View>
      <RrugaEMadhe tani={hapi} />
      <View style={[styles.vija, { backgroundColor: t.vija }]} />
      {rezultati.ke.length > 0 && (
        <View style={styles.grupi}>
          <T pesha="trashe" madhesia={14}>
            Çka ke · {rezultati.ke.length}
          </T>
          <View style={styles.etiketat}>
            {rezultati.ke.slice(0, SA_ETIKETA).map((k, i) => (
              <EtiketaEAftesise key={`ke-${i}-${k.aftesia}`} teksti={k.aftesia} lloji="ke" />
            ))}
            {rezultati.ke.length > SA_ETIKETA && <Chip teksti={`+${rezultati.ke.length - SA_ETIKETA}`} />}
          </View>
        </View>
      )}
      <View style={styles.grupi}>
        <T pesha="trashe" madhesia={14}>
          {titulliIMungesave}
        </T>
        {mungon.length > 0 && (
          <View style={styles.etiketat}>
            {mungon.slice(0, SA_ETIKETA).map((m, i) => (
              <EtiketaEAftesise key={`mungon-${i}-${m.aftesia}`} teksti={m.aftesia} lloji="mungon" />
            ))}
            {mungon.length > SA_ETIKETA && <Chip teksti={`+${mungon.length - SA_ETIKETA}`} />}
          </View>
        )}
      </View>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel="Pse ky numër dhe si ta mbyllësh"
        accessibilityHint="Hapet rezultati i plotë, pa e kontrolluar përsëri"
        onPress={onHap}
        style={[styles.lidhja, { borderTopColor: t.vija }]}
      >
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel} style={styles.flex}>
          Pse ky numër dhe si ta mbyllësh
        </T>
        <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
      </Prekshme>
    </Karta>
  );
}

/** Skeleti me formën e kartës (numri, rruga, dy grupe etiketash, rreshti i fundit): faqja s'kërcen kur vjen rezultati. */
export function TiPerKetePuneSkeleti() {
  return (
    <Pulsi>
      <Karta style={styles.karta}>
        <View style={styles.siper} accessibilityLabel="Po lexohet gatishmëria jote për këtë punë" accessible>
          <Vije gjeresia={92} lartesia={58} rrezja={12} />
          <View style={styles.flex}>
            <Vije gjeresia="70%" lartesia={16} />
            <Vije gjeresia="55%" lartesia={13} />
            <Vije gjeresia="45%" lartesia={12} />
          </View>
        </View>
        <Vije gjeresia="100%" lartesia={50} />
        <Vije gjeresia="100%" lartesia={1} rrezja={1} />
        <Vije gjeresia="35%" lartesia={14} />
        <View style={styles.etiketat}>
          <Vije gjeresia={110} lartesia={32} rrezja={10} />
          <Vije gjeresia={96} lartesia={32} rrezja={10} />
        </View>
        <Vije gjeresia="50%" lartesia={14} />
        <View style={styles.etiketat}>
          <Vije gjeresia={120} lartesia={32} rrezja={10} />
          <Vije gjeresia={92} lartesia={32} rrezja={10} />
        </View>
        <Vije gjeresia="100%" lartesia={44} />
      </Karta>
    </Pulsi>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  karta: { gap: 12 },
  siper: { flexDirection: "row", alignItems: "center", gap: 14 },
  vija: { height: StyleSheet.hairlineWidth },
  grupi: { gap: 7 },
  etiketat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  lidhja: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 4 },
});
