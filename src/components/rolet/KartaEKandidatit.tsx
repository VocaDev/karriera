// Karta e kandidatit anonim te lista e ngushtë e një pozite (bordi 61): renditja, etiketa, % (portokalli = progres),
// aftësitë (✓ / –), përmbledhja anonime e CV-së dhe veprimi: "Fto" ose faza e ftesës. Prekja e kartës hap raportin.
import { Link } from "expo-router";
import { StyleSheet, View } from "react-native";

import { EtiketaEAftesise } from "@/components/Kandidatet";
import Prekshme from "@/components/Prekshme";
import { Chip, T } from "@/components/ui";
import type { KandidatIPozites } from "@/lib/ftesat";
import { EMRAT_E_FAZAVE } from "@/lib/pipeline";
import { arsyejaERenditjes } from "@/lib/renditja";
import { MIN_PREKJA, useTema } from "@/lib/tema";

export function pershkrimiICV(k: KandidatIPozites): string | null {
  if (!k.cv) return null;
  const pjeset = [
    `CV ${k.cv.nota}/100`,
    `${k.cv.pervoja} ${k.cv.pervoja === 1 ? "përvojë" : "përvoja"}`,
    `${k.cv.projektet} ${k.cv.projektet === 1 ? "projekt" : "projekte"}`,
  ];
  if (k.cv.gjuhet.length) pjeset.push(k.cv.gjuhet.join(", "));
  return pjeset.join(" · ");
}

export default function KartaEKandidatit({
  kandidati,
  renditja,
  onFto,
}: {
  kandidati: KandidatIPozites;
  renditja: number;
  onFto: () => void;
}) {
  const t = useTema();
  const cv = pershkrimiICV(kandidati);
  return (
    <View style={[styles.karta, { backgroundColor: t.karta, shadowColor: t.hija }]}>
      <Link href={{ pathname: "/kandidati/[kodi]", params: { kodi: kandidati.kodi, puna: kandidati.puna_id } }} asChild>
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel={`${renditja}. ${kandidati.etiketa}. ${arsyejaERenditjes(kandidati)}${cv ? `. ${cv}` : ""}`}
          accessibilityHint="Hap raportin anonim"
          style={styles.lart}
        >
          <View style={[styles.renditja, { backgroundColor: t.karta2 }]}>
            <T pesha="trashe" madhesia={14}>
              {renditja}
            </T>
          </View>
          <View style={styles.flex}>
            <T pesha="trashe" madhesia={16}>
              {kandidati.etiketa}
            </T>
            <T zbehur madhesia={12.5} numberOfLines={2}>
              {kandidati.intervista_nota !== null ? `intervistë praktike ${kandidati.intervista_nota}/100` : "pa intervistë praktike ende"}
              {cv ? ` · ${cv}` : ""}
            </T>
          </View>
          <T pesha="shumeTrashe" madhesia={22} ngjyra={t.theksi} maxFontSizeMultiplier={1.3}>
            {kandidati.perqindja}
            <T pesha="trashe" madhesia={13} zbehur>
              %
            </T>
          </T>
        </Prekshme>
      </Link>
      {(kandidati.ke.length > 0 || kandidati.mungon.length > 0) && (
        <View style={styles.aftesite}>
          {kandidati.ke.slice(0, 4).map((a) => (
            <EtiketaEAftesise key={`ke-${a}`} teksti={a} ka />
          ))}
          {kandidati.mungon.slice(0, 3).map((a) => (
            <EtiketaEAftesise key={`mu-${a}`} teksti={a} ka={false} />
          ))}
        </View>
      )}
      <View style={styles.poshte}>
        {kandidati.ftesa_id && kandidati.faza ? (
          <Link href={{ pathname: "/organizata/ftesat/[id]", params: { id: kandidati.ftesa_id } }} asChild>
            <Prekshme accessibilityRole="button" accessibilityLabel={`Ftesa: ${EMRAT_E_FAZAVE[kandidati.faza]}. Hap bisedën`} style={styles.faza}>
              <Chip teksti={`Ftesa · ${EMRAT_E_FAZAVE[kandidati.faza]}`} aktiv={kandidati.faza === "punesuar"} />
              <T pesha="gjysme" madhesia={13.5}>
                Hap bisedën
              </T>
            </Prekshme>
          </Link>
        ) : (
          <Prekshme
            onPress={onFto}
            accessibilityRole="button"
            accessibilityLabel={`Fto ${kandidati.etiketa}`}
            style={[styles.fto, { backgroundColor: t.teksti }]}
          >
            <T pesha="trashe" madhesia={14} ngjyra={t.sfondi}>
              Fto
            </T>
          </Prekshme>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  karta: {
    gap: 10,
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  lart: { flexDirection: "row", alignItems: "center", gap: 12 },
  renditja: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  aftesite: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  poshte: { flexDirection: "row", justifyContent: "flex-end" },
  faza: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: MIN_PREKJA },
  fto: { borderRadius: 999, paddingHorizontal: 22, minHeight: MIN_PREKJA, minWidth: 88, alignItems: "center", justifyContent: "center" },
});
