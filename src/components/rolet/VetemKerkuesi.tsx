// Roja e rrugëve të reja të kërkuesit (/ftesat, /qendra): çdo llogari tjetër kthehet në fillim. Rrugët s'janë te
// Stack.Protected i _layout.tsx (s'është skedari im); të dhënat i mbron gjithsesi serveri (funksionet kontrollojnë llojin).
import { Redirect } from "expo-router";
import type { ReactNode } from "react";

import { useSesioni } from "@/lib/sesioni";

export default function VetemKerkuesi({ children }: { children: ReactNode }) {
  const { profili, duke_ngarkuar } = useSesioni();
  if (!duke_ngarkuar && profili?.lloji !== "kerkues") return <Redirect href="/" />;
  return <>{children}</>;
}
