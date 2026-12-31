(() => {
  "use strict";

  const FREE = "free";
  const ORIGIN = ["pipe-origin", "fitting-origin"];
  const FITTING_PLACEMENT = ["fitting-origin", "fitting-connected"];
  const ROLL = [...FITTING_PLACEMENT, "fitting-selected"];
  const PLACING = [FREE, ...ORIGIN, "pipe-connected", "fitting-connected", "attachment-connected"];
  const WORKSPACE = [...PLACING, "fitting-selected", "workspace"];
  const triggers = (entries, command) => entries.map(([id, label, defaultKey, value]) => ({ id, label, defaultKey, command, value }));
  const groups = [
    {
      id: "free", label: "Free placement", modes: [FREE],
      entries: [
        ...[["X", "a", "d"], ["Y", "q", "e"], ["Z", "w", "s"]].flatMap(([axis, increase, decrease], i) => [
          { id: "increase-" + axis.toLowerCase(), label: "Increase " + axis, defaultKey: increase, command: "move", axis: i, delta: 1 },
          { id: "decrease-" + axis.toLowerCase(), label: "Decrease " + axis, defaultKey: decrease, command: "move", axis: i, delta: -1 },
        ]),
        { id: "toggle-step", label: "Toggle fine or coarse movement", defaultKey: "Shift" },
      ],
    },
    {
      id: "direction", label: "Direction at the origin", modes: ORIGIN,
      entries: triggers([
        ["direction-x-positive", "Point along +X", "ArrowRight", "1,0,0"],
        ["direction-x-negative", "Point along −X", "ArrowLeft", "-1,0,0"],
        ["direction-y-positive", "Point along +Y", "ArrowUp", "0,1,0"],
        ["direction-y-negative", "Point along −Y", "ArrowDown", "0,-1,0"],
        ["direction-z-positive", "Point along +Z", "PageUp", "0,0,1"],
        ["direction-z-negative", "Point along −Z", "PageDown", "0,0,-1"],
      ], "direction"),
    },
    {
      id: "roll", label: "Fitting roll", modes: ROLL,
      entries: triggers([["roll-negative", "Previous fitting orientation", "q", -1], ["roll-positive", "Next fitting orientation", "e", 1]], "roll"),
    },
    {
      id: "placement-roll", label: "Fitting roll while placing", modes: FITTING_PLACEMENT,
      entries: triggers([
        ["placement-roll-negative", "Previous orientation while placing", "Shift+r", -1],
        ["placement-roll-positive", "Next orientation while placing", "r", 1],
      ], "roll"),
    },
    {
      id: "placement", label: "Placement", modes: PLACING,
      entries: [
        { id: "place", label: "Confirm placement", defaultKey: "Enter" },
        { id: "cancel", label: "Cancel placement", defaultKey: "Escape" },
      ],
    },
    {
      id: "workspace", label: "Workspace", modes: WORKSPACE,
      entries: [
        { id: "fit", label: "Fit layout", defaultKey: "f" },
        { id: "undo", label: "Undo", defaultKey: "Mod+z" },
        { id: "redo", label: "Redo", defaultKey: "Mod+Shift+z" },
        { id: "redo-alt", label: "Redo (alternate)", defaultKey: "Mod+y", command: "redo" },
        { id: "remove", label: "Remove selected part", defaultKey: "Delete", modes: ["workspace", "fitting-selected"] },
        { id: "shortcuts", label: "Open keyboard shortcuts", defaultKey: "?" },
      ],
    },
  ];

  const actions = groups.flatMap(group => group.entries.map(entry => ({
    ...entry, group: group.label, command: entry.command || entry.id, modes: entry.modes || group.modes,
  })));
  const byId = new Map(actions.map(entry => [entry.id, entry]));
  const modifiers = ["Mod", "Alt", "Shift"];
  const named = new Set([
    "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Backspace", "Delete", "End", "Enter", "Escape",
    "Home", "Insert", "PageUp", "PageDown", "Plus", "Shift", "Space",
  ]);
  const display = {
    Mod: "Ctrl/Cmd", ArrowRight: "→", ArrowLeft: "←", ArrowUp: "↑", ArrowDown: "↓", Escape: "Esc",
    PageUp: "Page Up", PageDown: "Page Down", Plus: "+",
  };

  function supportedKey(key) {
    return named.has(key) || /^[a-z0-9`~!@#$%^&*()_=\-\[\]{}\\|;:'",.<>/?]$/.test(key);
  }

  function fromEvent(event) {
    if (event.isComposing || typeof event.key !== "string" || event.getModifierState?.("AltGraph")) return null;
    const raw = event.key;
    const mod = event.ctrlKey || event.metaKey;
    if (raw === "Shift") return mod || event.altKey ? null : "Shift";
    const base = raw === " " ? "Space" : raw === "+" ? "Plus" : raw.length === 1 ? raw.toLowerCase() : raw;
    if (!supportedKey(base)) return null;
    const shift = event.shiftKey && (raw.length > 1 || /^[a-z]$/i.test(raw) || mod || event.altKey);
    return [mod && "Mod", event.altKey && "Alt", shift && "Shift", base].filter(Boolean).join("+");
  }

  function format(binding) {
    return binding ? binding.split("+").map(token => display[token] || (token.length === 1 ? token.toUpperCase() : token)).join("+") : "Unassigned";
  }

  function isBinding(value) {
    if (typeof value !== "string") return false;
    const tokens = value.split("+");
    const base = tokens.pop();
    if (base === "Shift") return tokens.length === 0;
    return supportedKey(base) && tokens.join("+") === modifiers.filter(modifier => tokens.includes(modifier)).join("+");
  }

  function conflict(bindings, id, binding) {
    if (!binding) return null;
    const entry = byId.get(id);
    return actions.find(other => other.id !== id && bindings[other.id] === binding &&
      other.modes.some(mode => entry.modes.includes(mode))) || null;
  }

  function settings(saved) {
    const result = {};
    if (saved && typeof saved === "object") {
      for (const { id } of actions) {
        const value = saved[id];
        if ((value === null || isBinding(value)) && !conflict(result, id, value)) result[id] = value;
      }
    }
    for (const { id, defaultKey } of actions) {
      if (!Object.hasOwn(result, id)) result[id] = conflict(result, id, defaultKey) ? null : defaultKey;
    }
    return result;
  }

  function match(bindings, mode, event) {
    const binding = fromEvent(event);
    return binding && actions.find(entry => entry.modes.includes(mode) && bindings[entry.id] === binding);
  }

  Pipework.shortcuts = { groups, byId, fromEvent, format, conflict, settings, match };
})();
