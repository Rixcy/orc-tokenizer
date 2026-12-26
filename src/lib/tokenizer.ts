import type { RawToken } from "./view-data";

export type PresetId = "o200k" | "cl100k" | "r50k";
export type EncodingName = "o200k_base" | "cl100k_base" | "r50k_base";

export const MODEL_PRESETS: ReadonlyArray<{
  id: PresetId;
  label: string;
  encoding: EncodingName;
  note: string;
}> = [
  {
    id: "o200k",
    label: "GPT-5 / 4o",
    encoding: "o200k_base",
    note: "GPT-5, GPT-4.1, GPT-4o and o-series reasoning models use o200k_base.",
  },
  {
    id: "cl100k",
    label: "GPT-4 / 3.5",
    encoding: "cl100k_base",
    note: "GPT-4, GPT-4 Turbo and GPT-3.5 Turbo use cl100k_base.",
  },
  {
    id: "r50k",
    label: "GPT-2",
    encoding: "r50k_base",
    note: "GPT-2 and the original GPT-3 models use r50k_base.",
  },
];

interface EncoderData {
  pat_str: string;
  special_tokens: Record<string, number>;
  bpe_ranks: string;
}

const encoderLoaders: Record<PresetId, () => Promise<{ default: EncoderData }>> = {
  o200k: () => import("@dqbd/tiktoken/encoders/o200k_base"),
  cl100k: () => import("@dqbd/tiktoken/encoders/cl100k_base"),
  r50k: () => import("@dqbd/tiktoken/encoders/r50k_base"),
};

export async function loadTokenizer(preset: PresetId) {
  const [{ Tiktoken }, encoderModule] = await Promise.all([
    import("@dqbd/tiktoken/lite"),
    encoderLoaders[preset](),
  ]);
  const data = encoderModule.default;
  const encoder = new Tiktoken(data.bpe_ranks, data.special_tokens, data.pat_str);

  return {
    encode(prompt: string): RawToken[] {
      return Array.from(encoder.encode_ordinary(prompt), (id) => ({
        id,
        bytes: encoder.decode_single_token_bytes(id),
      }));
    },
    free: () => encoder.free(),
  };
}
