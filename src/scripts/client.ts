import { createThemeController, type ThemeMode } from "@orc-tools/orc-design-system/controller";
import { MODEL_PRESETS, loadTokenizer } from "../lib/tokenizer";
import { byteHex, displayToken, promptMetrics, type RawToken } from "../lib/view-data";
import { tokenPage, tokenAtCaret } from "../lib/islands";
import { byId as $ } from "./dom";
import type { mountTown } from "./town";

const prompt = $<HTMLTextAreaElement>("prompt");
const sample = prompt.defaultValue;
const model = $<HTMLSelectElement>("model");
const scene = document.querySelector<HTMLElement>(".scene")!;
const list = $("token-list");
const tokenPages = document.querySelector<HTMLElement>(".token-pages")!;
const status = $("status");
const formatter = new Intl.NumberFormat(navigator.languages);
const compact = matchMedia("(max-width: 1000px), (max-height: 490px)");
const batch = 192;
let tokenizer: Awaited<ReturnType<typeof loadTokenizer>> | undefined;
let town: ReturnType<typeof mountTown> | undefined;
let tokens: RawToken[] = [];
let selected: number | null = null;
let showIds = false;
let start = 0;
let listStart = 0;

const theme = createThemeController({ document, themeColor: { light: "#ffffff", dark: "#152129" } });
const themePicker = $<HTMLSelectElement>("theme");
theme.subscribe((mode, resolved) => {
  themePicker.value = mode;
  town?.setTheme(resolved === "dark");
});
themePicker.onchange = () => theme.setMode(themePicker.value as ThemeMode);

const guide = $<HTMLDialogElement>("guide");
$("help").onclick = () => guide.showModal();
guide.onclick = event => {
  const bounds = guide.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) guide.close();
};

function pageRange(first: number, count: number) {
  return `${formatter.format(first + 1)}–${formatter.format(first + count)} of ${formatter.format(tokens.length)}`;
}

function renderList(index: number) {
  const { visible, remaining, start: first } = tokenPage(tokens, index, batch);
  listStart = first;
  list.replaceChildren();
  list.parentElement!.scrollTop = 0;
  for (const token of visible) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.className = "token swatch color-" + token.color;
    button.dataset.index = String(token.index);
    button.ariaPressed = String(selected === token.index);
    button.ariaLabel = `Token ${token.index + 1}: ${token.display}, ID ${token.id}, ${token.bytes.length} ${token.bytes.length === 1 ? "byte" : "bytes"}`;
    const value = document.createElement("bdi");
    value.textContent = showIds ? String(token.id) : token.display;
    const bytes = document.createElement("span");
    bytes.textContent = token.bytes.length + "B";
    button.append(value, bytes);
    item.append(button);
    list.append(item);
  }
  tokenPages.hidden = tokens.length <= batch;
  $("token-range").textContent = pageRange(first, visible.length);
  $<HTMLButtonElement>("earlier").disabled = !first;
  $<HTMLButtonElement>("later").disabled = !remaining;
}

for (const format of ["text", "ids"]) {
  $("as-" + format).onclick = () => {
    showIds = format === "ids";
    $("as-text").ariaPressed = String(!showIds);
    $("as-ids").ariaPressed = String(showIds);
    list.querySelectorAll("bdi").forEach((el, i) => {
      const index = listStart + i;
      el.textContent = showIds ? String(tokens[index].id) : displayToken(tokens[index], index).display;
    });
  };
}

function pageSize() {
  return compact.matches ? 6 : 12;
}

function markSelection() {
  document.querySelectorAll<HTMLElement>(".swatch[data-index]").forEach((el) => {
    el.ariaPressed = String(selected === Number(el.dataset.index));
  });
}

function renderTown(index: number) {
  const { start: first, visible, remaining } = tokenPage(tokens, index, pageSize());
  start = first;
  if (!town) return;
  town.render(visible);
  $("pages").hidden = tokens.length <= pageSize();
  $<HTMLButtonElement>("previous").disabled = !first;
  $<HTMLButtonElement>("next").disabled = !remaining;
  $("range").textContent = pageRange(first, visible.length);
  markSelection();
}

function select(index: number | null) {
  selected = index === selected ? null : index;
  $("detail").hidden = selected === null;
  document.querySelector<HTMLElement>(".hint")!.hidden = selected !== null;
  if (selected !== null) {
    const token = displayToken(tokens[selected], selected);
    if (selected < start || selected >= start + pageSize()) renderTown(selected);
    const item = list.children[selected - listStart];
    const container = list.parentElement!;
    const bounds = item.getBoundingClientRect();
    const scroller = container.getBoundingClientRect();
    if (bounds.bottom > scroller.bottom || bounds.top < scroller.top) {
      container.scrollTop += bounds.top - scroller.top - 5;
    }
    $("detail-text").textContent = token.display;
    $("detail-text").className = "swatch color-" + token.color;
    $("detail-index").textContent = "#" + (selected + 1);
    $("detail-id").textContent = String(token.id);
    $("detail-bytes-label").textContent = `Hex bytes (${token.bytes.length})`;
    $("detail-bytes").textContent = byteHex(token.bytes);
    status.textContent = `Token ${selected + 1}, ID ${token.id}, bytes ${byteHex(token.bytes)}`;
  }
  markSelection();
}

