// Katalogu i plotë i Mëso-s (aftësitë + burimet), i paketuar në app: shfletimi punon edhe pa internet.
import { AFTESITE } from "./aftesite";
import { BURIMET } from "./burimet";
import type { Burimi, Katalogu } from "./tipet";

export const KATALOGU: Katalogu = { aftesite: AFTESITE, burimet: BURIMET };

export function gjejBurimin(id: string | undefined): Burimi | undefined {
  return BURIMET.find((b) => b.id === id);
}

export const emriIAftesise = (id: string): string => AFTESITE.find((a) => a.id === id)?.emri ?? id;
