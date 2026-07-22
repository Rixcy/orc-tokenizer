<p align="center">
  <img src="assets/orc-tokenizer-logo.svg" alt="Orc Tokenizer" width="520">
</p>

<p align="center"><b>See exactly how GPT tokenizers split your prompt—without sending it anywhere.</b></p>

Orc Tokenizer is a small, browser-based token inspector. Paste a prompt, choose
a GPT tokenizer family, and inspect the resulting boundaries, token IDs, and
UTF-8 bytes. Encoding happens on your device, so the text you enter never
leaves the browser.

## What it shows

- Exact token boundaries, with spaces, tabs, and line breaks made visible.
- UTF-8 byte counts on every token band, plus token IDs and hexadecimal bytes for
  each selected token.
- Token, character, and UTF-8 byte counts, plus characters per token.
- Side-by-side-friendly presets for modern, previous-generation, and legacy
  GPT tokenizers.
- Incremental rendering for long prompts, without hiding the full token count.
- Light, dark, and system themes with keyboard-accessible controls.

## Supported tokenizer families

| Preset | Encoding | Model families represented |
|---|---|---|
| GPT-5 / 4o | `o200k_base` | GPT-5, GPT-4.1, GPT-4o, and o-series reasoning models |
| GPT-4 / 3.5 | `cl100k_base` | GPT-4, GPT-4 Turbo, GPT-3.5 Turbo, and text-embedding models |
| GPT-2 | `r50k_base` | GPT-2 and original GPT-3 models |

The presets use the encoder data shipped by
[`@dqbd/tiktoken`](https://github.com/dqbd/tiktoken). Different families have
different vocabularies, so the same text can produce different splits and
counts.

### Raw text is not a billable request

Orc Tokenizer encodes only the text in the editor. A provider may add tokens
for message framing, system instructions, tools, images, cached content, or
reasoning. Treat the result as an exact raw-text encoding for the selected
tokenizer—not as a final API usage or price estimate.

### Why Claude and Gemini are not included

Their exact production tokenizers are not available to this app for reliable
local visualization. Approximating them with another tokenizer would produce
plausible-looking but misleading boundaries, so Orc Tokenizer does not present
cross-provider estimates as facts.

## Run locally

[Bun](https://bun.sh/) is the project's package manager and script runner.

```bash
bun install
bun run dev
```

Open the local URL printed by Astro. No API keys or environment variables are
required.

## Scripts

| Command | What it does |
|---|---|
| `bun run dev` | Start the Astro development server |
| `bun run check` | Run Astro and TypeScript checks |
| `bun run test` | Run the Vitest suite once |
| `bun run build` | Check the project and create a production build |

## Privacy

Tokenization runs entirely in the browser with the bundled tokenizer. Prompt
text is not submitted to an API or stored by the application. As with any web
app, the browser still requests the app's static files from whichever host
serves it; run the project locally if you also want to avoid a third-party
host.

## Built with

[Astro](https://astro.build/), [Bun](https://bun.sh/), and
[`@dqbd/tiktoken`](https://github.com/dqbd/tiktoken).
