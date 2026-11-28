import { useLocalSearchParams } from "expo-router";

import EkraniIFteses from "@/components/rolet/EkraniIFteses";
import VetemKerkuesi from "@/components/rolet/VetemKerkuesi";

// C2/C3 · Një ftesë e kërkuesit: kërkesa (pranoje / jo tani), biseda anonime, "Ndaj identitetin", raporto, blloko.
export default function FtesaIme() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <VetemKerkuesi>
      <EkraniIFteses id={id} />
    </VetemKerkuesi>
  );
}
