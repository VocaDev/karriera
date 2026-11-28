// Emra unikë për kanalet e Supabase Realtime. Pa asnjë import, që testet ta provojnë.
// `channel(emri)` i realtime-js e kthen kanalin ekzistues kur emri përsëritet: dëgjuesi i dytë hedh
// "cannot add postgres_changes callbacks … after subscribe()" (ekran i kuq), dhe `removeChannel` nga një ekran
// ia heq dëgjuesin edhe tjetrit. Prandaj çdo abonim ka kanalin e vet.

let numri = 0;

/** "baza-<koha>-<numri>". Koha: pas një rifreskimi të kodit numëruesi nis nga e para, por klienti i Supabase mbetet. */
export function emriUnikIKanalit(baza: string): string {
  numri += 1;
  return `${baza}-${Date.now().toString(36)}-${numri}`;
}
