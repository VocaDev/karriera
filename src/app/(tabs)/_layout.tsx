import AsyncStorage from "@react-native-async-storage/async-storage";
import { usePathname, useRouter, type Href } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { useEffect, useState } from "react";

import { useFtesatETeReja } from "@/components/ftesat/useFtesatETeReja";
import { opsionetETabeve } from "@/components/ngjyratESistemit";
import { useNjoftim } from "@/components/Njoftimet";
import { prekja } from "@/lib/prekja";
import { HYR_PERSERI, tekstiIPlote } from "@/lib/mesazhet";
import { useNjoftimiIFtesaveTeReja, useNjoftimiIPuneveTeReja } from "@/lib/kujtesat";
import { degjoPunetERe } from "@/lib/punet";
import { CELESI_I_MIRESEARDHJES } from "@/lib/mireseardhja";
import { useSesioni } from "@/lib/sesioni";
import { useSesioniSkaduar } from "@/lib/sesioni-skaduar";
import { useTema } from "@/lib/tema";

// Android: ndërrimi i tab-it ndërsa një ekran po shtohet në stack e mbyllte app-in në hapjen e parë ("FragmentManager is
// already executing transactions", 1 në 8 hapje, 23.12). Prandaj tab-at vizatohen, pastaj ndërrohet tab-i, pastaj hapet
// mirëseardhja, secili më vete. Të dyja pritjet mbeten poshtë ekranit të hapjes (Ngarkimi).
const PRITJA_MES_KALIMEVE = 200;

// Tab-at e Kërkuesit të punës (bordi): Sot · Punët · Stërvitja · Profili; Mëso është brenda Stërvitjes. I sheh edhe mysafiri (pa llogari).
// Kur një punëdhënës poston, kërkuesi merr njoftimin dhe shenjën me numrin e vërtetë te "Punët".
export default function TabLayout() {
  const t = useTema();
  const njofto = useNjoftim();
  const router = useRouter();
  const { mysafir, profili, sesioni } = useSesioni();
  const uid = !mysafir && profili?.lloji === "kerkues" ? (sesioni?.user.id ?? null) : null;
  const sesioniSkaduar = useSesioniSkaduar();
  const rruga = usePathname();
  const neListe = rruga === "/pune";
  const [teReja, setTeReja] = useState(0);
  // Ftesat/mesazhet e reja nga kompanitë: shenja te Profili (aty është "Ftesat dhe bisedat"). 0 = pa shenjë.
  const ftesatETeReja = useFtesatETeReja();
  useNjoftimiIFtesaveTeReja(uid);

  // Hyrja te "Punët" e pastron shenjën: i ke parë.
  const [rrugaEFundit, setRrugaEFundit] = useState(rruga);
  if (rruga !== rrugaEFundit) {
    setRrugaEFundit(rruga);
    if (neListe) setTeReja(0);
  }

  // Mysafiri hapet te Punët (hapja e parë pa llogari, ose pas daljes nga llogaria): ato janë çka mund të shohë menjëherë.
  // Hapja e parë pa llogari: mirëseardhja (bordi 01) para punëve; pastaj gjithmonë drejt te Punët.
  useEffect(() => {
    if (!mysafir) return;
    let aktiv = true;
    let ora: ReturnType<typeof setTimeout> | undefined;
    const pastaj = (veprimi: () => void) => {
      ora = setTimeout(() => aktiv && veprimi(), PRITJA_MES_KALIMEVE);
    };
    AsyncStorage.getItem(CELESI_I_MIRESEARDHJES)
      .catch(() => "1")
      .then((v) => {
        if (!aktiv) return;
        // Punët poshtë, mirëseardhja sipër: "Shiko punët" thjesht e mbyll. Një kalim në një kohë (PRITJA_MES_KALIMEVE).
        pastaj(() => {
          router.navigate("/pune");
          if (v !== "1") pastaj(() => router.push("/mirese-vjen" as Href));
        });
      });
    return () => {
      aktiv = false;
      clearTimeout(ora);
    };
  }, [mysafir, router]);

  // Sesioni mbaroi vetë (jo "Dil"): app-i mbetet i hapur si mysafir, dhe e themi një herë.
  useEffect(() => {
    if (mysafir && sesioniSkaduar) njofto(tekstiIPlote(HYR_PERSERI), "gabim");
  }, [mysafir, sesioniSkaduar, njofto]);

  // Njoftimet në kohë reale vetëm me llogari: anon s'i merr ngjarjet e Realtime-it, dhe shenja i takon kërkuesit.
  useEffect(() => {
    if (mysafir) return;
    return degjoPunetERe("njoftimi-i-punes-se-re", (puna) => {
      prekja.lehte();
      njofto(`Punë e re: ${puna.titulli} · ${puna.kompania}`, "sukses");
      setTeReja((n) => n + 1);
    });
  }, [mysafir, njofto]);

  // "Punë të reja për rolin tënd" (Cilësimet → Njoftimet): njoftim lokal pasi e lë app-in. Vetëm me llogari.
  useNjoftimiIPuneveTeReja({ aktiv: !mysafir, roli: profili?.roli_synuar ?? null, neListe });

  return (
    // iOS 26 (si Photos): shiriti i tab-ave zvogëlohet kur rrëshqet poshtë dhe kthehet kur ngjitesh (minimizeBehavior,
    // Expo SDK 58; s'ka efekt para iOS 26 dhe në Android). Prekja e tab-it aktiv e çon listën lart vetë (scroll to top,
    // parazgjedhja e NativeTabs): kërkon që ScrollView/FlatList të jetë fëmija i parë i ekranit, si te TabScroll.
    <NativeTabs {...opsionetETabeve(t)} minimizeBehavior="onScrollDown">
      {/* Çdo tab ka Stack-un e vet (titull i madh); "(sot)" është grup, kështu që Kreu mbetet në URL-në "/". */}
      {/* Katër tab-at e bordit (Genti, 30.11): Sot · Punët · Stërvitja · Profili. Mëso është brenda Stërvitjes (/stervitja/meso). */}
      <NativeTabs.Trigger name="(sot)">
        <NativeTabs.Trigger.Label>Sot</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
        {/* Ftesat e reja edhe te Kreu (UX #8): aty del karta e ftesës sipër. */}
        <NativeTabs.Trigger.Badge hidden={ftesatETeReja === 0}>
          {ftesatETeReja === 0 ? undefined : ftesatETeReja > 9 ? "9+" : String(ftesatETeReja)}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pune">
        <NativeTabs.Trigger.Label>Punët</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "briefcase", selected: "briefcase.fill" }} md="work" />
        {/* Shenja vetëm me numër të vërtetë (punë që erdhën pasi e hape listën); pa punë të reja s'ka shenjë. */}
        <NativeTabs.Trigger.Badge hidden={neListe || teReja === 0}>
          {neListe || teReja === 0 ? undefined : String(teReja)}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="stervitja">
        <NativeTabs.Trigger.Label>Stërvitja</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "mic", selected: "mic.fill" }} md="mic" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profili">
        <NativeTabs.Trigger.Label>Profili</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person", selected: "person.fill" }} md="person" />
        <NativeTabs.Trigger.Badge hidden={ftesatETeReja === 0}>
          {ftesatETeReja === 0 ? undefined : ftesatETeReja > 9 ? "9+" : String(ftesatETeReja)}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
