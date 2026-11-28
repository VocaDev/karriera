import { Stack } from "expo-router";

import { useOpsionetETabit } from "@/components/TabEkrani";

// Stack-u i tab-it "Partnerët" të qendrës (bordi 101, PP15): kompanitë e verifikuara dhe ftesat e partneritetit.
export default function PartneretLayout() {
  const opsionet = useOpsionetETabit();
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{ title: "Partnerët" }} />
    </Stack>
  );
}
