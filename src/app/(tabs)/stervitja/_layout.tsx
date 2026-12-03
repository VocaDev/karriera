import { Stack } from "expo-router";

import ButoniHyr from "@/components/ButoniHyr";
import ButonatEKokes from "@/components/KokaEPuneve";
import { useOpsionetETabit } from "@/components/TabEkrani";

// Tab-i "Stërvitja" (bordi 44): intervista, praktika dhe Mëso në një Stack (Genti, 30.11: 4 tab-at e bordit).
// Mëso jeton këtu: /stervitja/meso/…; lidhjet e vjetra /meso/… i kthen src/app/meso.
export default function StervitjaLayout() {
  const opsionet = useOpsionetETabit();
  return (
    <Stack screenOptions={opsionet}>
      {/* Koka e tab-it si te Punët: "Hyr" për mysafirin; zilja dhe bisedat për kërkuesin. */}
      <Stack.Screen name="index" options={{ title: "Stërvitja", headerRight: () => <ButonatEKokes /> }} />
      <Stack.Screen name="meso/index" options={{ title: "Mëso", headerRight: () => <ButoniHyr /> }} />
      <Stack.Screen name="meso/fusha/[id]" options={{ title: "", headerLargeTitleEnabled: false }} />
      <Stack.Screen name="meso/burimi/[id]" options={{ title: "", headerLargeTitleEnabled: false }} />
      <Stack.Screen name="meso/progresi" options={{ title: "", headerLargeTitleEnabled: false }} />
      <Stack.Screen name="meso/certifikatat" options={{ title: "", headerLargeTitleEnabled: false }} />
    </Stack>
  );
}
