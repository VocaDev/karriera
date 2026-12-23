import { Stack } from "expo-router";

import { useOpsionetETabit, usePaTitullTeMadh } from "@/components/TabEkrani";

// Stack-u i tab-it "Ftesat" (PP11 ekrani 65 + plani 3.9 E1/E2): pipeline-i → një ftesë me bisedën.
export default function FtesatLayout() {
  const opsionet = useOpsionetETabit();
  const paTitull = usePaTitullTeMadh();
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{ title: "Ftesat" }} />
      <Stack.Screen name="[id]" options={{ title: "", ...paTitull }} />
    </Stack>
  );
}
