import { Stack } from "expo-router";

import ButoniHyr from "@/components/ButoniHyr";
import { useOpsionetETabit } from "@/components/TabEkrani";

// Stack-u i tab-it "Mëso" (Genti, 28.11: Mëso ka shtëpinë e vet, Stërvitja mbetet vetëm intervista).
// URL-të mbeten /meso, /meso/fusha/[id], /meso/burimi/[id], /meso/progresi, /meso/certifikatat: "(tabs)" është grup.
export default function MesoLayout() {
  const opsionet = useOpsionetETabit();
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{ title: "Mëso", headerRight: () => <ButoniHyr /> }} />
      <Stack.Screen name="fusha/[id]" options={{ title: "", headerLargeTitleEnabled: false }} />
      <Stack.Screen name="burimi/[id]" options={{ title: "", headerLargeTitleEnabled: false }} />
      <Stack.Screen name="progresi" options={{ title: "", headerLargeTitleEnabled: false }} />
      <Stack.Screen name="certifikatat" options={{ title: "", headerLargeTitleEnabled: false }} />
    </Stack>
  );
}
