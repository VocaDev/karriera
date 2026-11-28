import { Stack } from "expo-router";

import { useOpsionetETabit } from "@/components/TabEkrani";

// Stack-u i tab-it "Profili" të organizatës: i njëjti titull i madh si tab-at e tjerë (AGENTS.md, "Native feel" #1).
// Pa të, Profili i qendrës ishte i vetmi tab pa kokë dhe titulli dukej ndryshe (raporti i QA-së, 28.11).
export default function ProfiliLayout() {
  const opsionet = useOpsionetETabit();
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{ title: "Profili" }} />
    </Stack>
  );
}
