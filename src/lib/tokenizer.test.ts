import { describe, expect, it } from "vitest";
import { MODEL_PRESETS, loadTokenizer } from "./tokenizer";
import { displayBytes, promptMetrics, shapeTokenResult, tokenColorIndex } from "./view-data";

describe("model presets", () => {
  it("maps each model generation to its exact encoding", () => {
    expect(MODEL_PRESETS.map(({ encoding }) => encoding)).toEqual([
      "o200k_base",
      "cl100k_base",
      "r50k_base",
    ]);
  });

  it("describes which models use each encoding", () => {
    for (const preset of MODEL_PRESETS) {
      expect(preset.note.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("exact local encoding", () => {
  it.each([
    ["o200k", "hello", [24912]],
    ["cl100k", "hello", [15339]],
    ["r50k", "hello", [31373]],
  ] as const)("encodes a stable %s fixture", async (preset, text, expected) => {
    const tokenizer = await loadTokenizer(preset);
    expect(tokenizer.encode(text).map(({ id }) => id)).toEqual(expected);
    tokenizer.free();
  });

  it("keeps empty and whitespace prompts distinct", async () => {
    const tokenizer = await loadTokenizer("o200k");
    expect(tokenizer.encode("")).toEqual([]);
    expect(tokenizer.encode("   ").length).toBeGreaterThan(0);
    expect(tokenizer.encode("hello")[0].bytes).toEqual(new TextEncoder().encode("hello"));
    tokenizer.free();
  });

  it("switches segmentation across presets", async () => {
    const modern = await loadTokenizer("o200k");
    const legacy = await loadTokenizer("r50k");
    const text = "こんにちは 👋";
    expect(modern.encode(text).map(t => t.id)).not.toEqual(legacy.encode(text).map(t => t.id));
    modern.free();
    legacy.free();
  });
});

describe("view shaping", () => {
  it("escapes byte fragments that are not standalone UTF-8", () => {
    expect(displayBytes(Uint8Array.from([0xf0, 0x9f]))).toBe("\\xf0\\x9f");
  });

  it("labels whitespace without relying on color", () => {
    expect(displayBytes(new TextEncoder().encode(" \n\t"))).toBe("·↵⇥");
  });

  it("bounds the initial window while preserving the exact total", () => {
    const tokens = Array.from({ length: 205 }, (_, id) => ({
      id,
      bytes: Uint8Array.of(id % 255),
    }));
    const result = shapeTokenResult(tokens, 200);
    expect(result.visible).toHaveLength(200);
    expect(result.total).toBe(205);
    expect(result.remaining).toBe(5);
  });

  it("assigns stable adjacent color bands", () => {
    expect(tokenColorIndex(8)).toBe(tokenColorIndex(8));
    expect(tokenColorIndex(8)).not.toBe(tokenColorIndex(9));
  });

  it("reports zero-token and Unicode metrics without conflating characters and bytes", () => {
    expect(promptMetrics("", 0)).toEqual({
      characters: 0,
      bytes: 0,
      tokens: 0,
      charactersPerToken: null,
    });
    expect(promptMetrics("👋", 1)).toEqual({
      characters: 1,
      bytes: 4,
      tokens: 1,
      charactersPerToken: 1,
    });
  });
});
