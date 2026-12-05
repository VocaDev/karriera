// Përbërësit e përbashkët të drejtimit D: faqja me gradient, karta, tekstet, chip-at, ikonat, rruga.
import { LinearGradient } from "expo-linear-gradient";
import { HeaderHeightContext } from "expo-router/react-navigation";
import { SymbolView } from "expo-symbols";
import { useContext, useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KOHA, LEHTESIMI } from "@/lib/levizja";
import Prekshme from "@/components/Prekshme";
import { GRADIENTI, HAPESIRA, RREZJA, SHKALLA_TEKSTIT, SHKRONJAT, gjurma, hijaEKartes, hijaELehte, useTema } from "@/lib/tema";

/**
 * Faqja: sfondi me gradientin portokalli lart (si në bord) dhe ScrollView.
 * `me_fusha`: faqe me fusha teksti: tastiera s'e mbulon fushën, dhe një prekje te një buton s'e humb.
 * `fundi`: butonat kryesorë, të ngulur poshtë; mbeten mbi tastierë.
 */
export function Faqja({
  children,
  pa_scroll = false,
  me_fusha = false,
  fundi,
  rifresko,
}: {
  children: ReactNode;
  pa_scroll?: boolean;
  me_fusha?: boolean;
  fundi?: ReactNode;
  /** Tërhiq për rifreskim: rrotullimi i sistemit qëndron sa zgjat leximi i vërtetë. */
  rifresko?: () => Promise<unknown>;
}) {
  const t = useTema();
  const [rifreskim, setRifreskim] = useState(false);
  const kufijte = useSafeAreaInsets();
  const lartesiaKokes = useContext(HeaderHeightContext) ?? 0;
  // Android (edge-to-edge) s'e zvogëlon vetë dritaren kur del tastiera. Në iPhone mjafton ScrollView-ja
  // (automaticallyAdjustKeyboardInsets); me `fundi` ngrihet gjithë faqja, që butoni të mos mbetet poshtë tastierës.
  const ngreFaqen = fundi !== undefined || (me_fusha && Platform.OS === "android");
  const gradienti = (
    <LinearGradient
      colors={[t.theksiButë, t.sfondi]}
      locations={[0, 1]}
      style={styles.gradienti}
      pointerEvents="none"
    />
  );
  if (pa_scroll) {
    return (
      <View style={[styles.flex, { backgroundColor: t.sfondi }]}>
        {gradienti}
        {children}
      </View>
    );
  }
  const permbajtja = (
    <>
      {gradienti}
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.permbajtja, fundi !== undefined && styles.permbajtjaMeFund]}
        keyboardShouldPersistTaps={me_fusha ? "handled" : undefined}
        automaticallyAdjustKeyboardInsets={me_fusha && !ngreFaqen}
        keyboardDismissMode={me_fusha ? "interactive" : undefined}
        refreshControl={
          rifresko ? (
            <RefreshControl
              refreshing={rifreskim}
              onRefresh={async () => {
                setRifreskim(true);
                try {
                  await rifresko();
                } finally {
                  setRifreskim(false);
                }
              }}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {fundi !== undefined && (
        <View style={[styles.fundi, { backgroundColor: t.sfondi, paddingBottom: Math.max(kufijte.bottom, 12) }]}>
          {fundi}
        </View>
      )}
    </>
  );
  if (!ngreFaqen) return <View style={[styles.flex, { backgroundColor: t.sfondi }]}>{permbajtja}</View>;
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={lartesiaKokes}
      style={[styles.flex, { backgroundColor: t.sfondi }]}
    >
      {permbajtja}
    </KeyboardAvoidingView>
  );
}

type Pesha = keyof typeof SHKRONJAT;

/** Tekst me fontin e bordit; `zbehur` për tekstin dytësor. */
export function T({
  pesha = "normal",
  madhesia = SHKALLA_TEKSTIT.body,
  zbehur = false,
  ngjyra,
  style,
  ...rest
}: TextProps & { pesha?: Pesha; madhesia?: number; zbehur?: boolean; ngjyra?: string }) {
  const t = useTema();
  return (
    <Text
      {...rest}
      style={[
        { fontFamily: SHKRONJAT[pesha], fontSize: madhesia, color: ngjyra ?? (zbehur ? t.zbehur : t.teksti) },
        style,
      ]}
    />
  );
}

