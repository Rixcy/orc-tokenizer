import { shapeTokenResult, type RawToken } from "./view-data";

export function islandPage(tokens: RawToken[], index: number, size: number) {
  const start = Math.floor(index / size) * size;
  const { visible, remaining } = shapeTokenResult(tokens, size, start);
  return { start, visible, remaining };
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
