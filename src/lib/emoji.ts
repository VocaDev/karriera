// Pa emoji në UI (vetëm ikonat tona): titujt nga portalet ndonjëherë vijnë me "🌍", "⭐", flamuj etj.
// I pastër, pa importe: tests/emoji.test.mjs.

// Emoji, simbolet piktografike, flamujt, ZWJ, zgjedhësit e variantit dhe tasti me kornizë (pa \p{}: Hermes i sigurt).
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}]/gu;

/** Heq emoji-t dhe hapësirat e tepërta; s'prek shkronjat shqipe (ë, ç). */
export function paEmoji(teksti: string): string {
  return teksti.replace(EMOJI, "").replace(/\s+/g, " ").replace(/^[\s,;:·–-]+/, "").trim();
}
