import { Redirect, Stack } from "expo-router";

import { useOpsionetETabit } from "@/components/TabEkrani";
import { useSesioni } from "@/lib/sesioni";

// Ftesat dhe bisedat e kërkuesit (plani 3.9, C1–C6; PP11 ekrani 69). Hyrja: rreshti "Ftesat dhe bisedat" te Profili.
// Vetëm kërkuesi: çdo llogari tjetër kthehet në fillim (të dhënat i mbron gjithsesi serveri).
export default function FtesatLayout() {
  const opsionet = useOpsionetETabit();
  const { profili, duke_ngarkuar } = useSesioni();
  if (!duke_ngarkuar && profili?.lloji !== "kerkues") return <Redirect href="/" />;
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{ title: "Ftesat" }} />
      <Stack.Screen name="[id]" options={{ title: "", headerLargeTitleEnabled: false }} />
    </Stack>
  );
}
