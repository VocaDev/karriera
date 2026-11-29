// Lista e burimeve me faqe ("Shfaq edhe N"), që qindra artikuj të mos vizatohen njëherësh, dhe karta e vogël kur
// burimet shtesë s'u lexuan.
import { useState } from "react";
import { StyleSheet } from "react-native";

import { ButoniIVogel } from "@/components/meso/Gjendjet";
import RreshtiBurimit from "@/components/meso/RreshtiBurimit";
import { Karta, T } from "@/components/ui";
import type { Burimi } from "@/data/meso/tipet";
import type { ProgresiMeso } from "@/lib/meso-logjika";
import { pamjaEGabimit } from "@/lib/rrjeti";

export default function ListaEBurimeve({
  burimet,
  progresi,
  sa = 10,
}: {
  burimet: readonly Burimi[];
  progresi: ProgresiMeso | null;
  /** Sa shfaqen në fillim dhe sa shtohen me çdo prekje. */
  sa?: number;
}) {
  const [dukshem, setDukshem] = useState(sa);
  const mbeten = burimet.length - dukshem;
  return (
    <>
      {burimet.slice(0, dukshem).map((b) => (
        <RreshtiBurimit key={b.id} burimi={b} gjendja={progresi?.get(b.id)} />
      ))}
      {mbeten > 0 && <ButoniIVogel teksti={`Shfaq edhe ${Math.min(mbeten, sa)} (nga ${mbeten})`} onPress={() => setDukshem((n) => n + sa)} />}
    </>
  );
}

/** Leximi i meso_katalogu dështoi: lista e zgjedhur mbetet, dhe thuhet pse s'ka më shumë. */
export function PaBurimeShtese({ gabimi, provo }: { gabimi: unknown; provo: () => void }) {
  const pamja = pamjaEGabimit(gabimi, "Burimet shtesë s'u lexuan", "po shfaqim vetëm burimet që janë në telefon", true, "faqja");
  return (
    <Karta style={styles.karta}>
      <T pesha="trashe" madhesia={14.5}>
        {pamja.titulli}
      </T>
      <T zbehur madhesia={13}>
        {pamja.teksti}
      </T>
      <ButoniIVogel teksti="Provo përsëri" onPress={provo} />
    </Karta>
  );
}

const styles = StyleSheet.create({ karta: { gap: 8 } });
