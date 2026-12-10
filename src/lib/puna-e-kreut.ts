// Puna që tregon karta "Hapi i radhës" te Kreu (10.12, "Ndërro punën"): zgjedhja ruhet në telefon për çdo llogari.
// Zgjedhja është vetëm një id; cila punë del vërtet e vendos punaEHeroit() (src/lib/kreu-logjika.ts), që kthehet te
// zgjedhja automatike kur puna s'është më. Lista e fundit e Kreut mbahet në kujtesë që fleta të hapet pa pritje.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";

export type PunaPerNderrim = { puna_id: string; titulli: string; kompania: string; perqindja: number };

const celesi = (uid: string) => `karriera.kreu.puna.${uid}`;
const zgjedhjet = new Map<string, string | null>();
const lexuar = new Set<string>();
const degjuesit = new Set<() => void>();
const njofto = () => degjuesit.forEach((f) => f());
const degjo = (f: () => void) => {
  degjuesit.add(f);
  return () => {
    degjuesit.delete(f);
  };
};

let lista: { uid: string; punet: readonly PunaPerNderrim[] } | null = null;

/** Id-ja e punës që zgjodhi ky përdorues për kartën (null = zgjedhja automatike, ose ende pa u lexuar). */
export function usePunaEZgjedhur(uid: string | null): string | null {
  useEffect(() => {
    if (!uid || lexuar.has(uid)) return;
    lexuar.add(uid);
    AsyncStorage.getItem(celesi(uid))
      .then((v) => {
        // Një zgjedhje e bërë ndërkohë (fleta) fiton mbi atë të lexuar nga telefoni.
        if (v && !zgjedhjet.has(uid)) {
          zgjedhjet.set(uid, v);
          njofto();
        }
      })
      .catch(() => {});
  }, [uid]);
  const merr = () => (uid ? zgjedhjet.get(uid) ?? null : null);
  return useSyncExternalStore(degjo, merr, merr);
}

/** Ruan punën e zgjedhur për kartën; karta ndërrohet menjëherë. */
export function zgjidhPunenEKreut(uid: string, punaId: string): void {
  zgjedhjet.set(uid, punaId);
  njofto();
  AsyncStorage.setItem(celesi(uid), punaId).catch(() => {});
}

/** Kreu e jep listën e punëve me rezultat para se të hapë fletën. */
export function vendosListenPerNderrim(uid: string, punet: readonly PunaPerNderrim[]): void {
  lista = { uid, punet };
}

/** Lista që dha Kreu për këtë përdorues, ose null (p.sh. fleta u hap pas një rifreskimi të faqes në web). */
export function listaPerNderrim(uid: string | null): readonly PunaPerNderrim[] | null {
  return uid && lista?.uid === uid ? lista.punet : null;
}
