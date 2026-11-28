// A1: pa internet, Expo SDK 58 hedh "fetch failed: …". Nëse s'njihet, kërkuesi, punëdhënësi dhe qendra mbeten
// jashtë app-it te "S'u lexua profili yt". Teksti më poshtë është ai i logcat-it (vetëm hosti është shembull).
import assert from "node:assert/strict";
import { test } from "node:test";

import { eshtePaInternet } from "../src/lib/gabimet-rrjeti.ts";

const ANDROID =
  'fetch failed: java.net.UnknownHostException: Unable to resolve host "shembull.supabase.co": No address associated with hostname';

test("mesazhi i saktë i Expo 58 njihet si pa internet (fetch, PostgREST, Storage)", () => {
  assert.equal(eshtePaInternet({ message: ANDROID }), true);
  // PostgREST e kthen me emrin e gabimit përpara dhe me code bosh.
  assert.equal(eshtePaInternet({ message: `Error: ${ANDROID}`, code: "" }), true);
  assert.equal(eshtePaInternet({ name: "StorageUnknownError", message: ANDROID }), true);
});

test("tekstet e vjetra dhe gabimi i auth-it njihen ende", () => {
  for (const message of ["Network request failed", "TypeError: Failed to fetch", "Network Error"]) {
    assert.equal(eshtePaInternet({ message }), true, message);
  }
  assert.equal(eshtePaInternet({ name: "AuthRetryableFetchError", message: "{}" }), true);
});

test("gabimet e serverit dhe anulimi s'janë pa internet", () => {
  assert.equal(eshtePaInternet({ message: "Invalid login credentials", code: "invalid_credentials", status: 400 }), false);
  assert.equal(eshtePaInternet({ message: 'permission denied for table "punet"', code: "42501" }), false);
  assert.equal(eshtePaInternet({ message: "fetch failed: The operation was aborted." }), false);
  assert.equal(eshtePaInternet({ name: "AbortError", message: "fetch failed: x" }), false);
  assert.equal(eshtePaInternet({}), false);
});
