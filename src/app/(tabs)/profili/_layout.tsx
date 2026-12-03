import { Stack } from "expo-router";

import ButonatEKokes from "@/components/KokaEPuneve";
import { useOpsionetETabit } from "@/components/TabEkrani";

// Stack-u i tab-it "Profili": titulli i madh i sistemit (AGENTS.md, "Native feel" #1).
// Në kokë si te Punët: "Hyr" për mysafirin; zilja dhe bisedat për kërkuesin.
export default function ProfiliLayout() {
  const opsionet = useOpsionetETabit();
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{ title: "Profili", headerRight: () => <ButonatEKokes /> }} />
    </Stack>
  );
}
