import { Stack } from "expo-router";

import ButoniHyr from "@/components/ButoniHyr";
import ButoniIBisedave from "@/components/ftesat/ButoniIBisedave";
import { useOpsionetETabit } from "@/components/TabEkrani";

// Stack-u i tab-it "Kreu" (dikur "Sot"; i njëjti emër si te punëdhënësi): titulli i madh i sistemit (AGENTS.md, "Native feel" #1).
// "Hyr" në kokë vetëm për mysafirin.
export default function SotLayout() {
  const opsionet = useOpsionetETabit();
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{
          title: "Kreu",
          // Lart djathtas: "Hyr" për mysafirin, flluska e bisedave (ftesat, me numrin e të rejave) për kërkuesin.
          headerRight: () => (
            <>
              <ButoniHyr />
              <ButoniIBisedave />
            </>
          ),
        }} />
    </Stack>
  );
}
