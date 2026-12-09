// Tastiera s'e mbulon fushën (09.12, nga testet e shokëve: "tastiera del mbi vendin ku po shkruaj"; bordi 54f).
//
// Pse jo KeyboardAvoidingView e thjeshtë: ajo e mat pamjen me onLayout (pozicion ndaj prindit), prandaj nën kokën e
// Stack-ut, brenda formSheet-it ose brenda një Modal-i e llogarit gabim lartësinë që mbulon tastiera (mungonte lartësia e
// kokës, rreth 100 pt në iPhone). Dhe në Android (SDK 58, edge-to-edge) dritarja s'ngushtohet më vetë kur del tastiera.
//
// Këtu: `MbiTastiere` e mat veten në dritare (measureInWindow) dhe i shton poshtë aq hapësirë sa e mbulon tastiera, në të
// dy platformat; butonat e ngulur poshtë ("Ruaj", "Dërgo") ngrihen bashkë me të. `ScrollMeFusha` (brenda saj) e rrëshqet
// fushën e fokusuar mbi tastierë kur tastiera del. Pa paketë të re: vetëm Keyboard dhe ScrollView të React Native.
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import {
  Keyboard,
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type KeyboardEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ScrollViewProps,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from "react-native";
import { initialWindowMetrics, useSafeAreaInsets, type EdgeInsets } from "react-native-safe-area-context";

/** Hapësira mes fushës së fokusuar dhe tastierës (ose fundit të listës). */
const HAPESIRA_MBI_TASTIERE = 16;

const ngjarjetEShfaqjes = Platform.OS === "ios" ? ("keyboardWillChangeFrame" as const) : ("keyboardDidShow" as const);
const ngjarjaEFshehjes = Platform.OS === "ios" ? ("keyboardWillHide" as const) : ("keyboardDidHide" as const);

/** Kufiri i poshtëm kur tastiera është e mbyllur (shiriti i navigimit / treguesi i home-it). */
const POSHTE_PA_TASTIERE = initialWindowMetrics?.insets.bottom ?? null;

/**
 * `useSafeAreaInsets()` për ekranet me `MbiTastiere`: në Android (Expo Go, edge-to-edge) kufiri i poshtëm rritet sa
 * tastiera kur ajo del, kështu butonat e poshtëm (`paddingBottom: kufijte.bottom`) ngriheshin dy herë bashkë me
 * mbushjen e `MbiTastiere`. Këtu kufiri i poshtëm mbetet ai pa tastierë.
 */
export function useKufijte(): EdgeInsets {
  const kufijte = useSafeAreaInsets();
  if (POSHTE_PA_TASTIERE === null || kufijte.bottom <= POSHTE_PA_TASTIERE) return kufijte;
  return { ...kufijte, bottom: POSHTE_PA_TASTIERE };
}

/**
 * Mbështjellësi i ekranit ose i fletës: merr `flex: 1` dhe ngushtohet sa mbulon tastiera. Vendose rreth ScrollView-së
 * dhe butonave të poshtëm; mos e përdor bashkë me `automaticallyAdjustKeyboardInsets` (do ta ngrinte dy herë).
 */
export function MbiTastiere({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<ViewInstance>(null);
  const [poshte, setPoshte] = useState(0);
  // Maja e tastierës (pikë në ekran) sa kohë është hapur; null kur është mbyllur.
  const majaETastieres = useRef<number | null>(null);
  const rimat = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (Platform.OS === "web") return;
    const vendos = (mbulon: number) => setPoshte((p) => (p === mbulon ? p : mbulon));
    const mat = () => {
      const pamja = ref.current;
      const maja = majaETastieres.current;
      if (!pamja || maja === null) return;
      // Padding-u është brenda pamjes: korniza e matur s'ndryshon kur e shtojmë, prandaj matja mbetet e saktë.
      if (Platform.OS === "ios") {
        pamja.measureInWindow((_x, y, _w, lartesia) => vendos(Math.max(0, Math.round(y + lartesia - maja))));
      } else {
        // Android: measureInWindow e zbret shiritin e statusit, ndërsa screenY i tastierës është nga maja e ekranit;
        // pageY (nga rrënja, që në edge-to-edge e mbulon gjithë ekranin) është në të njëjtat pika si screenY.
        pamja.measure((_x, _y, _w, lartesia, _px, pageY) => vendos(Math.max(0, Math.round(pageY + lartesia - maja))));
      }
    };
    // Kur sistemi e ngushton vetë faqen (p.sh. Expo Go në Android), korniza ndryshon pas ngjarjes: matet sërish dhe
    // padding-u bie, që hapësira të mos llogaritet dy herë.
    rimat.current = mat;
    const ndrysho = (e: KeyboardEvent) => {
      majaETastieres.current = e.endCoordinates.screenY;
      if (Platform.OS === "ios" && e.duration) {
        LayoutAnimation.configureNext({
          duration: Math.max(e.duration, 10),
          update: { duration: Math.max(e.duration, 10), type: LayoutAnimation.Types.keyboard },
        });
      }
      mat();
    };
    const fshihet = (e: KeyboardEvent) => {
      majaETastieres.current = null;
      if (Platform.OS === "ios" && e.duration) {
        LayoutAnimation.configureNext({
          duration: Math.max(e.duration, 10),
          update: { duration: Math.max(e.duration, 10), type: LayoutAnimation.Types.keyboard },
        });
      }
      setPoshte(0);
    };
    const a = Keyboard.addListener(ngjarjetEShfaqjes, ndrysho);
    const b = Keyboard.addListener(ngjarjaEFshehjes, fshihet);
    return () => {
      rimat.current = null;
      a.remove();
      b.remove();
    };
  }, []);
  return (
    <View ref={ref} onLayout={() => rimat.current?.()} style={[styles.flex, style, { paddingBottom: poshte }]}>
      {children}
    </View>
  );
}

