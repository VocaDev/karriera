// Rreshti i një ftese në listë (plani 3.9, C1/E1): inicialet në rreth neutral, emri, puna, faza, ora, pika e të palexuarave.
// Portokallia vetëm te % e gatishmërisë (punëdhënësi); pika e të palexuarave është e zezë/e bardhë.
import { Link, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { Chip, IKONAT, Ikona, T } from "@/components/ui";
import { EMRAT_E_FAZAVE, type Faza } from "@/lib/pipeline";
import { useTema } from "@/lib/tema";

export function oraERreshtit(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const sot = new Date();
  if (d.toDateString() === sot.toDateString()) return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function inicialet(s: string): string {
  const fjalet = s.replace(/[#✓]/g, "").trim().split(/\s+/).filter(Boolean);
  return (fjalet.length > 1 ? fjalet[0][0] + fjalet[1][0] : (fjalet[0] ?? "?").slice(0, 2)).toUpperCase();
}

export default function RreshtiIFteses({
  href,
  titulli,
  nentitulli,
  faza,
  ora,
  tePalexuara,
  mbyllur,
  inicialetNga,
}: {
  href: Href;
  titulli: string;
  nentitulli: string;
  faza: Faza;
  ora: string;
  tePalexuara: boolean;
  mbyllur?: string | null;
  inicialetNga?: string;
}) {
  const t = useTema();
  return (
    <Link href={href} asChild>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel={`${titulli}. ${nentitulli}. ${mbyllur ?? EMRAT_E_FAZAVE[faza]}.${tePalexuara ? " Ka diçka të re." : ""}`}
        style={StyleSheet.flatten([styles.rreshti, { backgroundColor: t.karta }])}
      >
        <View style={[styles.rrethi, { backgroundColor: t.karta2 }]}>
          <T pesha="trashe" madhesia={14}>
            {inicialet(inicialetNga ?? titulli)}
          </T>
        </View>
        <View style={styles.flex}>
          <View style={styles.lart}>
            <T pesha={tePalexuara ? "trashe" : "gjysme"} madhesia={15.5} numberOfLines={1} style={styles.flex}>
              {titulli}
            </T>
            <T zbehur madhesia={12}>
              {ora}
            </T>
          </View>
          <T zbehur madhesia={13} numberOfLines={2}>
            {nentitulli}
          </T>
          <View style={styles.poshte}>
            <Chip teksti={mbyllur ?? EMRAT_E_FAZAVE[faza]} aktiv={faza === "punesuar"} />
            {tePalexuara && <View style={[styles.pika, { backgroundColor: t.teksti }]} />}
          </View>
        </View>
        <Ikona emri={IKONAT.shigjeta} madhesia={13} ngjyra={t.zbehur} />
      </Prekshme>
    </Link>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, minHeight: 72 },
  rrethi: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  lart: { flexDirection: "row", alignItems: "center", gap: 8 },
  poshte: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  pika: { width: 9, height: 9, borderRadius: 5 },
});
