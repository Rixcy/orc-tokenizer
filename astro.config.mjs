import { defineConfig } from "astro/config";
import topLevelAwait from "vite-plugin-top-level-await";
import wasm from "vite-plugin-wasm";

export default defineConfig({
  output: "static",
  vite: {
    plugins: [wasm(), topLevelAwait()],
    // Discover the lazy imports before the first edit so Vite never has to
    // reload a newly entered prompt while optimizing its dependencies.
    optimizeDeps: {
      include: [
        "@orc-tools/orc-design-system/controller",
        "@dqbd/tiktoken/lite",
        "@dqbd/tiktoken/encoders/o200k_base",
        "@dqbd/tiktoken/encoders/cl100k_base",
        "@dqbd/tiktoken/encoders/r50k_base",
        "townlet",
      ],
    },
  },
});
