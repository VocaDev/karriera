// Pjesët e bordit (dir-d) që përdorin vetëm ekranet e punëdhënësit, qendrës dhe ftesave (zona C):
// `.stats3`, karta e veprimit me kufi portokalli, `.av.rank`, `.av`, `.skill` (have / miss), `.kgroup` / `.kcard`,
// `.bar-row` dhe chip-i i gjendjes ("E verifikuar"). Ndërtohen mbi themelin (tema.ts, ui.tsx), pa vlera të lira ngjyrash.
import { type Href, Link } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { gjurma, hijaEKartes, hijaELehte, RREZJA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

type EmriIkones = { ios: string; android: string };

export const IKONA_MBROJTJA: EmriIkones = { ios: "checkmark.shield.fill", android: "verified_user" };

/** Titulli i bordit brenda përmbajtjes: `.small.muted` sipër dhe `.h-l` / `.h-m`, me një element djathtas. */
export function KokaEBordit({
  mbi,
  titulli,
  madhesia = "l",
  djathtas,
}: {
  mbi?: string;
  titulli: string;
  madhesia?: "l" | "m";
  djathtas?: ReactNode;
}) {
  const m = madhesia === "l" ? SHKALLA_TEKSTIT.title : SHKALLA_TEKSTIT.hM;
  return (
    <View style={styles.koka}>
      <View style={styles.flex}>
        {mbi ? (
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            {mbi}
          </T>
        ) : null}
        <T pesha="trashe" madhesia={m} style={{ letterSpacing: gjurma(m) }} accessibilityRole="header">
          {titulli}
        </T>
      </View>
      {djathtas}
    </View>
  );
}

/** Chip-i i gjendjes (bordi: chip me ngjyrën `ok` dhe ikonën e mburojës): "E verifikuar", "Pilot", "✓". */
export function ChipGjendjeje({ teksti, lloji = "ok" }: { teksti: string; lloji?: "ok" | "kujdes" | "neutral" }) {
  const t = useTema();
  const ngjyra = lloji === "ok" ? t.okTekst : lloji === "kujdes" ? t.kujdes : t.teksti;
  return (
    <View style={[styles.chip, { backgroundColor: t.karta, boxShadow: hijaELehte(t) }]} accessible accessibilityLabel={teksti}>
      {lloji !== "neutral" && <Ikona emri={lloji === "kujdes" ? IKONAT.info : IKONA_MBROJTJA} madhesia={15} ngjyra={ngjyra} />}
      <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={ngjyra} numberOfLines={1}>
        {teksti}
      </T>
    </View>
  );
}

/** `.stats3`: tre numra në pllaka (22/800, etiketa 12.5 muted). `brendaKartes`: pllaka surface2 pa hije. */
export function NumratTre({
  numrat,
  brendaKartes = false,
}: {
  numrat: readonly (readonly [string, string | number | null])[];
  brendaKartes?: boolean;
}) {
  const t = useTema();
  return (
    <View style={styles.stats3}>
      {numrat.map(([emri, vlera]) => (
        <View
          key={emri}
          style={[styles.stat, brendaKartes ? { backgroundColor: t.karta2 } : { backgroundColor: t.karta, boxShadow: hijaEKartes(t) }]}
          accessible
          accessibilityLabel={`${vlera ?? "pa të dhëna"} ${emri}`}
        >
          <T pesha="shumeTrashe" madhesia={22} maxFontSizeMultiplier={1.3} style={{ letterSpacing: -0.44, fontVariant: ["tabular-nums"] }}>
            {vlera ?? "–"}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.qender} numberOfLines={2}>
            {emri}
          </T>
        </View>
      ))}
    </View>
  );
}

/** Karta e veprimit kryesor (bordi: `.card.row-x` me kufi 2 px portokalli): ikona, titulli, nëntitulli, shigjeta. */
export function KartaEVeprimit({
  href,
  onPress,
  ikona,
  titulli,
  nentitulli,
}: {
  href?: Href;
  onPress?: () => void;
  ikona: EmriIkones;
  titulli: string;
  nentitulli?: string;
}) {
  const t = useTema();
  const brenda = (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={nentitulli ? `${titulli}. ${nentitulli}` : titulli}
      onPress={onPress}
      style={StyleSheet.flatten([styles.veprimi, { backgroundColor: t.karta, borderColor: t.theksi, boxShadow: hijaEKartes(t) }])}
    >
      <Ikona emri={ikona} madhesia={22} ngjyra={t.theksi} />
      <View style={styles.flex}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
          {titulli}
        </T>
        {nentitulli ? (
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            {nentitulli}
          </T>
        ) : null}
      </View>
      <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
    </Prekshme>
  );
  return href ? (
    <Link href={href} asChild>
      {brenda}
    </Link>
  ) : (
    brenda
  );
}