/** Titulli i madh i ekranit (h-xl në bord, 36/700, gjurma −0.025em). */
export function Titulli({ children }: { children: ReactNode }) {
  return (
    <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.display} style={{ letterSpacing: gjurma(SHKALLA_TEKSTIT.display) }}>
      {children}
    </T>
  );
}

/** Karta e bordit: surface, rreze 22, mbushje 16, hija e bordit (`--card-shadow`), pa kufi. */
export function Karta({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTema();
  return (
    <View style={[styles.karta, { backgroundColor: t.karta, boxShadow: hijaEKartes(t) }, style]}>
      {children}
    </View>
  );
}

type EmriIkones = { ios: string; android: string };

/** Ikonë: SF Symbols në iPhone, Material Symbols në Android dhe web. */
export function Ikona({ emri, madhesia = 20, ngjyra }: { emri: EmriIkones; madhesia?: number; ngjyra?: string }) {
  const t = useTema();
  const { fontScale } = useWindowDimensions();
  // Në Android expo-symbols e vizaton ikonën si Text: me font të madh rritet vetë, kutia jo, dhe ikona pritet.
  // Glifi pakësohet me po aq sa e rrit sistemi, kurse kutia mbetet `madhesia`. iPhone (SF Symbols) s'preket.
  const glifi = Platform.OS === "android" && fontScale > 1 ? madhesia / fontScale : madhesia;
  return (
    <SymbolView
      // @ts-expect-error emrat vijnë si tekst; lista e plotë e tipeve është shumë e madhe për t'u importuar
      name={{ ios: emri.ios, android: emri.android, web: emri.android }}
      size={glifi}
      style={{ width: madhesia, height: madhesia }}
      tintColor={ngjyra ?? t.teksti}
      fallback={<View style={{ width: madhesia, height: madhesia }} />}
    />
  );
}

export const IKONAT = {
  flaka: { ios: "flame.fill", android: "local_fire_department" },
  shigjeta: { ios: "chevron.right", android: "chevron_right" },
  linku: { ios: "link", android: "link" },
  plus: { ios: "plus", android: "add" },
  pin: { ios: "mappin.and.ellipse", android: "location_on" },
  canta: { ios: "briefcase.fill", android: "work" },
  mikrofoni: { ios: "mic.fill", android: "mic" },
  dokumenti: { ios: "doc.text.fill", android: "description" },
  grafiku: { ios: "chart.bar.fill", android: "bar_chart" },
  check: { ios: "checkmark", android: "check" },
  personi: { ios: "person.fill", android: "person" },
  kycja: { ios: "lock.fill", android: "lock" },
  info: { ios: "info.circle.fill", android: "info" },
  alarm: { ios: "exclamationmark.circle.fill", android: "error" },
  dalja: { ios: "rectangle.portrait.and.arrow.right", android: "logout" },
  ylli: { ios: "star.fill", android: "star" },
  shkolla: { ios: "graduationcap.fill", android: "school" },
  kosha: { ios: "trash", android: "delete" },
  email: { ios: "envelope.fill", android: "mail" },
  kerko: { ios: "magnifyingglass", android: "search" },
  mbyll: { ios: "xmark.circle.fill", android: "cancel" },
  flamuri: { ios: "flag", android: "flag" },
} satisfies Record<string, EmriIkones>;

/** Tag-u i bordit (12/600, rreze 6, surface2), p.sh. "SWE", "ZYRË" ose "Gati". */
export function Chip({ teksti, aktiv = false, theks = false }: { teksti: string; aktiv?: boolean; theks?: boolean }) {
  const t = useTema();
  const sfondi = aktiv ? t.teksti : theks ? t.theksiButë : t.karta2;
  // Teksti portokalli mbi sfondin e butë: theksiTekst (≥ 4.5:1), jo theksi (2.9:1).
  const ngjyra = aktiv ? t.sfondi : theks ? t.theksiTekst : t.teksti;
  return (
    <View style={[styles.chip, { backgroundColor: sfondi }]}>
      <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.tag} ngjyra={ngjyra}>
        {teksti}
      </T>
    </View>
  );
}

// Rruga e gatishmërisë është te src/components/RrugaEGatishmerise.tsx (me emrat e hapave).

