import { test } from "node:test";
import assert from "node:assert/strict";
import { eshteKthimiNgaGoogle, eshteLlogariERe, lexoPergjigjen, rrugaNgaSistemi } from "../src/lib/google-linku.ts";

test("lexoPergjigjen: kodi, anulimi dhe gabimi", () => {
  assert.deepEqual(lexoPergjigjen("karriera:///hyrja-google?code=abc-1"), { lloji: "kodi", kodi: "abc-1" });
  assert.deepEqual(lexoPergjigjen("exp://1.2.3.4:8081/--/hyrja-google?code=x#"), { lloji: "kodi", kodi: "x" });
  assert.deepEqual(lexoPergjigjen("karriera:///hyrja-google?error=access_denied&code=x"), { lloji: "anuluar" });
  assert.deepEqual(lexoPergjigjen("karriera:///hyrja-google#error=server_error"), { lloji: "gabim" });
  assert.deepEqual(lexoPergjigjen("karriera:///hyrja-google"), { lloji: "gabim" });
});

test("tokenat në link s'pranohen: vetëm kodi (PKCE)", () => {
  assert.deepEqual(lexoPergjigjen("karriera:///hyrja-google#access_token=a&refresh_token=b"), { lloji: "gabim" });
});

test("rrugaNgaSistemi: kthimi nga Google s'hap ekran; linqet e tjera s'preken", () => {
  assert.equal(rrugaNgaSistemi("karriera:///hyrja-google?code=x", false), null);
  assert.equal(rrugaNgaSistemi("/hyrja-google?code=x", true), "/");
  for (const l of ["karriera:///fjalekalimi-i-ri#access_token=a", "/pune/hyrja-google-2", "/hyrja"]) {
    assert.equal(rrugaNgaSistemi(l, false), l);
    assert.equal(eshteKthimiNgaGoogle(l), false);
  }
});

test("eshteLlogariERe: vetëm kur hyrja e parë është krijimi", () => {
  assert.equal(eshteLlogariERe("2026-12-29T10:00:00Z", "2026-12-29T10:00:02Z"), true);
  assert.equal(eshteLlogariERe("2026-12-01T10:00:00Z", "2026-12-29T10:00:02Z"), false);
  assert.equal(eshteLlogariERe("2026-12-29T10:00:00Z", undefined), false);
});