$("dismiss").onclick = () => select(null);
list.onclick = event => {
  const button = (event.target as Element).closest("button");
  if (button) select(Number(button.dataset.index));
};
function goTo(index: number) {
  select(null);
  if (index < listStart || index >= listStart + batch) renderList(index);
  renderTown(index);
  status.textContent = "Showing tokens " + pageRange(start, Math.min(pageSize(), tokens.length - start));
}
$("previous").onclick = () => goTo(start - pageSize());
$("next").onclick = () => goTo(start + pageSize());
$("earlier").onclick = () => goTo(listStart - batch);
$("later").onclick = () => goTo(listStart + batch);
compact.onchange = () => renderTown(selected ?? start);

for (const eventName of ["pointerover", "pointerout", "focusin", "focusout"]) {
  document.addEventListener(eventName, event => {
    const button = (event.target as Element).closest<HTMLElement>("[data-index]");
    if (!button) return;
    const active = eventName === "pointerover" || eventName === "focusin";
    document.querySelectorAll(`[data-index="${button.dataset.index}"]`).forEach(node => node.classList.toggle("over", active));
  });
}

let copyReset = 0;
const copy = $("copy");
function copyStatus(label: string) {
  copy.querySelector("span")!.textContent = label;
  copy.classList.toggle("copied", label === "Copied");
}
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(JSON.stringify(tokens.map(token => token.id)));
    copyStatus("Copied");
    status.textContent = "Copied all token IDs";
  } catch {
    copyStatus("Copy failed");
    status.textContent = "Clipboard access unavailable";
  }
  window.clearTimeout(copyReset);
  copyReset = window.setTimeout(() => copyStatus("Copy IDs"), 1800);
};

function update(followCaret = false) {
  $("clear").hidden = !prompt.value;
  tokens = tokenizer?.encode(prompt.value) ?? [];
  const metrics = promptMetrics(prompt.value, tokens.length);
  document.querySelector(".metrics")!.toggleAttribute("data-long", metrics.bytes >= 10000);
  $("metric-tokens").textContent = tokenizer ? formatter.format(metrics.tokens) : "—";
  $("metric-chars").textContent = formatter.format(metrics.characters);
  $("metric-bytes").textContent = formatter.format(metrics.bytes);
  $("metric-ratio").textContent = metrics.charactersPerToken?.toLocaleString(navigator.languages, { maximumFractionDigits: 2 }) ?? "—";
  $("empty").hidden = !tokenizer || !!tokens.length;
  document.querySelector<HTMLElement>(".list-actions")!.hidden = !tokens.length;
  $("inspector").hidden = !tokens.length;
  copyStatus("Copy IDs");
  select(null);
  const index = followCaret ? tokenAtCaret(tokens, prompt.value, prompt.selectionStart) : 0;
  renderList(index);
  renderTown(index);
  if (tokenizer) status.textContent = `${formatter.format(tokens.length)} tokens using ${$("encoding").textContent}`;
}

let request = 0;
async function changeModel() {
  const preset = MODEL_PRESETS[model.selectedIndex];
  const current = ++request;
  $("model-name").textContent = preset.label;
  $("encoding").textContent = preset.encoding;
  $("error").hidden = true;
  $("loading").hidden = false;
  tokenizer?.free();
  tokenizer = undefined;
  update();
  try {
    const loaded = await loadTokenizer(preset.id);
    if (current !== request) return loaded.free();
    tokenizer = loaded;
  } catch {
    if (current === request) $("error").hidden = false;
  }
  if (current === request) {
    $("loading").hidden = true;
    update();
  }
}

let timer = 0;
prompt.oninput = () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => update(true), 100);
};
function replacePrompt(text: string) {
  window.clearTimeout(timer);
  prompt.value = text;
  prompt.focus({ preventScroll: true });
  update();
}

$("sample-btn").onclick = () => replacePrompt(sample);
$("clear").onclick = () => replacePrompt("");
model.onchange = changeModel;
$("retry-btn").onclick = changeModel;
void changeModel();

void import("./town").then(({ mountTown }) => {
  town = mountTown(select);
  renderTown(start);
}).catch(() => {
  town = undefined;
  scene.hidden = true;
  document.querySelector(".hint p")!.textContent = "The 3D map is unavailable. Select a token to inspect its ID and UTF-8 bytes.";
}).finally(() => {
  scene.ariaBusy = "false";
});
