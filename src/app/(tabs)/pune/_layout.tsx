import { Stack } from "expo-router";

import ButonatEKokesSePuneve from "@/components/KokaEPuneve";
import { useOpsionetETabit } from "@/components/TabEkrani";

// Stack-u i tab-it "Punët": titulli i madh i sistemit (AGENTS.md, "Native feel" #1).
// Butonat e kokës (★ të ruajturat, "Hyr", "+") janë te src/components/KokaEPuneve.tsx; lista i jep ★-së gjendjen.
export default function PunetLayout() {
  const opsionet = useOpsionetETabit();
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{ title: "Punët", headerRight: () => <ButonatEKokesSePuneve /> }} />
    </Stack>
  );
}
