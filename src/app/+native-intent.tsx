import { rrugaNgaSistemi } from "@/lib/google-linku";

// Linkut të kthimit nga Google (src/lib/google.ts) s'i përgjigjet asnjë ekran: pa këtë, expo-router hapte "s'u gjet".
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string | null {
  return rrugaNgaSistemi(path, initial);
}
