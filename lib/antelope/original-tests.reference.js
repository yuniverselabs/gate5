import test from "node:test";
import assert from "node:assert/strict";
import { encode, decode, validateRoundTrip } from "./index.js";
import { mappings } from "./rules.js";
import { tokenize } from "./tokenizer.js";

const examples = [
  "Hello", "Hello, how are you?", "This is a secret language.",
  "The quick brown fox jumps over the lazy dog.",
  "She thought the photograph looked strange.", "What's happening tonight?",
  "I really like this!", "Hello    there.", "Multiple\nlines\nshould\nwork.",
  "", "\tTabs\t\r\nMixed\nlines  ", "TH Th tH th SH Sh sH sh CH Ch cH ch PH Ph pH ph QU Qu qU qu",
  "Literal ɸ ʃ ʧ ϕ ʠ ʀ ʟ $ 7 ~ ~1:ɸ ~61; ~007e;",
  "Café e\u0301 日本語 العربية 😀 👩‍💻 \u0000 \ud800 \udfff",
  "AEIOU aeiou R L S T r l s t 1234567890",
];
for (const original of examples) test("Round trip: " + JSON.stringify(original), () => {
  assert.equal(decode(encode(original)), original);
  assert.equal(tokenize(original).join(""), original);
  assert.deepEqual(validateRoundTrip(original), { valid: true, original, encoded: encode(original), decoded: original });
});
test("Exact version 1 mappings and inverse", () => {
  assert.equal(encode("aeiou"), "eioua");
  assert.equal(encode("AEIOU"), "EIOUA");
  for (const [source, target] of Object.entries(mappings)) {
    assert.equal(encode(source), target);
    assert.equal(decode(target), source);
  }
});
test("Every UTF-16 code unit, including unpaired surrogates", () => {
  for (let start = 0; start < 65536; start += 256) {
    const original = String.fromCharCode(...Array.from({ length: 256 }, (_, offset) => start + offset));
    assert.equal(decode(encode(original)), original);
  }
});
test("Deterministic mixed-text fuzzing", () => {
  let seed = 42;
  const alphabet = Array.from(examples.join(""));
  for (let trial = 0; trial < 2000; trial++) {
    let original = "";
    for (let i = 0; i < 100; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      original += alphabet[seed % alphabet.length];
    }
    assert.equal(decode(encode(original)), original);
  }
});
