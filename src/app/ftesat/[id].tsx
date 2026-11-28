import { useLocalSearchParams } from "expo-router";

import EkraniIFteses from "@/components/rolet/EkraniIFteses";

// C2/C3 · Një ftesë e kërkuesit: kërkesa (pranoje / jo tani), biseda anonime, "Ndaj identitetin", raporto, blloko.
export default function FtesaIme() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EkraniIFteses id={id} />;
}
