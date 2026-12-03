// Rruga e gatishmërisë me emra (shenja e drejtimit D, bordi: `.trk` te kartat dhe `.trk.lg` te Sot / "A jam gati?").
// CV → Përputhja → Intervista → Mëso → Gati. `tani` = indeksi i hapit ku je (0–4); hapat para tij janë bërë.
// Pa emra, rruga ishte vetëm pika: ideja kryesore e app-it s'lexohej (raporti i QA-së, 28.11).
import { StyleSheet, View } from "react-native";

import { IKONAT, Ikona, T } from "@/components/ui";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

export const HAPAT = ["CV", "Përputhja", "Intervista", "Mëso", "Gati"] as const;
const I_FUNDIT = HAPAT.length - 1;

function kufizo(tani: number): number {
  return Math.max(0, Math.min(I_FUNDIT, Math.round(tani)));
}

/** "2 hapa deri te gati", "1 hap deri te gati", ose "gati". */
export function hapatDeriTeGati(tani: number): string {
  const mbeten = I_FUNDIT - kufizo(tani);
  if (mbeten === 0) return "gati";
  return `${mbeten} ${mbeten === 1 ? "hap" : "hapa"} deri te gati`;
}

function etiketaERruges(tani: number, gati: boolean): string {
  const i = kufizo(tani);
  if (gati) return "Rruga drejt punës: të gjithë hapat u bënë, je gati.";
  const bere = HAPAT.slice(0, i);
  return `Rruga drejt punës: ${bere.length ? `${bere.join(", ")} bërë; ` : ""}tani ${HAPAT[i]}, ${hapatDeriTeGati(i)}.`;
}

/**
 * Rruga e madhe (Sot, "A jam gati?"): rrathë me ✓ për hapat e bërë dhe emri poshtë secilit.
 * `gati`: të gjithë hapat u bënë: rruga bëhet e gjelbër (si në bord, `.trk.all`).
 */
export function RrugaEMadhe({ tani, gati = false }: { tani: number; gati?: boolean }) {
  const t = useTema();
  const i = gati ? I_FUNDIT + 1 : kufizo(tani);
  const ngjyraEBere = gati ? t.ok : t.theksi;
  return (
    <View style={styles.madhe} accessible accessibilityLabel={etiketaERruges(tani, gati)}>
      {HAPAT.map((emri, k) => {
        const bere = k < i;
        const kjo = k === i;
        return (
          <View key={emri} style={styles.hapiIMadh}>
            {/* Vija si dy gjysma (nga hapi i mëparshëm dhe drejt tjetrit), që kolonat të mund të kenë gjerësi të ndryshme. */}
            {[k > 0 ? "majtas" : null, k < I_FUNDIT ? "djathtas" : null].map((ana) =>
              ana === null ? null : (
                <View
                  key={ana}
                  style={[
                    styles.vijaEMadhe,
                    ana === "majtas" ? styles.gjysmaMajtas : styles.gjysmaDjathtas,
                    (ana === "majtas" ? k - 1 < i : bere)
                      ? { borderColor: ngjyraEBere, borderStyle: "solid" }
                      : { borderColor: t.vija, borderStyle: "dashed" },
                  ]}
                />
              ),
            )}
            <View
              style={[
                styles.rrethiIMadh,
                bere
                  ? { backgroundColor: ngjyraEBere, borderColor: ngjyraEBere }
                  : { backgroundColor: t.karta, borderColor: kjo ? t.theksi : t.vija },
              ]}
            >
              {bere ? (
                <Ikona emri={IKONAT.check} madhesia={13} ngjyra="#FFFFFF" />
              ) : kjo ? (
                <View style={[styles.pikaETanishme, { backgroundColor: t.theksi }]} />
              ) : null}
            </View>
            <T
              pesha={bere || kjo ? "trashe" : "gjysme"}
              madhesia={SHKALLA_TEKSTIT.caption}
              zbehur={!bere && !kjo}
              numberOfLines={1}
              // Pesë emra në gjerësinë e telefonit: me tekst të madh zvogëlohen pak, s'priten me "…" (QA, 130%).
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              maxFontSizeMultiplier={1.2}
              style={styles.emri}
            >
              {emri}
            </T>
          </View>
        );
      })}
    </View>
  );
}

/** Rruga e vogël (kartat e punëve): pikat dhe rreshti "Tani: Intervista · 2 hapa deri te gati". */
/** `paEtikete`: vetëm pikat (bordi 08, karta "Hapi i radhës"), pa rreshtin "Tani: …". */
export function RrugaEVogel({ tani, gati = false, paEtikete = false }: { tani: number; gati?: boolean; paEtikete?: boolean }) {
  const t = useTema();
  const i = gati ? I_FUNDIT + 1 : kufizo(tani);
  const ngjyraEBere = gati ? t.ok : t.theksi;
  return (
    <View accessible accessibilityLabel={etiketaERruges(tani, gati)}>
      <View style={styles.vogel}>
        {HAPAT.map((emri, k) => (
          <View key={emri} style={[styles.hapiIVogel, k === I_FUNDIT && styles.paRritje]}>
            <View
              style={[
                styles.pika,
                k < i
                  ? { backgroundColor: ngjyraEBere, borderColor: ngjyraEBere }
                  : { backgroundColor: t.karta, borderColor: k === i ? t.theksi : t.vija },
              ]}
            >
              {k === i && !gati && <View style={[styles.pikaEVogel, { backgroundColor: t.theksi }]} />}
            </View>
            {k < I_FUNDIT && (
              <View
                style={[
                  styles.vija,
                  k < i
                    ? { borderColor: ngjyraEBere, borderStyle: "solid" }
                    : { borderColor: t.vija, borderStyle: "dashed" },
                ]}
              />
            )}
          </View>
        ))}
      </View>
      {!paEtikete && (
      <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.etiketa}>
        {gati ? (
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={t.okTekst}>
            Gati
          </T>
        ) : (
          <>
            Tani:{" "}
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption}>
              {HAPAT[i]}
            </T>{" "}
            · {hapatDeriTeGati(i)}
          </>
        )}
      </T>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  madhe: { flexDirection: "row", alignItems: "flex-start", marginTop: 6 },
  // Kolona merr gjerësinë e emrit të vet dhe pjesë të barabartë të vendit të lirë: emrat e gjatë ("Përputhja") s'priten
  // edhe në 375 pt ose me shkronja 130%.
  hapiIMadh: { flexGrow: 1, flexShrink: 1, flexBasis: "auto", alignItems: "center" },
  // Gjysmat e vijës nga skaji i kolonës te qendra; rrathët (me sfond) i mbulojnë te qendra.
  vijaEMadhe: { position: "absolute", top: 10, width: "50%", borderTopWidth: 2 },
  gjysmaMajtas: { left: 0 },
  gjysmaDjathtas: { left: "50%" },
  rrethiIMadh: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  pikaETanishme: { width: 6, height: 6, borderRadius: 3 },
  emri: { marginTop: 6, textAlign: "center", alignSelf: "stretch", paddingHorizontal: 1 },
  vogel: { flexDirection: "row", alignItems: "center", marginTop: 10 },
  hapiIVogel: { flex: 1, flexDirection: "row", alignItems: "center" },
  paRritje: { flex: 0 },
  pika: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  pikaEVogel: { width: 4, height: 4, borderRadius: 2 },
  vija: { flex: 1, borderTopWidth: 2, marginHorizontal: 3 },
  etiketa: { marginTop: 6 },
});
