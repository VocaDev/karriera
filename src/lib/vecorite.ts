// Veçoritë e rrjedhës kryesore (HARTA.md) dhe gjendja e tyre, për Kreun dhe Stërvitjen.
// Kur një veçori del gati: vendos `href` dhe `gjendja: { lloji: "gati" }`. Ndrysho vetëm rreshtin tënd.
import type { Href } from "expo-router";

export type Gjendja =
  | { lloji: "gati" }
  | { lloji: "ndertim"; kush: "Genti" | "Edoniku" }
  | { lloji: "vjen"; kur: string };

export type Vecoria = {
  celesi: "cv" | "punet" | "gati" | "intervista" | "rezultatet";
  titulli: string;
  pershkrimi: string;
  href: Href | null;
  gjendja: Gjendja;
};

export const VECORITE: Vecoria[] = [
  {
    celesi: "cv",
    titulli: "CV-ja ime",
    pershkrimi: "Ngarko ose ndërto CV-në; AI-ja e analizon",
    href: "/cv",
    gjendja: { lloji: "gati" },
  },
  {
    celesi: "punet",
    titulli: "Punët",
    pershkrimi: "Shpallje nga punëdhënësit; ⭐ i ruan për vete",
    href: "/pune",
    gjendja: { lloji: "gati" },
  },
  {
    celesi: "gati",
    titulli: "A jam gati?",
    pershkrimi: "Punët e tua të ruajtura dhe sa je gati për secilën",
    href: "/gati" as Href, // rruga e re: typed routes ende pa u rigjeneruar
    gjendja: { lloji: "gati" },
  },
  {
    celesi: "intervista",
    titulli: "Intervista me AI",
    pershkrimi: "AI-ja të pyet për punën që zgjedh; me tekst tani, me zë së shpejti",
    href: "/intervista",
    gjendja: { lloji: "gati" },
  },
  {
    celesi: "rezultatet",
    titulli: "Rezultatet",
    pershkrimi: "Shiko notën dhe feedback-un e intervistës së fundit",
    href: "/intervista/rezultatet",
    gjendja: { lloji: "gati" },
  },
];

// "Ndërto CV-në me AI (pa CV)" del TANI: vendimi i Gentit, 11.11 (HARTA e linte pas Demo Day-t).
// Pas Demo Day-t mbeten: formatet e tjera (Europass, EU, US, UK, ATS), rishkrimi në anglisht dhe
// karta "Ndaje" për rrjetet sociale. Kodi i tyre mbetet; ekranet/butonat s'hapen derisa kjo të bëhet true.
export const CV_PAS_DEMO_DAY_HAPUR = false;
export const TEKSTI_PAS_DEMO_DAY = "Vjen pas Demo Day-t";

// Push nga serveri: app-i vetëm regjistron token-in (tabela pajisjet, migrimi 20261129130000), dhe vetëm pas lejes që
// përdoruesi e jep vetë me një prekje. I sigurt pa sender-in: pa tabelë ose pa build të vërtetë, thjesht s'ruhet asgjë.
// Dërgimi është në server (docs/njoftimet.md). Kujtesat lokale (src/lib/kujtesat.ts) mbeten si ishin.
export const PUSH_NGA_SERVERI = true;

export function tekstiIGjendjes(g: Gjendja): string {
  if (g.lloji === "gati") return "Gati";
  if (g.lloji === "ndertim") return `Në ndërtim · ${g.kush}`;
  return `Vjen më ${g.kur}`;
}