type PropsEScroll = ScrollViewProps & { ref?: Ref<ScrollViewInstance | null> };

/**
 * ScrollView për faqe me fusha: prekja e një butoni s'e humb tastierën (`keyboardShouldPersistTaps`), rrëshqitja e
 * mbyll, dhe kur del tastiera fusha e fokusuar rrëshqet mbi të. Përdore brenda `MbiTastiere`.
 */
export function ScrollMeFusha({ ref, onScroll, onLayout, scrollEventThrottle, ...props }: PropsEScroll) {
  const brenda = useRef<ScrollViewInstance | null>(null);
  const zhvendosja = useRef(0);
  const lartesia = useRef(0);
  const tastieraHapur = useRef(false);
  // Thirret edhe nga onLayout: në Android `keyboardDidShow` vjen para se MbiTastiere ta ketë ngushtuar faqen, prandaj
  // kontrolli përsëritet kur lartësia e ScrollView-së ndryshon me tastierën hapur.
  const rregullo = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (Platform.OS === "web") return;
    let ora: ReturnType<typeof setTimeout> | null = null;
    const ndiq = () => {
      if (ora) clearTimeout(ora);
      // Pasi faqja të jetë ngushtuar (MbiTastiere) dhe Android ta ketë bërë rrëshqitjen e vet, nëse e bëri.
      ora = setTimeout(() => {
        const fusha = TextInput.State.currentlyFocusedInput();
        const permbajtja = brenda.current?.getInnerViewRef();
        if (!fusha || !permbajtja) return;
        // Pozicioni i fushës brenda përmbajtjes; dështon (dhe s'bëjmë asgjë) kur fusha s'është në këtë ScrollView.
        fusha.measureLayout(
          permbajtja,
          (_x, y, _w, h) => {
            const dukshem = lartesia.current;
            if (dukshem <= 0) return;
            const lart = zhvendosja.current;
            let synimi: number | null = null;
            if (y + h + HAPESIRA_MBI_TASTIERE > lart + dukshem) synimi = y + h + HAPESIRA_MBI_TASTIERE - dukshem;
            else if (y - HAPESIRA_MBI_TASTIERE < lart) synimi = y - HAPESIRA_MBI_TASTIERE;
            if (synimi !== null) brenda.current?.scrollTo({ y: Math.max(0, synimi), animated: true });
          },
          () => {},
        );
      }, Platform.OS === "ios" ? 80 : 120);
    };
    rregullo.current = () => {
      if (tastieraHapur.current) ndiq();
    };
    const a = Keyboard.addListener("keyboardDidShow", () => {
      tastieraHapur.current = true;
      ndiq();
    });
    const b = Keyboard.addListener("keyboardDidHide", () => {
      tastieraHapur.current = false;
    });
    return () => {
      if (ora) clearTimeout(ora);
      rregullo.current = null;
      a.remove();
      b.remove();
    };
  }, []);
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
      {...props}
      ref={(n) => {
        brenda.current = n;
        if (typeof ref === "function") ref(n);
        else if (ref) (ref as { current: ScrollViewInstance | null }).current = n;
      }}
      scrollEventThrottle={scrollEventThrottle ?? 16}
      onLayout={(e) => {
        const ndryshoi = e.nativeEvent.layout.height !== lartesia.current;
        lartesia.current = e.nativeEvent.layout.height;
        if (ndryshoi) rregullo.current?.();
        onLayout?.(e);
      }}
      onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
        zhvendosja.current = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      }}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
