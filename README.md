![Orc tokenizer — A town of tokens, with a windmill and colorful houses on islands](.github/banner.png)

**Orc tokenizer** turns your prompt into a [Townlet](https://github.com/Rixcy/townlet) village where you can select a building to inspect the exact token ID and UTF-8 bytes.

![The coastal island and matching token are selected, showing ID 51705 and eight hexadecimal bytes](.github/preview.webp)

## Try it locally

With [Bun](https://bun.sh/) and Node.js 22.12 or later installed, run these commands in the project directory.

```sh
bun install --frozen-lockfile
bun run dev
```

Open the URL Astro prints. Try `hello` with **GPT-5 / 4o** and select its island. You should see ID `24912` and bytes `68 65 6c 6c 6f`. Switch to **GPT-2** and the same bytes have ID `31373`.

## Reading the town

- Each colored piece is one token. A leading `·` marks a space, `↵` a line break and `⇥` a tab. A split character can appear as individual bytes like `\xf0`.
- Buildings grow with byte length up to five levels. The map follows the cursor through longer prompts. The totals and **Copy IDs** cover the whole text.
- Choose Cove, Mesa or Circuit, switch between 3D and overhead views, or pause the animation. The token list also works with a keyboard and without WebGL.

The browser uses [tiktoken](https://github.com/dqbd/tiktoken) for `o200k_base`, `cl100k_base` and `r50k_base`. Prompt text stays on your device. Raw text counts exclude any extra tokens an API may add for messages, tools or reasoning.

## Development

Run `bun run check` for type checks, `bun run test` for tests and `bun run build` for a static build in `dist/`. Bun applies a [small patch](patches/townlet-camera.patch) to the pinned Townlet revision for camera spacing, zoom and immediate updates.
