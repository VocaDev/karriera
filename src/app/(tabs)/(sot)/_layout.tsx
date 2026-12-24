import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";

import ButoniHyr from "@/components/ButoniHyr";
import ButoniIBisedave from "@/components/ftesat/ButoniIBisedave";
import ButoniINjoftimeve from "@/components/njoftimet/ButoniINjoftimeve";
import { useOpsionetETabit, usePaTitullTeMadh } from "@/components/TabEkrani";

// Stack-u i tab-it "Kreu" (dikur "Sot"; i njëjti emër si te punëdhënësi): titulli i madh i sistemit (AGENTS.md, "Native feel" #1).
// "Hyr" në kokë vetëm për mysafirin.
export default function SotLayout() {
  const opsionet = useOpsionetETabit();
  const paTitull = usePaTitullTeMadh();
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{
          title: "Kreu",
          // Bordi 08: pa titull "Kreu"; titulli i ekranit është përshëndetja e madhe brenda përmbajtjes.
          headerTitle: "",
          ...paTitull,
          // Lart djathtas: "Hyr" për mysafirin, flluska e bisedave (ftesat, me numrin e të rejave) për kërkuesin.
          // Zilja e para, pastaj bisedat (Genti, 29.11), me hapësirë mes tyre; secili ≥ 44 pt.
          headerRight: () => (
            <View style={styles.butonat}>
              <ButoniHyr />
              <ButoniINjoftimeve />
              <ButoniIBisedave />
            </View>
          ),
        }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  butonat: { flexDirection: "row", alignItems: "center", gap: 4 },
});
