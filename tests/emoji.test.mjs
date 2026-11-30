import { test } from "node:test";
import assert from "node:assert/strict";

import { paEmoji } from "../src/lib/emoji.ts";

test("paEmoji: heq emoji-t, flamujt dhe ZWJ, ruan shqipen", () => {
  assert.equal(paEmoji("🌍 Junior Machine Learning Engineer, Remote"), "Junior Machine Learning Engineer, Remote");
  assert.equal(paEmoji("⭐️ Zhvillues/e 🇽🇰 në Prishtinë 👩‍💻"), "Zhvillues/e në Prishtinë");
  assert.equal(paEmoji("Menaxher/e i/e Shitjeve – Çikago"), "Menaxher/e i/e Shitjeve – Çikago");
  assert.equal(paEmoji("Zyrtar/e i/e TI-së"), "Zyrtar/e i/e TI-së");
});
