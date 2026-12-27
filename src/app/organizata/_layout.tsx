import { NativeTabs } from "expo-router/native-tabs";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { opsionetETabeve } from "@/components/ngjyratESistemit";
import { numriIFtesaveTeReja } from "@/lib/ftesat";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

// Tab-at e organizatës. Kërkuesi s'i sheh kurrë: roja te _layout.tsx. Edhe sikur t'i hapte, RLS-i s'e lejon.
// Punëdhënësi (bordi, rreshti 8, ekranet 59–66 + plani 3.9 E1): Kreu · Pozitat · Kandidatët · Ftesat · Kompania.
// Qendra (bordi, rreshti 13, PP15): Paneli · Thirrjet · Partnerët · Profili.
// Tab-at që s'i përkasin llojit të llogarisë janë `hidden`: s'shfaqen dhe s'hapen dot.
export default function OrganizataLayout() {
  const t = useTema();
  const { profili } = useSesioni();
  const punedhenes = profili?.lloji === "punedhenes";
  // Badge-i i Ftesave: vetëm numri i vërtetë i ftesave me diçka të re (AGENTS.md "Native feel" #5).
  const [teReja, setTeReja] = useState(0);
  // Lexohet kur hapet, kur app-i kthehet në plan të parë dhe çdo minutë (pa push në Expo Go).
  useEffect(() => {
    if (!punedhenes) return;
    const lexo = () => {
      numriIFtesaveTeReja().then(setTeReja);
    };
    lexo();
    const ora = setInterval(lexo, 60_000);
    const aplikacioni = AppState.addEventListener("change", (g) => {
      if (g === "active") lexo();
    });
    return () => {
      clearInterval(ora);
      aplikacioni.remove();
    };
  }, [punedhenes]);
  return (
    <NativeTabs {...opsionetETabeve(t)}>
      <NativeTabs.Trigger name="(kreu)">
        <NativeTabs.Trigger.Label>{punedhenes ? "Kreu" : "Paneli"}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={punedhenes ? { default: "house", selected: "house.fill" } : { default: "chart.bar", selected: "chart.bar.fill" }}
          md={punedhenes ? "home" : "bar_chart"}
        />
      </NativeTabs.Trigger>
      {/* Qendra poston praktika dhe thirrje si punëdhënës (bordi 99): lista e saj me totalet e korrigjuara (pa punët private). */}
      <NativeTabs.Trigger name="pozitat">
        <NativeTabs.Trigger.Label>{punedhenes ? "Pozitat" : "Thirrjet"}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "briefcase", selected: "briefcase.fill" }} md="work" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="kandidatet" hidden={!punedhenes}>
        <NativeTabs.Trigger.Label>Kandidatët</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person.2", selected: "person.2.fill" }} md="group" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="ftesat" hidden={!punedhenes}>
        <NativeTabs.Trigger.Label>Ftesat</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "bubble.left.and.bubble.right", selected: "bubble.left.and.bubble.right.fill" }} md="forum" />
        {/* Me 0 duhet `undefined`: me tekst brenda, NativeTabs e shfaq shenjën edhe kur është `hidden`. */}
        <NativeTabs.Trigger.Badge hidden={teReja === 0}>{teReja === 0 ? undefined : teReja > 9 ? "9+" : String(teReja)}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="kompania" hidden={!punedhenes}>
        <NativeTabs.Trigger.Label>Kompania</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "building.2", selected: "building.2.fill" }} md="apartment" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="partneret" hidden={punedhenes}>
        <NativeTabs.Trigger.Label>Partnerët</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "building.2", selected: "building.2.fill" }} md="apartment" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profili" hidden={punedhenes}>
        <NativeTabs.Trigger.Label>Profili</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person", selected: "person.fill" }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
