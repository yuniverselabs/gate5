import { layers } from "./rules.js";
import { decodeWithSteps } from "./decoder.js";

export function encodeWithSteps(text) {
  if (typeof text !== "string") throw new TypeError("Expected a string.");
  const original = text;
  const steps = [{ name: "English input", text }];
  for (const layer of layers) {
    text = layer.encode(text);
    steps.push({ name: layer.name, text });
  }
  if (process.env.NODE_ENV === "development") {
    const decoded = decodeWithSteps(text);
    if (decoded.text !== original) console.warn("Secret language round-trip failure", {
      original, encodingSteps: steps, encoded: text, decodingSteps: decoded.steps, decoded: decoded.text,
    });
  }
  return { text, steps };
}

export function encode(text) { return encodeWithSteps(text).text; }
export function validateRoundTrip(original) {
  const encoded = encode(original);
  const decoded = decodeWithSteps(encoded).text;
  return { valid: original === decoded, original, encoded, decoded };
}