/** Shiriti i progresit (portokalli). Mbushet kur shfaqet: e tregon që numri është i gjallë, jo dekor. */
export function Progresi({ vlera }: { vlera: number }) {
  const t = useTema();
  const qetesi = useReducedMotion();
  const v = Math.max(0, Math.min(1, vlera));
  const gjeresia = useSharedValue(0);
  const p = useSharedValue(qetesi ? v : 0);

  useEffect(() => {
    p.set(qetesi ? v : withTiming(v, { duration: KOHA.ngadale, easing: LEHTESIMI.hyrje }));
  }, [v, qetesi, p]);

  // Lëvizim shiritin me translateX (jo me width), që animacioni të mos rillogarisë faqen dhe fundi të mbetet i rrumbullakët.
  const stili = useAnimatedStyle(() => ({
    opacity: gjeresia.get() > 0 ? 1 : 0,
    transform: [{ translateX: -(1 - p.get()) * gjeresia.get() }],
  }));

  return (
    <View
      style={[styles.progresi, { backgroundColor: t.karta2 }]}
      onLayout={(e) => gjeresia.set(e.nativeEvent.layout.width)}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
    >
      <Animated.View style={[styles.progresiMbushur, { backgroundColor: t.theksi }, stili]} />
    </View>
  );
}

/**
 * Butoni i bordit (`.btn`, 54 lartë, kapsulë, 17/700).
 * `kryesor`: sfond `teksti` (i zi në light, i bardhë në dark). `ghost`: pa sfond. `soft`: surface me hije.
 */
export function Butoni({
  teksti,
  onPress,
  lloji = "kryesor",
  ikona,
  hint,
  duke_punuar = false,
  jashtePune = false,
  style,
}: {
  teksti: string;
  onPress?: () => void;
  lloji?: "kryesor" | "ghost" | "soft";
  ikona?: EmriIkones;
  hint?: string;
  duke_punuar?: boolean;
  /** Duket i zbehur, por prekja ende përgjigjet (thirrësi tregon përse). */
  jashtePune?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTema();
  const ngjyra = lloji === "kryesor" ? t.sfondi : t.teksti;
  const sfondi =
    lloji === "kryesor" ? { backgroundColor: t.teksti } : lloji === "soft" ? { backgroundColor: t.karta, boxShadow: hijaEKartes(t) } : null;
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={teksti}
      accessibilityHint={hint}
      accessibilityState={{ disabled: jashtePune, busy: duke_punuar }}
      disabled={duke_punuar}
      onPress={onPress}
      style={[styles.butoni, sfondi, jashtePune && styles.zbehur, style]}
    >
      {duke_punuar ? (
        <ActivityIndicator color={ngjyra} />
      ) : (
        <>
          {ikona && <Ikona emri={ikona} madhesia={18} ngjyra={ngjyra} />}
          <T pesha="trashe" madhesia={17} ngjyra={ngjyra} numberOfLines={1}>
            {teksti}
          </T>
        </>
      )}
    </Prekshme>
  );
}

/** Chip-i i filtrave të bordit (34 lartë, kapsulë, 14/600). Aktiv: sfond `teksti`. `numri`: numëruesi i vogël. */
export function ChipFiltri({
  teksti,
  aktiv = false,
  numri,
  ikona,
  onPress,
}: {
  teksti: string;
  aktiv?: boolean;
  numri?: number;
  ikona?: EmriIkones;
  onPress?: () => void;
}) {
  const t = useTema();
  const ngjyra = aktiv ? t.sfondi : t.teksti;
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityState={{ selected: aktiv }}
      accessibilityLabel={numri !== undefined ? `${teksti}, ${numri}` : teksti}
      onPress={onPress}
      hitSlop={5}
      style={[styles.chipFiltri, aktiv ? { backgroundColor: t.teksti } : { backgroundColor: t.karta, boxShadow: hijaELehte(t) }]}
    >
      {ikona && <Ikona emri={ikona} madhesia={15} ngjyra={ngjyra} />}
      <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={ngjyra} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {teksti}
      </T>
      {numri !== undefined && (
        <View style={[styles.numri, { backgroundColor: aktiv ? "rgba(127,127,127,0.35)" : t.karta2 }]}>
          <T pesha="trashe" madhesia={11.5} ngjyra={ngjyra} maxFontSizeMultiplier={1.2}>
            {numri}
          </T>
        </View>
      )}
    </Prekshme>
  );
}

