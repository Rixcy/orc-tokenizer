import { describe, expect, it } from "vitest";
import { islandPage, tokenPlace } from "./islands";
import { byteHex } from "./view-data";

const tokens = Array.from({ length: 205 }, () => ({ id: 24912, bytes: new TextEncoder().encode("hello") }));

describe("prompt islands", () => {
  it("gives repeated tokens distinct positions", () => {
    const { visible } = islandPage(tokens, 3, 12);
    const places = visible.map(tokenPlace);
    expect(new Set(places.map(place => place.id)).size).toBe(12);
  });

  it("keeps indices and colors aligned across pages and phone sizes", () => {
    const desktop = islandPage(tokens, 202, 12);
    const phone = islandPage(tokens, 202, 6);
    expect(desktop.start).toBe(192);
    expect(phone.start).toBe(198);
    expect(desktop.visible[10]).toEqual(phone.visible[4]);
    expect(phone.visible[4]).toMatchObject({ index: 202, color: 4, display: "hello" });
    expect(phone.remaining).toBe(1);
    expect(islandPage(tokens, 204, 6)).toMatchObject({ start: 204, remaining: 0, visible: [{ index: 204 }] });
    expect(islandPage([], 0, 6).visible).toEqual([]);
  });

  it("sizes buildings by actual bytes even when a character spans tokens", () => {
    const fragment = { id: 1, bytes: Uint8Array.of(0xf0, 0x9f) };
    const { visible } = islandPage([fragment], 0, 6);
    expect(byteHex(visible[0].bytes)).toBe("f0 9f");
    expect(tokenPlace(visible[0], 0).progress).toBe(0.25);
    expect(tokenPlace({ ...fragment, bytes: new Uint8Array(90) }, 0).progress).toBe(1);
  });
});
