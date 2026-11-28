// Skeletet e ekraneve të CV-së (në vend të rrotës së madhe): kanë formën e kartave të vërteta, që ekrani të mos
// "kërcejë" kur vijnë të dhënat. `etiketa` lexohet nga lexuesi i ekranit; pulsi ndalet me "Reduce Motion" (Skeleti.tsx).
import { StyleSheet, View } from "react-native";

import { Pulsi, Vije } from "@/components/Skeleti";
import { Karta } from "@/components/ui";

function Blloku({ etiketa, children }: { etiketa: string; children: React.ReactNode }) {
  return (
    <View style={styles.blloku} accessible accessibilityLabel={etiketa} accessibilityState={{ busy: true }}>
      <Pulsi>
        <View style={styles.blloku}>{children}</View>
      </Pulsi>
    </View>
  );
}

/** Karta e notës: numri i madh, shiriti, dy–tre rreshta përmbledhje. */
function KartaENotes() {
  return (
    <Karta style={styles.karta}>
      <Vije gjeresia="30%" lartesia={11} />
      <Vije gjeresia={110} lartesia={40} rrezja={10} />
      <Vije gjeresia="100%" lartesia={6} rrezja={3} />
      <Vije gjeresia="96%" />
      <Vije gjeresia="72%" />
    </Karta>
  );
}

/** Një kartë seksioni: titulli me etiketë dhe dy rreshta. */
function KartaESeksionit() {
  return (
    <Karta style={styles.karta}>
      <Vije gjeresia="38%" lartesia={16} />
      <Vije gjeresia="92%" />
      <Vije gjeresia="64%" />
    </Karta>
  );
}

/** Fleta e CV-së: emri, titulli, kontaktet, pastaj seksionet me paragrafë. */
function Fleta() {
  return (
    <Karta style={styles.fleta}>
      <Vije gjeresia="55%" lartesia={22} />
      <Vije gjeresia="80%" />
      <Vije gjeresia="46%" lartesia={12} />
      <Vije gjeresia="40%" lartesia={12} />
      <View style={styles.hapesira} />
      <Vije gjeresia="24%" lartesia={11} />
      <Vije gjeresia="100%" />
      <Vije gjeresia="94%" />
      <Vije gjeresia="70%" />
      <View style={styles.hapesira} />
      <Vije gjeresia="28%" lartesia={11} />
      <Vije gjeresia="98%" />
      <Vije gjeresia="60%" />
    </Karta>
  );
}

/** Analiza po hapet ose po llogaritet. `meSeksione`: pa to kur poshtë ka tashmë listën e hapave të AI-së. */
export function SkeletiIAnalizes({ etiketa, meSeksione = true }: { etiketa: string; meSeksione?: boolean }) {
  return (
    <Blloku etiketa={etiketa}>
      <KartaENotes />
      {meSeksione && <KartaESeksionit />}
      {meSeksione && <KartaESeksionit />}
    </Blloku>
  );
}

export function SkeletiIDokumentit({ etiketa }: { etiketa: string }) {
  return (
    <Blloku etiketa={etiketa}>
      <Fleta />
    </Blloku>
  );
}

/** "Rindërto CV-në": nota, zgjedhësi "Me ndryshimet / Origjinali" dhe fleta. */
export function SkeletiIRindertimit({ etiketa }: { etiketa: string }) {
  return (
    <Blloku etiketa={etiketa}>
      <KartaENotes />
      <Vije gjeresia="100%" lartesia={40} rrezja={20} />
      <Fleta />
    </Blloku>
  );
}

/** Karta "Ndaje": titulli, nota e madhe dhe fjalia. */
export function SkeletiIKartesPerNdarje({ etiketa }: { etiketa: string }) {
  return (
    <Blloku etiketa={etiketa}>
      <Vije gjeresia="60%" lartesia={30} />
      <KartaENotes />
      <Vije gjeresia="100%" lartesia={52} rrezja={26} />
    </Blloku>
  );
}

const styles = StyleSheet.create({
  blloku: { gap: 12, alignSelf: "stretch" },
  karta: { gap: 11 },
  fleta: { gap: 10, padding: 20 },
  hapesira: { height: 10 },
});
