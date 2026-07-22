import { describe, expect, it } from "vitest";
import { MODEL_PRESETS, tokenizePrompt } from "./tokenizer";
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
    const result = await tokenizePrompt(preset, text);
    expect(result.ids).toEqual(expected);
    result.free();
  });

  it("keeps empty and whitespace prompts distinct", async () => {
    const empty = await tokenizePrompt("o200k", "");
    const spaces = await tokenizePrompt("o200k", "   ");
    expect(empty.ids).toEqual([]);
    expect(spaces.ids.length).toBeGreaterThan(0);
    empty.free();
    spaces.free();
  });

  it("switches segmentation across presets", async () => {
    const modern = await tokenizePrompt("o200k", "こんにちは 👋");
    const legacy = await tokenizePrompt("r50k", "こんにちは 👋");
    expect(modern.ids).not.toEqual(legacy.ids);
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
