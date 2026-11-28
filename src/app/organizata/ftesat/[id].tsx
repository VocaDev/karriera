import { useLocalSearchParams } from "expo-router";

import EkraniIFteses from "@/components/rolet/EkraniIFteses";

// E2 · Një ftesë e punëdhënësit: faza dhe hapat (intervistë, ofertë, punësuar), biseda anonime, identiteti pas zbulimit.
export default function FtesaEPunedhenesit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EkraniIFteses id={id} />;
}
