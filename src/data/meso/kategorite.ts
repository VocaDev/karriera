// Fushat te "Shfleto sipas fushës". Çelësat dhe emrat janë ata të supabase/functions/_shared/kategorite.ts
// (testi tests/meso-burimet.test.mjs i krahason, që të mos ndahen). Vetëm "tjeter" quhet ndryshe në ekran.
import type { KategoriaMeso } from "./tipet";

export type FushaMeso = { id: KategoriaMeso; emri: string; ikona: { ios: string; android: string } };

export const FUSHAT: readonly FushaMeso[] = [
  { id: "tjeter", emri: "Për çdo punë", ikona: { ios: "star.fill", android: "star" } },
  { id: "teknologji", emri: "Teknologji dhe softuer", ikona: { ios: "laptopcomputer", android: "computer" } },
  { id: "zyre", emri: "Zyrë, administratë dhe PR", ikona: { ios: "doc.text.fill", android: "description" } },
  { id: "shitje", emri: "Shitje dhe shërbim ndaj klientit", ikona: { ios: "cart.fill", android: "shopping_cart" } },
  { id: "hoteleri", emri: "Hoteleri, gastronomi dhe turizëm", ikona: { ios: "fork.knife", android: "restaurant" } },
  { id: "shendetesi", emri: "Shëndetësi dhe farmaci", ikona: { ios: "cross.case.fill", android: "medical_services" } },
  { id: "arsim", emri: "Arsim dhe trajnim", ikona: { ios: "graduationcap.fill", android: "school" } },
  { id: "marketing", emri: "Marketing dhe media", ikona: { ios: "megaphone.fill", android: "campaign" } },
  { id: "financa", emri: "Financë, kontabilitet dhe bankë", ikona: { ios: "banknote.fill", android: "payments" } },
  { id: "transport", emri: "Transport, logjistikë dhe depo", ikona: { ios: "shippingbox.fill", android: "local_shipping" } },
  { id: "teknike", emri: "Inxhinieri, ndërtim dhe prodhim", ikona: { ios: "wrench.and.screwdriver.fill", android: "construction" } },
];

export function gjejFushen(id: string | undefined): FushaMeso | undefined {
  return FUSHAT.find((f) => f.id === id);
}
