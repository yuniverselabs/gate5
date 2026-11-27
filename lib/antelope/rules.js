import { mapUnescaped } from "./tokenizer.js";

export const VERSION = 1;
export const mappings = Object.freeze({
  th: "ɸ", sh: "ʃ", ch: "ʧ", ph: "ϕ", qu: "ʠ",
  r: "ʀ", l: "ʟ", s: "$", t: "7",
});
const inverse = Object.fromEntries(Object.entries(mappings).map(([key, value]) => [value, key]));
if (Object.keys(inverse).length !== Object.keys(mappings).length) throw new Error("Symbol mappings must be unique.");
const reserved = new Set(["~", ...Object.values(mappings)]);
const vowels = "aeiou";

function rotate(text, offset) {
  return mapUnescaped(text, char => {
    const index = vowels.indexOf(char.toLowerCase());
    if (index === -1) return char;
    const replacement = vowels[(index + offset) % vowels.length];
    return char === char.toUpperCase() ? replacement.toUpperCase() : replacement;
  });
}

// Case mask: bit 0 = first character uppercase, bit 1 = second uppercase.
// Lowercase symbols stay compact. E.g. th → ɸ, Th → ~1:ɸ, tH → ~2:ɸ.
export const layers = [
  {
    name: "Escape literal reserved characters",
    encode: text => Array.from(text, char => reserved.has(char) ? "~" + char.codePointAt(0).toString(16) + ";" : char).join(""),
    decode: text => text.replace(/~([0-9a-f]+);/g, (match, hex) => {
      const point = Number.parseInt(hex, 16);
      return point <= 0x10ffff ? String.fromCodePoint(point) : match;
    }),
  },
  {
    name: "Substitute symbols and preserve case",
    encode: text => text.replace(/~[0-9a-f]+;|th|sh|ch|ph|qu|[rlst]/gi, match => {
      if (match.startsWith("~")) return match;
      const mask = Array.from(match).reduce((value, char, index) => value | (char === char.toUpperCase() ? 1 << index : 0), 0);
      return (mask ? "~" + mask + ":" : "") + mappings[match.toLowerCase()];
    }),
    decode: text => text.replace(/~[0-9a-f]+;|(?:~([1-3]):)?([ɸʃʧϕʠʀʟ$7])/gu, (match, mask, symbol) => {
      if (!symbol) return match;
      return Array.from(inverse[symbol], (char, index) => Number(mask || 0) & (1 << index) ? char.toUpperCase() : char).join("");
    }),
  },
  { name: "Rotate vowels", encode: text => rotate(text, 1), decode: text => rotate(text, 4) },
];
