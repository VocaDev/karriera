import { Redirect, Stack } from "expo-router";

import { useOpsionetETabit } from "@/components/TabEkrani";
import { useSesioni } from "@/lib/sesioni";

// PP15 · Studenti: qendra e karrierës e universitetit tim (pëlqimi për të ndarë gatishmërinë e grumbulluar) dhe
// rekomandimet e saj. Hyrja: rreshti "Qendra e karrierës" te Profili. Vetëm kërkuesi.
export default function QendraLayout() {
  const opsionet = useOpsionetETabit();
  const { profili, duke_ngarkuar } = useSesioni();
  if (!duke_ngarkuar && profili?.lloji !== "kerkues") return <Redirect href="/" />;
  return (
    <Stack screenOptions={opsionet}>
      <Stack.Screen name="index" options={{ title: "Qendra e karrierës" }} />
    </Stack>
  );
}
