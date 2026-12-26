import { circuit, cove, createTown, defineWorld, mesa } from "townlet";
import { tokenPlace } from "../lib/islands";
import type { DisplayToken } from "../lib/view-data";

const harbor = defineWorld({
  ...cove,
  id: "harbor",
  shape: "round",
  day: {
    ...cove.day,
    water: "#35bfdb", shallow: "#91efda", deep: "#2485c4", haze: "#b4eaf6",
    ground: "#9bd657", meadow: "#b0e362", sand: "#ffdfa1",
    roof: ["#f45e39", "#4289cf", "#ffaf34", "#a574ce", "#279d8b"],
  },
  look: { clouds: 0.55, haze: 0.58 },
  parts: {
    ...cove.parts,
    ground(kit, info) {
      kit.group({ scale: [0.87, 1, 0.87] }, () => cove.parts.ground(kit, info));
      kit.tile("sand", 0.24, -0.93, { grow: -0.36, round: 0.1 });
    },
    bridge(kit, info) {
      kit.group({ at: [0, 0, -0.7] }, () => cove.parts.bridge(kit, { ...info, length: info.length + 1.4 }));
    },
    hall(kit, info) {
      kit.group({ scale: 1.13 }, () => cove.parts.hall(kit, info));
    },
    landmark(kit, info) {
      kit.group({ scale: 1.35 }, () => cove.parts.landmark(kit, info));
    },
  },
});
const worlds = { cove: harbor, mesa, circuit };
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// Follow Townlet's examples/pins.js. Its projected slots move with the camera
// while our buttons keep the same accessible names and colors as the list.
function pinLayer(host: HTMLElement) {
  const root = host.shadowRoot;
  const labels = root?.querySelector(".labels");
  if (!root?.querySelector("canvas") || !labels) throw new Error("Townlet rendering unavailable");
  labels.removeAttribute("aria-hidden");
  const style = document.createElement("style");
  style.textContent = `
    .labels .label {
      width: 1px; height: 1px; border: 0 !important; padding: 0 !important;
      opacity: 1; pointer-events: none; background: none; transition: none;
    }
    .labels .label > b, .labels .label > p, .labels .title { display: none; }
    .labels .label:has(:focus-within) { z-index: 1; }
  `;
  root.append(style);
  return (pin: HTMLButtonElement, id: string) => {
    const label = labels.querySelector(`[data-id="${id}"]`)!;
    const slot = document.createElement("slot");
    slot.name = pin.slot = id;
    label.append(slot);
    host.append(pin);
  };
}

export function mountTown(onSelect: (index: number) => void) {
  const target = $("town");
  const town = createTown(target, {
    world: harbor, title: "", board: false, fps: 24, instant: true, padding: 59,
    mode: document.documentElement.dataset.theme === "dark" ? "night" : "day",
    rules: { token: { like: "working", shows: ["hall"], crew: "inspect" } },
  });
  let pinToIsland: ReturnType<typeof pinLayer>;
  try {
    pinToIsland = pinLayer(target.querySelector<HTMLElement>(".townlet")!);
  } catch (error) {
    town.destroy();
    throw error;
  }

  const pins: HTMLButtonElement[] = [];
  const scene = target.closest("section")!;
  const motion = $("motion");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let playing = !reduced.matches;
  function setPlayback(on: boolean) {
    playing = on;
    town.setMotion(on ? "full" : "still");
    motion.classList.toggle("stopped", !on);
    motion.ariaLabel = motion.title = on ? "Pause animation" : "Play animation";
  }
  setPlayback(playing);
  reduced.addEventListener("change", () => setPlayback(!reduced.matches));
  motion.onclick = () => setPlayback(!playing);

  const world = $<HTMLSelectElement>("world");
  world.onchange = () => {
    town.setWorld(worlds[world.value as keyof typeof worlds]);
    $("world-name").textContent = world.selectedOptions[0].textContent;
  };
  for (const view of ["3d", "2d"] as const) {
    $("view-" + view).onclick = () => {
      town.setView(view);
      $("view-3d").ariaPressed = String(view === "3d");
      $("view-2d").ariaPressed = String(view === "2d");
    };
  }
  const expand = $("expand");
  function toggleExpanded() {
    const expanded = scene.classList.toggle("expanded");
    expand.ariaLabel = expand.title = expanded ? "Exit expanded town" : "Expand town";
    const workspace = document.querySelector<HTMLElement>(".workspace")!;
    (expanded ? scene : workspace).append($("inspector"));
    workspace.inert = expanded;
  }
  expand.onclick = toggleExpanded;
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && scene.classList.contains("expanded") && !document.querySelector("dialog[open]")) {
      toggleExpanded();
      expand.focus();
    }
  });
  $("zoom-in").onclick = () => town.zoom(1.25);
  $("zoom-out").onclick = () => town.zoom(0.8);
  $("center").onclick = () => town.zoom();

  let page: DisplayToken[] = [];
  function render(tokens: DisplayToken[]) {
    page = tokens;
    const plots = page.map(tokenPlace);
    town.set(plots);
    town.advance(0);
    while (pins.length > page.length) pins.pop()!.remove();
    page.forEach((token, slot) => {
      if (!pins[slot]) {
        const pin = document.createElement("button");
        pin.onclick = (event) => {
          event.stopPropagation();
          onSelect(page[slot].index);
        };
        pin.append(document.createElement("bdi"));
        pinToIsland(pin, plots[slot].id);
        pins.push(pin);
      }
      const pin = pins[slot];
      pin.className = "pin swatch color-" + token.color;
      pin.dataset.index = String(token.index);
      pin.ariaLabel = `Island ${token.index + 1}: ${token.display}, token ID ${token.id}`;
      pin.title = token.display;
      pin.firstElementChild!.textContent = token.display;
    });
  }

  return { render, setTheme: (dark: boolean) => town.setMode(dark ? "night" : "day") };
}
