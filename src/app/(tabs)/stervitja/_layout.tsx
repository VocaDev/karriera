import { Stack } from "expo-router";

import ButoniHyr from "@/components/ButoniHyr";
import ButonatEKokes from "@/components/KokaEPuneve";
import { useOpsionetETabit, usePaTitullTeMadh } from "@/components/TabEkrani";
import { useSesioni } from "@/lib/sesioni";

// Tab-i "Stërvitja" (bordi 44): intervista, praktika dhe Mëso në një Stack (Genti, 30.11: 4 tab-at e bordit).
// Mëso jeton këtu: /stervitja/meso/…; lidhjet e vjetra /meso/… i kthen src/app/meso.
export default function StervitjaLayout() {
  const opsionet = useOpsionetETabit();
  const paTitull = usePaTitullTeMadh();
  const { mysafir } = useSesioni();
  return (
    <Stack screenOptions={opsionet}>
      {/* Koka e tab-it si te Punët: "Hyr" për mysafirin; zilja dhe bisedat për kërkuesin. */}
      <Stack.Screen name="index" options={{ title: "Stërvitja", headerRight: () => <ButonatEKokes /> }} />
      {/* Me llogari s'ka buton: undefined, jo një buton që kthen null. iOS 26 e vizaton kapsulën edhe kur është bosh. */}
      <Stack.Screen name="meso/index" options={{ title: "Mëso", headerRight: mysafir ? () => <ButoniHyr /> : undefined }} />
      <Stack.Screen name="meso/fusha/[id]" options={{ title: "", ...paTitull }} />
      <Stack.Screen name="meso/burimi/[id]" options={{ title: "", ...paTitull }} />
      <Stack.Screen name="meso/progresi" options={{ title: "", ...paTitull }} />
      <Stack.Screen name="meso/certifikatat" options={{ title: "", ...paTitull }} />
    </Stack>
  );
}
