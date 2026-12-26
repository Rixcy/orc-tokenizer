import { shapeTokenResult, type RawToken } from "./view-data";

export function tokenPage(tokens: RawToken[], index: number, size: number) {
  const start = Math.floor(index / size) * size;
  const { visible, remaining } = shapeTokenResult(tokens, size, start);
  return { start, visible, remaining };
}

// The editor counts UTF-16 code units. The tokenizer can split even one
// character across tokens, so find the final byte before the caret.
export function tokenAtCaret(tokens: RawToken[], text: string, caret: number) {
  let remaining = new TextEncoder().encode(text.slice(0, caret)).length;
  for (const [index, token] of tokens.entries()) {
    remaining -= token.bytes.length;
    if (remaining <= 0) return index;
  }
  return Math.max(0, tokens.length - 1);
}

// An island belongs to a position on the map. Repeated tokens can share an ID.
export function tokenPlace(token: RawToken, slot: number) {
  return {
    id: "island-" + slot,
    state: "token",
    progress: Math.min(1, (token.bytes.length - 1) / 4),
    crew: token.bytes.length > 1 ? ["Keeper"] : [],
  };
}