export type LlojiIShiritit = "proces" | "re" | "gati";
const TEKSTI_I_SHIRITIT: Record<LlojiIShiritit, string> = { proces: "NË PROCES", re: "E RE", gati: "GATI" };

/**
 * Shiriti diagonal në cepin e kartës (bordi `.ribbon`): "NË PROCES" portokalli, "E RE" i zi/i bardhë, "GATI" i gjelbër.
 * Karta prind duhet `overflow: "hidden"`; gjendja i jepet lexuesit të ekranit nga etiketa e kartës.
 */
export function Shiriti({ lloji }: { lloji: LlojiIShiritit }) {
  const t = useTema();
  const sfondi = lloji === "proces" ? t.theksi : lloji === "gati" ? t.ok : t.teksti;
  const ngjyra = lloji === "re" ? t.sfondi : "#FFFFFF";
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.shiriti, { backgroundColor: sfondi }]}
    >
      <T pesha="shumeTrashe" madhesia={9} ngjyra={ngjyra} maxFontSizeMultiplier={1} style={styles.shiritiTeksti}>
        {TEKSTI_I_SHIRITIT[lloji]}
      </T>
    </View>
  );
}

/** Numri i gatishmërisë me "%" të vogël (bordi `.rd-num`: 800, "%" 0.55em). */
export function NumriIGatishmerise({ perqindja, madhesia, ngjyra }: { perqindja: number; madhesia: number; ngjyra?: string }) {
  return (
    <T
      pesha="shumeTrashe"
      madhesia={madhesia}
      ngjyra={ngjyra}
      maxFontSizeMultiplier={1.2}
      style={{ letterSpacing: madhesia >= 40 ? -0.04 * madhesia : 0, fontVariant: ["tabular-nums"] }}
    >
      {Math.round(perqindja)}
      <T pesha="trashe" madhesia={Math.round(madhesia * 0.55)} ngjyra={ngjyra} maxFontSizeMultiplier={1.2}>
        %
      </T>
    </T>
  );
}

/**
 * Gatishmëria e vogël e bordit (dir-d `.rd`): numri 19/800 dhe poshtë tij shiriti 66 px: vijë me pika,
 * mbushja portokalli dhe një kokë rrethi 12 px te vlera.
 */
export function GatiVogel({ perqindja }: { perqindja: number }) {
  const t = useTema();
  const v = Math.max(0, Math.min(100, perqindja));
  return (
    <View style={styles.gatiVogel} accessible accessibilityLabel={`${Math.round(v)} për qind gati`}>
      <NumriIGatishmerise perqindja={v} madhesia={SHKALLA_TEKSTIT.gatiVogel} />
      <View style={styles.shiritiGatit}>
        <View style={[styles.vijaMePika, { borderColor: t.zbehur }]} />
        <View style={[styles.mbushjaGatit, { width: (66 * v) / 100, backgroundColor: t.theksi }]} />
        <View style={[styles.kokaGatit, { left: (66 * v) / 100 - 6, borderColor: t.theksi, backgroundColor: t.karta }]} />
      </View>
    </View>
  );
}

/** Gatishmëria e madhe (bordi `.rd.lg`): numri 64/800 në qendër dhe "gati" poshtë. Pa unazë, si në dir-d. */
export function GatiMadhe({ perqindja, etiketa = "gati", ngjyra }: { perqindja: number; etiketa?: string; ngjyra?: string }) {
  return (
    <View style={styles.gatiMadhe} accessible accessibilityLabel={`${Math.round(perqindja)} për qind ${etiketa}`}>
      <NumriIGatishmerise perqindja={perqindja} madhesia={SHKALLA_TEKSTIT.gatiMadh} ngjyra={ngjyra} />
      <T zbehur madhesia={15}>
        {etiketa}
      </T>
    </View>
  );
}

