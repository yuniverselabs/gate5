// Iterate Unicode code points without normalizing or losing any whitespace.
// Escape sequences are atomic so later layers cannot alter their hex digits.
export function tokenize(text) {
  if (typeof text !== "string") throw new TypeError("Expected a string.");
  return text.match(/~[0-9a-f]+;|[\s\S]/gu) || [];
}

export function mapUnescaped(text, transform) {
  return tokenize(text).map(token => /^~[0-9a-f]+;$/.test(token) ? token : transform(token)).join("");
}
