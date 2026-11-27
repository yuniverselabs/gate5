import { layers } from "./rules.js";

export function decodeWithSteps(text) {
  if (typeof text !== "string") throw new TypeError("Expected a string.");
  const steps = [{ name: "Secret input", text }];
  for (const layer of [...layers].reverse()) {
    text = layer.decode(text);
    steps.push({ name: "Undo: " + layer.name, text });
  }
  return { text, steps };
}

export function decode(text) { return decodeWithSteps(text).text; }