/** Lista e grupuar e bordit (`.list`): surface, rreze 22, hija e kartës; rreshtat ndahen me vijë. */
export function Lista({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTema();
  return <View style={[styles.lista, { backgroundColor: t.karta, boxShadow: hijaEKartes(t) }, style]}>{children}</View>;
}

/** Rreshti i listës (`.li`, min 56): ikona, titulli, nëntitulli, vlera djathtas dhe shigjeta kur preket. */
export function Rreshti({
  ikona,
  titulli,
  nentitulli,
  djathtas,
  onPress,
  ndares = false,
  etiketa,
}: {
  ikona?: EmriIkones;
  titulli: ReactNode;
  nentitulli?: ReactNode;
  djathtas?: ReactNode;
  onPress?: () => void;
  /** Vija sipër rreshtit (të gjithë rreshtat përveç të parit). */
  ndares?: boolean;
  etiketa?: string;
}) {
  const t = useTema();
  const brenda = (
    <View style={[styles.rreshti, ndares && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}>
      {ikona && <Ikona emri={ikona} madhesia={20} ngjyra={t.zbehur} />}
      <View style={styles.flex}>
        {typeof titulli === "string" ? <T madhesia={SHKALLA_TEKSTIT.body}>{titulli}</T> : titulli}
        {typeof nentitulli === "string" ? (
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            {nentitulli}
          </T>
        ) : (
          nentitulli
        )}
      </View>
      {djathtas}
      {onPress && <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />}
    </View>
  );
  if (!onPress) return brenda;
  return (
    <Prekshme accessibilityRole="button" accessibilityLabel={etiketa} onPress={onPress} shkalla={1}>
      {brenda}
    </Prekshme>
  );
}

/** Pill-i i gjendjes (bordi `.pill-live`): pikë portokalli + tekst 14/600; `ok` = i gjelbër. */
export function PillGjendjeje({ teksti, djathtas, ok = false }: { teksti: string; djathtas?: string; ok?: boolean }) {
  const t = useTema();
  const ngjyra = ok ? t.okTekst : t.teksti;
  return (
    <View
      style={[styles.pill, { backgroundColor: ok ? t.okButë : t.karta2 }]}
      accessible
      accessibilityLabel={djathtas ? `${teksti}. ${djathtas}` : teksti}
    >
      <View style={[styles.pikaPill, { backgroundColor: ok ? t.ok : t.theksi }]} />
      <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={ngjyra} style={styles.flex}>
        {teksti}
      </T>
      {djathtas && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
          {djathtas}
        </T>
      )}
    </View>
  );
}

export const stiliTitullit: TextStyle = { fontFamily: SHKRONJAT.trashe };

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gradienti: { position: "absolute", left: 0, right: 0, top: 0, height: GRADIENTI },
  permbajtja: { paddingHorizontal: HAPESIRA.ekrani, paddingTop: 6, gap: HAPESIRA.blloku, paddingBottom: 120 },
  permbajtjaMeFund: { paddingBottom: 18 },
  fundi: { paddingHorizontal: HAPESIRA.ekrani, paddingTop: 12, gap: 10 },
  karta: { borderRadius: RREZJA.karta, padding: HAPESIRA.karta },
  chip: { borderRadius: RREZJA.tag, paddingHorizontal: 8, paddingVertical: 2, alignSelf: "flex-start" },
  butoni: {
    minHeight: 54,
    borderRadius: RREZJA.kapsule,
    paddingHorizontal: 20,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  zbehur: { opacity: 0.45 },
  chipFiltri: {
    minHeight: 34,
    borderRadius: RREZJA.kapsule,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  numri: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
  shiriti: {
    position: "absolute",
    top: 19,
    right: -38,
    width: 136,
    paddingVertical: 3,
    alignItems: "center",
    transform: [{ rotate: "40deg" }],
  },
  shiritiTeksti: { letterSpacing: 0.72 },
  gatiVogel: { alignItems: "flex-end", gap: 8 },
  shiritiGatit: { width: 66, height: 12 },
  vijaMePika: { position: "absolute", left: 0, right: 0, top: 5, borderTopWidth: 2, borderStyle: "dotted", opacity: 0.6 },
  mbushjaGatit: { position: "absolute", left: 0, top: 5, height: 2, borderRadius: 2 },
  kokaGatit: { position: "absolute", top: 0, width: 12, height: 12, borderRadius: 6, borderWidth: 3 },
  gatiMadhe: { alignItems: "center", gap: 2 },
  lista: { borderRadius: RREZJA.karta, overflow: "hidden" },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 56 },
  pill: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: RREZJA.vogel, paddingVertical: 11, paddingHorizontal: 14 },
  pikaPill: { width: 8, height: 8, borderRadius: 4 },
  progresi: { height: 6, borderRadius: 3, overflow: "hidden" },
  progresiMbushur: { height: 6, width: "100%", borderRadius: 3 },
});