/** `.av.rank`: rreth 40 me renditjen, sfond `teksti`, shkronja `sfondi`. */
export function Renditja({ nr }: { nr: number | string }) {
  const t = useTema();
  return (
    <View style={[styles.av, { backgroundColor: t.teksti }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={t.sfondi} maxFontSizeMultiplier={1.2}>
        {nr}
      </T>
    </View>
  );
}

/** `.av` me inicialet e kompanisë (bordi: sfond `teksti`, shkronja `sfondi`): ftesat dhe partnerët. */
export function Inicialet({ emri }: { emri: string }) {
  const t = useTema();
  const fjalet = emri.replace(/[✓#().,]/g, " ").trim().split(/\s+/).filter((f) => f && !/^(sh|shpk|llc|sha|a)$/i.test(f));
  const tekst = (fjalet.length > 1 ? fjalet[0][0] + fjalet[1][0] : (fjalet[0] ?? "?").slice(0, 2)).toUpperCase();
  return (
    <View style={[styles.av, { backgroundColor: t.teksti }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={t.sfondi} maxFontSizeMultiplier={1.2}>
        {tekst}
      </T>
    </View>
  );
}

/** `.skill`: pill 14 me rreze 8. `ka` = i gjelbër me ✓, `mungon` = i kuq me –, pa lloj = neutral (surface2). */
export function Aftesia({ teksti, lloji }: { teksti: string; lloji?: "ka" | "mungon" }) {
  const t = useTema();
  const sfondi = lloji === "ka" ? t.okButë : lloji === "mungon" ? t.keqButë : t.karta2;
  const ngjyra = lloji === "ka" ? t.okTekst : lloji === "mungon" ? t.keq : t.teksti;
  const shenja = lloji === "ka" ? " ✓" : "";
  return (
    <View
      style={[styles.aftesia, { backgroundColor: sfondi }]}
      accessible
      accessibilityLabel={lloji === "ka" ? `E ka: ${teksti}` : lloji === "mungon" ? `I mungon: ${teksti}` : teksti}
    >
      <T pesha={lloji ? "gjysme" : "normal"} madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={ngjyra}>
        {teksti}
        {shenja}
      </T>
    </View>
  );
}

export function Aftesite({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.aftesite, style]}>{children}</View>;
}

/** `.kgroup` + `.kh`: koka e një kolone të pipeline-it (12/700, shkronja të mëdha) me numrin djathtas. */
export function GrupiIPipelinit({ emri, numri, children }: { emri: string; numri: number; children: ReactNode }) {
  return (
    <View style={styles.kgroup}>
      <View style={styles.kh} accessibilityRole="header" accessible accessibilityLabel={`${emri}: ${numri}`}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.tag} zbehur style={styles.kapitale}>
          {emri}
        </T>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.tag} zbehur>
          {numri}
        </T>
      </View>
      {children}
    </View>
  );
}

/** `.kcard`: karta e vogël me vijë 4 px majtas (ngjyra e fazës). */
export function KartaEPipelinit({
  href,
  ngjyraEVijes,
  children,
  etiketa,
}: {
  href: Href;
  ngjyraEVijes: string;
  children: ReactNode;
  etiketa: string;
}) {
  const t = useTema();
  return (
    <Link href={href} asChild>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel={etiketa}
        style={StyleSheet.flatten([
          styles.kcard,
          { backgroundColor: t.karta, boxShadow: hijaEKartes(t), borderLeftColor: ngjyraEVijes },
        ])}
      >
        {children}
      </Prekshme>
    </Link>
  );
}

/** `.bar-row`: etiketa · shiriti portokalli · vlera djathtas (14.5). `vlera` 0–100 për gjerësinë. */
export function ShiritiMeVlere({ etiketa, vlera, teksti }: { etiketa: string; vlera: number | null; teksti: string }) {
  const t = useTema();
  const v = vlera === null ? 0 : Math.max(0, Math.min(100, vlera));
  return (
    <View style={styles.barRow} accessible accessibilityLabel={`${etiketa}: ${teksti}`}>
      <T madhesia={14.5} numberOfLines={1} style={styles.barEtiketa}>
        {etiketa}
      </T>
      <View style={[styles.gjurma, { backgroundColor: t.karta2 }]}>
        {v > 0 && <View style={[styles.mbushja, { width: `${v}%`, backgroundColor: t.theksi }]} />}
      </View>
      <T pesha="trashe" madhesia={14.5} style={styles.barVlera}>
        {teksti}
      </T>
    </View>
  );
}

/** Rreshti i listës me ikonë me ngjyrë (bordi `.li .ico.ok`, ikona portokalli për mburojën): titulli bold + nëntitulli. */
export function RreshtMeIkone({
  ikona,
  ngjyra,
  titulli,
  nentitulli,
  ndares = false,
  djathtas,
}: {
  ikona: EmriIkones;
  ngjyra?: string;
  titulli: string;
  nentitulli?: string;
  ndares?: boolean;
  djathtas?: ReactNode;
}) {
  const t = useTema();
  return (
    <View
      style={[styles.li, ndares && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}
      accessible
      accessibilityLabel={nentitulli ? `${titulli}. ${nentitulli}` : titulli}
    >
      <Ikona emri={ikona} madhesia={22} ngjyra={ngjyra ?? t.teksti} />
      <View style={styles.flex}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
          {titulli}
        </T>
        {nentitulli ? (
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            {nentitulli}
          </T>
        ) : null}
      </View>
      {djathtas}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  qender: { textAlign: "center" },
  koka: { flexDirection: "row", alignItems: "center", gap: 10 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, height: 34, paddingHorizontal: 14, borderRadius: RREZJA.kapsule },
  stats3: { flexDirection: "row", gap: 8 },
  stat: { flex: 1, borderRadius: RREZJA.vogel, paddingVertical: 10, paddingHorizontal: 8, alignItems: "center", gap: 2 },
  veprimi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: RREZJA.karta,
    borderWidth: 2,
    padding: 16,
    minHeight: 64,
  },
  av: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  aftesia: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  aftesite: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  kgroup: { gap: 6 },
  kh: { flexDirection: "row", justifyContent: "space-between", paddingTop: 4, paddingHorizontal: 2 },
  kapitale: { textTransform: "uppercase", letterSpacing: 0.6 },
  kcard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: RREZJA.vogel,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderLeftWidth: 4,
    minHeight: 56,
  },
  li: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 56 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  barEtiketa: { width: 120 },
  gjurma: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  mbushja: { height: 8, borderRadius: 4 },
  barVlera: { minWidth: 40, textAlign: "right", fontVariant: ["tabular-nums"] },
});
