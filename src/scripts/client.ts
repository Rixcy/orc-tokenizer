import { MODEL_PRESETS, tokenizePrompt, type PresetId } from "../lib/tokenizer";
import { byteHex, promptMetrics, shapeTokenResult, type DisplayToken } from "../lib/view-data";

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const prompt = $("#prompt") as HTMLTextAreaElement;
const loading = $("#loading") as HTMLElement;
const error = $("#error") as HTMLElement;
const empty = $("#empty-state") as HTMLElement;
const results = $("#results") as HTMLElement;
const list = $("#token-list") as HTMLOListElement;
const showMore = $("#show-more") as HTMLButtonElement;
const status = $("#status") as HTMLElement;
const sample = prompt.value;
const formatter = new Intl.NumberFormat(navigator.languages);
let preset: PresetId = "o200k";
let tokenLimit = 200;
let allTokens: Array<{ id: number; bytes: Uint8Array }> = [];
let requestId = 0;
let timer = 0;
let selectedTokenIndex: number | null = null;

function setText(selector: string, value: string) {
  $(selector).textContent = value;
}

function resizePrompt() {
  prompt.style.height = "auto";
  const styles = getComputedStyle(prompt);
  const maxHeight = Number.parseFloat(styles.maxHeight);
  const borderHeight = Number.parseFloat(styles.borderTopWidth) + Number.parseFloat(styles.borderBottomWidth);
  const contentHeight = prompt.scrollHeight + borderHeight;
  prompt.style.height = `${Math.min(contentHeight, maxHeight)}px`;
  prompt.style.overflowY = contentHeight > maxHeight ? "auto" : "hidden";
}

function renderDetail(token?: DisplayToken) {
  const placeholder = $(".detail-placeholder") as HTMLElement;
  const content = $(".detail-content") as HTMLElement;
  placeholder.hidden = Boolean(token);
  content.hidden = !token;
  if (!token) return;
  setText("#detail-text", token.display);
  setText("#detail-index", formatter.format(token.index + 1));
  setText("#detail-id", formatter.format(token.id));
  const byteCount = token.bytes.length;
  setText("#detail-byte-count", `${formatter.format(byteCount)} ${byteCount === 1 ? "byte" : "bytes"}`);
  setText("#detail-bytes", byteHex(token.bytes) || "empty");
}

function renderTokens() {
  const result = shapeTokenResult(allTokens, tokenLimit);
  list.replaceChildren(...result.visible.map((token) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = `token token-${token.color}`;
    button.setAttribute("aria-pressed", String(token.index === selectedTokenIndex));
    const byteCount = token.bytes.length;
    button.setAttribute("aria-label", `Token ${token.index + 1}: ${token.display}, ${formatter.format(byteCount)} ${byteCount === 1 ? "byte" : "bytes"}`);
    const value = document.createElement("span");
    value.className = "token-value";
    value.textContent = token.display;
    const bytes = document.createElement("span");
    bytes.className = "token-bytes";
    bytes.textContent = `${formatter.format(byteCount)}B`;
    button.append(value, bytes);
    button.addEventListener("click", () => {
      list.querySelectorAll("button[aria-pressed]").forEach((node) => node.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      selectedTokenIndex = token.index;
      renderDetail(token);
    });
    item.append(button);
    return item;
  }));
  showMore.hidden = result.remaining === 0;
  showMore.textContent = result.remaining > 200
    ? "Show 200 More Tokens"
    : `Show ${formatter.format(result.remaining)} More ${result.remaining === 1 ? "Token" : "Tokens"}`;
}

async function update(announce = false) {
  const thisRequest = ++requestId;
  loading.hidden = false;
  error.hidden = true;
  results.hidden = true;
  results.setAttribute("aria-busy", "true");
  const currentPrompt = prompt.value;
  try {
    const encoded = await tokenizePrompt(preset, currentPrompt);
    if (thisRequest !== requestId) {
      encoded.free();
      return;
    }
    allTokens = encoded.ids.map((id, index) => ({ id, bytes: encoded.bytes[index] }));
    encoded.free();
    const metrics = promptMetrics(currentPrompt, allTokens.length);
    setText("#metric-tokens", formatter.format(metrics.tokens));
    setText("#metric-chars", formatter.format(metrics.characters));
    setText("#metric-bytes", formatter.format(metrics.bytes));
    setText("#metric-ratio", metrics.charactersPerToken === null ? "—" : metrics.charactersPerToken.toLocaleString(navigator.languages, { maximumFractionDigits: 2 }));
    empty.hidden = currentPrompt.length !== 0;
    list.hidden = currentPrompt.length === 0;
    tokenLimit = 200;
    selectedTokenIndex = null;
    renderDetail();
    renderTokens();
    setText("#encoding-badge", MODEL_PRESETS.find((item) => item.id === preset)!.encoding);
    results.hidden = false;
    if (announce) status.textContent = `${formatter.format(allTokens.length)} tokens using ${MODEL_PRESETS.find((item) => item.id === preset)!.encoding}`;
  } catch (cause) {
    console.error(cause);
    if (thisRequest === requestId) {
      error.hidden = false;
    }
  } finally {
    if (thisRequest === requestId) {
      loading.hidden = true;
      results.removeAttribute("aria-busy");
    }
  }
}

prompt.addEventListener("input", () => {
  resizePrompt();
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void update(false), 160);
});
window.addEventListener("resize", resizePrompt);

document.querySelectorAll<HTMLInputElement>('input[name="model"]').forEach((input) => {
  input.addEventListener("change", () => {
    preset = input.value as PresetId;
    void update(true);
  });
});

$("#sample-btn").addEventListener("click", () => {
  prompt.value = sample;
  resizePrompt();
  prompt.focus();
  void update(true);
});
$("#retry-btn").addEventListener("click", () => void update(true));
showMore.addEventListener("click", () => {
  tokenLimit += 200;
  renderTokens();
  status.textContent = `Showing ${formatter.format(Math.min(tokenLimit, allTokens.length))} of ${formatter.format(allTokens.length)} tokens`;
});

{
  const modes = ["system", "light", "dark"] as const;
  const root = document.documentElement;
  const button = $("#theme-btn") as HTMLButtonElement;
  const themeMeta = $('meta[name="theme-color"]') as HTMLMetaElement;
  let mode = (root.dataset.theme || "system") as (typeof modes)[number];
  const nextMode = () => modes[(modes.indexOf(mode) + 1) % modes.length];
  const effectiveDark = () => mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const render = () => {
    $("#theme-monitor").removeAttribute("data-hidden");
    $("#theme-sun").removeAttribute("data-hidden");
    $("#theme-moon").removeAttribute("data-hidden");
    $("#theme-monitor").toggleAttribute("hidden", mode !== "system");
    $("#theme-sun").toggleAttribute("hidden", mode !== "light");
    $("#theme-moon").toggleAttribute("hidden", mode !== "dark");
    const label = `Theme: ${mode} — switch to ${nextMode()}`;
    button.setAttribute("aria-label", label);
    button.title = label;
    themeMeta.content = effectiveDark() ? "#1a1b26" : "#e1e2e7";
  };
  button.addEventListener("click", () => {
    mode = nextMode();
    if (mode === "system") delete root.dataset.theme;
    else root.dataset.theme = mode;
    try { localStorage.setItem("orcTheme", mode); } catch {}
    render();
    status.textContent = `Theme: ${mode}`;
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", render);
  render();
}

resizePrompt();
void update(false);
