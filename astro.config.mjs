import { defineConfig } from "astro/config";
import topLevelAwait from "vite-plugin-top-level-await";
import wasm from "vite-plugin-wasm";

export default defineConfig({
  output: "static",
  vite: {
    plugins: [wasm(), topLevelAwait()],
  },
});
