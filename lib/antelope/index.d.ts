export function encode(text: string): string;
export function decode(text: string): string;
export function encodeWithSteps(text: string): { text: string; steps: { name: string; text: string }[] };
export function decodeWithSteps(text: string): { text: string; steps: { name: string; text: string }[] };
export function validateRoundTrip(original: string): { valid: boolean; original: string; encoded: string; decoded: string };
