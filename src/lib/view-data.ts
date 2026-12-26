export interface RawToken {
  id: number;
  bytes: Uint8Array;
}

export interface DisplayToken extends RawToken {
  index: number;
  display: string;
  color: number;
}

const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

export function displayBytes(bytes: Uint8Array): string {
  try {
    const text = utf8.decode(bytes);
    if (text.length === 0) return "∅";
    return text
      .replaceAll(" ", "·")
      .replaceAll("\n", "↵")
      .replaceAll("\r", "␍")
      .replaceAll("\t", "⇥");
  } catch {
    return Array.from(bytes, (byte) => `\\x${byte.toString(16).padStart(2, "0")}`).join("");
  }
}

export function byteHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(" ");
}

export function tokenColorIndex(index: number): number {
  return index % 6;
}

export function displayToken(token: RawToken, index: number): DisplayToken {
  return { ...token, index, display: displayBytes(token.bytes), color: tokenColorIndex(index) };
}

export function shapeTokenResult(tokens: RawToken[], limit = 200, start = 0) {
  const visible = tokens.slice(start, start + limit).map((token, offset) => displayToken(token, start + offset));

  return {
    visible,
    total: tokens.length,
    remaining: Math.max(0, tokens.length - start - visible.length),
  };
}

export function promptMetrics(prompt: string, tokenCount: number) {
  const characters = Array.from(prompt).length;
  const bytes = new TextEncoder().encode(prompt).length;
  return {
    characters,
    bytes,
    tokens: tokenCount,
    charactersPerToken: tokenCount === 0 ? null : characters / tokenCount,
  };
}
