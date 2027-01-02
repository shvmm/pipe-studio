(() => {
  "use strict";

  const M = Pipework;
  const Keys = M.shortcuts;
  const Files = M.projectFiles;
  const $ = selector => document.querySelector(selector);
  const STORAGE = "pipework-studio-project-v1";
  const THEME_STORAGE = "pipework-studio-theme";
  const KEY_STORAGE = "pipework-studio-shortcuts-v1";
  const FILE_MODE_STORAGE = "pipework-studio-project-file-mode";
  const FILE_RECOVERY_STORAGE = "pipework-studio-project-file-recovery-v1";
  const FINE_STEP_MM = 1;
  const COARSE_STEP_MM = 10;
  const SOURCE_HOLD_MS = 400;
  const VIEW_LABELS = { iso: "Isometric", top: "Top view", front: "Front view", side: "Side view", orbit: "Orbit view" };
  const ENTITY_LABELS = { pipes: "pipe", fittings: "fitting", attachments: "attachment" };
  const ICONS = {
    brand: '<path d="M3 17h9v-9h8M5 14v6m13-15v6" stroke-width="2.6"/><path d="M12 12h4" stroke-width="1.6"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 13h6m-6 4h6"/>',
    chevron: '<path d="m6 10 6 5 6-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
    moon: '<path d="M20.8 15A8.8 8.8 0 0 1 9 3.2 9 9 0 1 0 20.8 15Z"/>',
    warning: '<path d="M10.4 4.6a1.8 1.8 0 0 1 3.2 0l7.1 12.3a1.8 1.8 0 0 1-1.6 2.7H4.9a1.8 1.8 0 0 1-1.6-2.7zM12 9v4m0 3h.01"/>',
    anchor: '<path d="m12 6 6 6-6 6-6-6zM12 2v4m0 12v4M2 12h4m12 0h4"/>',
    undo: '<path d="m8 5-5 5 5 5M3 10h11a5 5 0 0 1 0 10"/>',
    redo: '<path d="m16 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10"/>',
    library: '<path d="M4 4h4v16H4zm7 0h4v16h-4zm6 1 3-1 3 15-3 1z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="var(--panel)"/><circle cx="15" cy="12" r="2" fill="var(--panel)"/><circle cx="10" cy="18" r="2" fill="var(--panel)"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.7"/><path d="m15 15 5 5"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h1m3 0h1m3 0h1m3 0h1M6 14h1m3 0h5m3 0h1"/>',
    grid: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M9.3 4v16m5.4-16v16M4 9.3h16M4 14.7h16"/>',
    port: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2"/>',
    cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
    orbit: '<circle cx="12" cy="12" r="2.3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-32 12 12)"/>',
    fit: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
    hand: '<path d="M7 12V6a1.5 1.5 0 1 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6a6.7 6.7 0 0 1-12 4l-3-4a1.6 1.6 0 0 1 2.4-2.1L8 14"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/>',
    ruler: '<path d="M2 14 14 2l8 8-12 12zM7 10l2 2m2-6 2 2m2-6 2 2"/>',
    upload: '<path d="M12 15V4m-4 4 4-4 4 4M4 15v5h16v-5"/>',
    download: '<path d="M12 4v11m-4-4 4 4 4-4M4 16v4h16v-4"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16zM14 6l4 4"/>',
    duplicate: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 4H4v12"/>',
    trash: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
    rotate: '<path d="M5 10a7 7 0 1 1 2 7m-2-2 2 2-2 2M5 10l-2-2m2 2 2-2"/>',
    transform: '<path d="M12 4v16M4 12h16m-16 0 3-3m-3 3 3 3m13-3-3-3m3 3-3 3M12 4 9 7m3-3 3 3m-3 13-3-3m3 3 3-3"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    pipe: '<path d="M5 8h14m-14 8h14M5 8c-2.2 0-2.2 8 0 8s2.2-8 0-8m14 0c2.2 0 2.2 8 0 8"/>',
    coupler: '<path d="M3 10h4V7h10v3h4v4h-4v3H7v-3H3zM9 7v10m6-10v10"/>',
    elbow45: '<path d="M3 17h8l7-7-4-4-5 5H3zM6 11v6m7-9 4 4"/>',
    elbow90: '<path d="M4 19h12V4h-6v9H4zM7 13v6m3-12h6"/>',
    tee: '<path d="M3 10h6V4h6v6h6v6H3zM6 10v6m12-6v6M9 7h6"/>',
    cross: '<path d="M3 9h6V3h6v6h6v6h-6v6H9v-6H3zM6 9v6m12-6v6M9 6h6m-6 12h6"/>',
    reducer: '<path d="M3 7h6l6 3h6v4h-6l-6 3H3zM6 7v10m12-7v4"/>',
    bend: '<path d="M4 19h3A12 12 0 0 0 19 7V4h-6v3a6 6 0 0 1-6 6H4zM7 13v6m6-12h6"/>',
    crossover: '<path d="M2 17h5c2 0 3-5 5-5s3 5 5 5h5M2 12h4c2 0 3-5 6-5s4 5 6 5h4M5 12v5m14-5v5"/>',
    cap: '<path d="M5 8h4V6h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H9v-2H5zM9 8v8"/>',
    threaded: '<path d="M4 19h12V4h-6v9H4zM7 13v6m3-12h6m-6 3h6"/>',
    mixer: '<path d="M3 12v7m18-7v7M3 15h18M12 15V5m-3 0h6m-8 10v4h3m2-4h4v3"/>',
    diverter: '<path d="M3 10v6m18-6v6M3 13h18M12 13v8m-3 0h6M12 13V8h4V3m-3 0h6"/><circle cx="12" cy="13" r="2" fill="var(--part-fill)"/>',
    custom: '<path d="M6 4v6h6v10m0-10 6-6m-6 6h8"/>',
    tap: '<path d="M5 11h8a5 5 0 0 1 5 5v2h-4v-2a1 1 0 0 0-1-1H5zm6 0V6M8 6h6M4 10v6"/>',
    shower: '<path d="M3 6h6a4 4 0 0 1 4 4m-5 4h10l-2-4h-6zm1 3v1m4-1v3m4-3v1"/>',
    fixture: '<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M12 3v4m0 10v4"/>',
  };
  const svg = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    (ICONS[name] || ICONS.custom) + "</svg>";
  const icon = name => '<span data-icon="' + name + '" aria-hidden="true">' + svg(name) + "</span>";
  const html = value => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  const option = (value, label, selected) => '<option value="' + html(value) + '"' + (value === selected ? " selected" : "") + ">" + html(label) + "</option>";
  const options = (entries, selected) => entries.map(([value, label]) => option(value, label, selected)).join("");
  const directionOptions = selected => options(M.DIRECTIONS.map(dir => [dir.key, dir.label]), selected);
  const action = (name, label, glyph = "", modifiers = "", attributes = "") =>
    '<button type="button" class="button ' + modifiers + '" data-action="' + name + '" ' + attributes + '>' + (glyph ? icon(glyph) : "") + html(label) + "</button>";
  const iconBox = (shape, extra = "") => '<span class="part-icon ' + extra + '">' + icon(shape) + "</span>";
  const entityTone = (type, entity) => type === "pipes" ? "pipe-type" : type === "attachments" ? "attachment-type" : entity.category;
  const field = (label, control) => '<label class="field"><span>' + html(label) + "</span>" + control + "</label>";
  const boxNumber = (name, value, suffix = "mm", extra = "") => '<span class="input-unit"><input type="number" name="' +
    name + '" value="' + html(value) + '" step="1" inputmode="numeric" ' + extra + '><span>' + html(suffix) + "</span></span>";
  const textInput = (name, value, limit, extra = "") => '<input name="' + name + '" type="text" maxlength="' + limit + '" value="' + html(value) + '" ' + extra + ">";
  const plural = (count, noun) => count + " " + noun + (count === 1 ? "" : "s");
  const errorText = error => error instanceof Error ? error.message : String(error);

  for (const span of document.querySelectorAll("[data-icon]")) {
    span.innerHTML = svg(span.dataset.icon);
    span.setAttribute("aria-hidden", "true");
  }

  let loadFailed = false;
  let storageWorks = true;
  let restored = false;
  let project;
  try {
    const saved = localStorage.getItem(STORAGE);
    if (saved) {
      project = M.readProject(JSON.parse(saved));
      restored = true;
    }
  } catch {
    loadFailed = true;
    project = null;
  }
  project ||= M.exampleProject();
  let scene = M.resolve(project);
  let selected = restored ? (project.layout.parts[0]?.id || null) : "p3";
  const selectedParts = new Set();
  let activeTarget = null;
  let draft = null;
  let anchorDraft = null;
  let transformDraft = null;
  const anchorAxisOrder = new WeakMap();
  let placementStep = FINE_STEP_MM;
  let anchorExpanded = null;
  let draftResult = null;
  let placementLayerId = M.DEFAULT_LAYER.id;
  let placementPipeColour = "";
  let palette = "fittings";
  let inspector = "selection";
  let toastTimer;
  let smallSubmit;
  let assigningKey = null;
  let savedKeys;
  try { savedKeys = JSON.parse(localStorage.getItem(KEY_STORAGE)); }
  catch { /* Use defaults when saved shortcuts are unavailable. */ }
  let bindings = Keys.settings(savedKeys);
  let linkedFile = null;
  let recentFile = null;
  let recoveredDraft = null;
  const unprotectedEdits = new Map();
  let fileActionPending = false;
  let layoutSession = 0;
  const undoHistory = [];
  const redoHistory = [];
  const catalog = { tab: "pipes", type: "pipes", id: null, fresh: null, edited: null, separateSizes: false, portGroups: null, error: "" };
  const catalogDialog = $("#catalog-dialog");
  const catalogEditor = $("#catalog-editor");
  let catalogSourceHold = null;
  const layersDialog = $("#layers-dialog");
  const shortcutsDialog = $("#shortcuts-dialog");
  const smallDialog = $("#small-dialog");
  const projectFileDialog = $("#project-file-dialog");

  const viewport = new M.Viewport($("#scene"), {
    pick(hit, point, extend) {
      if (transformDraft) return;
      if (extend) {
        if (hit?.kind === "part") selectPart(hit.id, { extend: true });
        return;
      }
      if (positioningAnchor()) setAnchorPosition(hit, point);
      else if (hit?.kind === "port") chooseTarget(hit.key);
      else if (hit?.kind === "anchor" && !draft) selectAnchor(hit.id);
      else if (hit?.kind === "part" && !draft) selectPart(hit.id);
      else if (!hit && !draft) selectPart(null);
    },
    view(view) {
      $("#view-name").textContent = VIEW_LABELS[view];
      for (const button of document.querySelectorAll("[data-view]")) button.setAttribute("aria-pressed", button.dataset.view === view);
    },
    grid(minor, major) {
      $("#grid-readout").textContent = minor === null ? "Grid off" : "Grid " + formatGridSpacing(minor);
      $("#grid-status").title = minor === null ? "Grid off" :
        "Minor lines every " + formatGridSpacing(minor) + ". Major lines every " + formatGridSpacing(major) + ".";
    },
    stats({ fps, drawMs, faces }) {
      const rate = fps === null ? "Idle" : M.number(fps) + " FPS";
      $("#viewport-stats").textContent = rate + " · " + drawMs.toFixed(1) + " ms · " + M.number(faces) + " faces";
    },
  });
  viewport.callbacks.view("iso");

  function formatGridSpacing(millimeters) {
    if (millimeters >= 1e6) return M.number(millimeters / 1e6) + " km";
    if (millimeters >= 1000) return M.number(millimeters / 1000) + " m";
    if (millimeters >= 10) return M.number(millimeters / 10) + " cm";
    return M.mm(millimeters);
  }

  function setTheme(theme, save) {
    const light = theme === "light";
    document.documentElement.dataset.theme = light ? "light" : "dark";
    $('meta[name="theme-color"]').content = light ? "#f8fbfd" : "#121b27";
    const button = $('[data-action="theme"]');
    button.innerHTML = icon(light ? "moon" : "sun");
    button.setAttribute("aria-pressed", String(light));
    button.title = light ? "Switch to dark mode" : "Switch to light mode";
    viewport.setTheme(theme);
    if (save) {
      try { localStorage.setItem(THEME_STORAGE, theme); }
      catch { /* Keep this tab's preference when local storage is unavailable. */ }
    }
  }

  let initialTheme = "dark";
  try { if (localStorage.getItem(THEME_STORAGE) === "light") initialTheme = "light"; }
  catch { /* The theme button remains available without local storage. */ }
  setTheme(initialTheme, false);

  function toast(message, type = "") {
    const item = $("#toast");
    item.className = "toast " + type;
    item.textContent = message;
    item.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { item.hidden = true; }, type === "error" ? 7000 : 3900);
  }

  function persist() {
    if (linkedFile) {
      queueProjectFileSave();
      return;
    }
    try {
      localStorage.setItem(STORAGE, JSON.stringify(project));
      storageWorks = true;
    } catch {
      storageWorks = false;
    }
  }

  function projectFileContents() {
    return JSON.stringify({ ...project, shortcuts: bindings }, null, 2) + "\n";
  }

  async function migrateFileRecovery(reference) {
    try {
      const raw = localStorage.getItem(FILE_RECOVERY_STORAGE);
      const recovery = JSON.parse(raw);
      if (typeof recovery?.token !== "string" || typeof recovery.contents !== "string") return;
      const name = recovery.token === reference?.token ? reference.handle.name : "Earlier project";
      await Files.saveRecovery({ ...recovery, name, updatedAt: Date.now() });
      if (localStorage.getItem(FILE_RECOVERY_STORAGE) === raw) localStorage.removeItem(FILE_RECOVERY_STORAGE);
    } catch {
      // Keep the original copy if migration fails.
    }
  }

  function queueProjectFileSave() {
    const file = linkedFile;
    const draft = { token: file.token, name: file.handle.name, contents: projectFileContents(), updatedAt: Date.now() };
    file.pending = draft;
    unprotectedEdits.set(draft.token, draft);
    draft.saved = Files.saveRecovery({ ...draft }).then(() => true, () => false).then(saved => {
      if (saved && unprotectedEdits.get(draft.token) === draft) unprotectedEdits.delete(draft.token);
      if (file.pending === draft) {
        file.recoveryFailed = !saved;
        if (file === linkedFile) renderSaveStatus();
      }
      return saved;
    });
    if (!file.error) flushProjectFile(file);
  }

  function flushProjectFile(file) {
    if (file.saving) return file.saving;
    file.saving = (async () => {
      while (file.pending) {
        const draft = file.pending;
        const { contents, token } = draft;
        await draft.saved;
        if (file.pending !== draft) continue;
        if (contents !== file.contents) await Files.write(file.handle, contents, file.contents);
        file.contents = contents;
        if (file.pending === draft) {
          file.pending = null;
          file.recoveryFailed = false;
          if (unprotectedEdits.get(token) === draft) unprotectedEdits.delete(token);
          await Files.clearRecovery(token, contents).catch(() => {});
        }
      }
    })().catch(error => {
      file.error = errorText(error);
      if (linkedFile === file) toast("PC save paused. " + file.error, "error");
    }).finally(() => {
      file.saving = null;
      if (linkedFile === file) renderSaveStatus();
    });
    renderSaveStatus();
    return file.saving;
  }

  function renderSaveStatus() {
    const status = $("#save-status");
    const file = linkedFile;
    const recoveryWarning = file?.recoveryFailed ? " Browser recovery is unavailable. Use Save project as or Export project to keep these edits." : "";
    status.classList.toggle("warning", file ? !!file.error || file.recoveryFailed === true : !storageWorks);
    status.title = file ? file.handle.name + (file.error ? " · " + file.error : "") + recoveryWarning : "Browser project storage";
    status.lastElementChild.textContent = file ?
      (file.error ? file.recoveryFailed ? "Edits at risk" : "PC save paused" : file.saving ? "Saving to PC" : "Saved to PC") + " · " + file.handle.name :
      storageWorks ? "Saved in browser" : "Local storage unavailable";
    $('#project-menu [data-action="save-project-as"]').hidden = !file;
  }

  function replace(next, after, nextScene = M.resolve(next), preserveInspector = false) {
    undoHistory.push(project);
    if (undoHistory.length > 50) undoHistory.shift();
    redoHistory.length = 0;
    project = next;
    scene = nextScene;
    after?.();
    reconcile();
    persist();
    render(preserveInspector);
  }

  function mutate(edit, after) {
    const next = M.clone(project);
    edit(next);
    replace(next, after);
  }

  function travel(from, to) {
    if (!from.length) return;
    to.push(project);
    project = from.pop();
    scene = M.resolve(project);
    draft = null;
    anchorDraft = null;
    transformDraft = null;
    activeTarget = null;
    viewport.needsFit = true;
    reconcile();
    persist();
    render();
    if (catalogDialog.open) clearCatalogDraft(catalog.id);
  }

  function reconcile() {
    if (selected && !scene.items.has(selected)) selected = null;
    if (selectedParts.size) {
      for (const id of selectedParts) if (!visiblePart(id)) selectedParts.delete(id);
      if (!selectedParts.has(selected)) selected = [...selectedParts].at(-1) || null;
    }
    placementLayerId = placementLayer();
    if (draft && !scene.layers.has(draft.layerId)) draft.layerId = placementLayerId;
    if (anchorDraft?.layerId && !scene.layers.has(anchorDraft.layerId)) {
      anchorDraft.layerId = scene.anchors.get(anchorDraft.id)?.layerId || placementLayerId;
    }
    if (!selected) transformDraft = null;
    if (!targetPort(activeTarget) && !visiblePort(activeTarget)?.item) activeTarget = null;
    if (!draft) return;
    const entity = scene.maps[draft.kind + "s"].get(draft.entityId);
    if (!entity) draft = null;
    else if (draft.kind === "attachment") {
      const targets = attachmentTargets(entity);
      if (!targets.some(port => port.key === draft.target)) draft.target = targets[0]?.key || "";
    } else if (!targetPort(draft.target)) draft.target = chooseDefaultTarget();
  }

  function visiblePort(portKey) {
    const port = scene.ports.get(portKey);
    return port && scene.layers.get((port.item || port.anchor).layerId).visible ? port : null;
  }

  function targetPort(portKey) {
    if (portKey === M.ORIGIN.key) return scene.originAvailable ? M.ORIGIN : null;
    return scene.links.has(portKey) || scene.assigned.has(portKey) ? null : visiblePort(portKey);
  }

  function portName(port) {
    const parent = port.item || port.anchor;
    return parent ? parent.label + " · " + port.name : M.ORIGIN.name;
  }

  function connectionName(port) {
    return M.connectionLabel(port.connection);
  }

  function attachmentMatches(entity, port) {
    return !!entity && M.compatible(port, { connection: entity.connection, diameter: scene.maps.pipes.get(entity.pipeId).diameter });
  }

  function attachmentTargets(entity, layout = M.visibleScene(scene)) {
    return layout.open.filter(port => attachmentMatches(entity, port));
  }

  function listTargetOptions(target, attachment) {
    const visible = attachment ? attachmentTargets(attachment) : M.visibleScene(scene).targets;
    return visible.length ? visible.map(port =>
      option(port.key, portName(port) + (attachment && port.suggestedAttachmentId === attachment.id ? " (suggested)" : ""), target)).join("") :
      option("", attachment ? "No compatible open ports" : "No visible open ports");
  }

  function chooseDefaultTarget(kind, entity) {
    const visible = M.visibleScene(scene).targets;
    const candidates = visible.filter(port => {
      if (!port.item) return true;
      if (kind === "pipe") return M.compatible(port, { diameter: entity.diameter, connection: "pipe" });
      if (kind === "fitting") return matchingInlet(entity, port);
      return true;
    });
    const compatiblePart = candidates.find(port => port.item?.part.id === selected) || candidates.findLast(port => port.item);
    return (compatiblePart || candidates[0] || visible.at(-1))?.key || "";
  }

  function matchingInlet(entity, port) {
    if (!port?.item) return entity.ports[0];
    return entity.ports.find(inlet =>
      M.compatible(port, { diameter: scene.maps.pipes.get(inlet.pipeId).diameter, connection: inlet.connection }));
  }

  function chooseTarget(portKey) {
    const visible = visiblePort(portKey);
    const port = targetPort(portKey) || (!draft && visible?.item ? visible : null);
    if (!port) return;
    if (draft?.kind === "attachment" && (!port.item || !attachmentMatches(scene.maps.attachments.get(draft.entityId), port))) return;
    activeTarget = portKey;
    inspector = "selection";
    if (draft) {
      draft.target = portKey;
      if (draft.kind === "fitting") {
        const fitting = scene.maps.fittings.get(draft.entityId);
        draft.inlet = (matchingInlet(fitting, port) || fitting.ports[0]).id;
        draft.roll = 0;
      }
    } else {
      if (port.anchor) {
        selectAnchor(port.anchor.definition.id, portKey);
        return;
      }
      anchorDraft = null;
      selectedParts.clear();
      selected = port.item?.part.id || null;
    }
    render();
  }

  function visiblePart(id) {
    const item = scene.items.get(id);
    return item && scene.layers.get(item.layerId).visible;
  }

  function partSelection() {
    return selectedParts.size ? [...selectedParts] : selected ? [selected] : [];
  }

  function pipeSelection() {
    return partSelection().filter(id => scene.items.get(id)?.part.kind === "pipe");
  }

  function selectionLabel(ids) {
    const kinds = new Set(ids.map(id => scene.items.get(id).part.kind));
    return plural(ids.length, kinds.size === 1 ? [...kinds][0] : "part") + " selected";
  }

  function selectPart(partId, { extend = false, keepList = false } = {}) {
    if (extend) {
      if (!visiblePart(partId)) return;
      if (!selectedParts.size && visiblePart(selected)) selectedParts.add(selected);
      if (selectedParts.has(partId)) {
        selectedParts.delete(partId);
        if (selected === partId) selected = [...selectedParts].at(-1) || null;
      } else {
        selectedParts.add(partId);
        selected = partId;
      }
    } else {
      selectedParts.clear();
      selected = partId;
    }
    activeTarget = null;
    draft = null;
    anchorDraft = null;
    transformDraft = null;
    inspector = keepList ? "layout" : "selection";
    if (!keepList) $("#inspector-body").scrollTop = 0;
    render();
    if (keepList) $("#inspector-body").querySelector('[data-action="select-part"][data-id="' + partId + '"]')?.focus({ preventScroll: true });
  }

  function startPlacement(kind, entityId) {
    const entity = scene.maps[kind + "s"].get(entityId);
    if (!entity) return;
    const source = targetPort(draft?.target || activeTarget);
    const targets = kind === "attachment" ? attachmentTargets(entity) : [];
    const target = kind === "attachment" ? targets.find(port => port === source) ||
      targets.find(port => port.item.part.id === selected) || targets[0] : source || targetPort(chooseDefaultTarget(kind, entity));
    selectedParts.clear();
    anchorDraft = null;
    transformDraft = null;
    draft = {
      id: M.id(), kind, entityId, target: target?.key || "",
      layerId: placementLayer(),
      direction: draft?.direction || M.ORIGIN_DIRECTION, roll: 0,
      inlet: kind === "fitting" ? (matchingInlet(entity, target) || entity.ports[0]).id : "start",
      lengthMode: "span", value: kind === "pipe" ? String(Math.max(1, Math.min(1000, entity.stock - (target?.depth || 0)))) : "",
    };
    inspector = "selection";
    $("#inspector-body").scrollTop = 0;
    render();
  }

  function positioningAnchor() {
    return !!anchorDraft && !scene.anchors.has(anchorDraft.id);
  }

  function startAnchor() {
    const source = targetPort(activeTarget) || M.ORIGIN;
    const direction = directionAt(source) || M.ORIGIN_DIRECTION;
    const forward = M.DIRECTION[direction].vector;
    const offsetDirection = M.DIRECTIONS.find(dir => dir.vector[2] === 0 && Math.abs(M.math.dot(dir.vector, forward)) < 1e-6).key;
    anchorDraft = {
      id: M.id(), position: source.point.map(M.roundMm),
      layerId: placementLayer(),
      ports: [0, 100].map(separation => ({ id: M.id(), direction, offsetDirection, separation })),
    };
    anchorExpanded = anchorDraft.ports[1].id;
    selectedParts.clear();
    selected = null;
    activeTarget = null;
    draft = null;
    transformDraft = null;
    inspector = "selection";
    $("#inspector-body").scrollTop = 0;
    render();
    viewport.canvas.focus({ preventScroll: true });
  }

  function directionAt(port) {
    if (!port?.vector) return null;
    return M.DIRECTIONS.find(dir => dir.vector.every((component, i) => Math.abs(component - port.vector[i]) < 1e-9))?.key || null;
  }

  function selectAnchor(anchorId, portKey) {
    const anchor = scene.anchors.get(anchorId);
    if (!anchor) return;
    if (anchorDraft?.id !== anchorId) {
      anchorDraft = M.clone(anchor.definition);
      anchorExpanded = null;
      $("#inspector-body").scrollTop = 0;
    }
    selectedParts.clear();
    selected = null;
    draft = null;
    transformDraft = null;
    activeTarget = portKey || anchor.ports.find(port => targetPort(port.key))?.key || null;
    anchorExpanded = scene.ports.get(activeTarget)?.id || anchorExpanded;
    inspector = "selection";
    render();
  }

  function setAnchorPosition(hit, screen) {
    const source = hit?.key === M.ORIGIN.key ? M.ORIGIN : hit?.kind === "anchor" ? scene.anchors.get(hit.id) : scene.ports.get(hit?.key);
    const reference = anchorDraft.position.map(coordinate => Number.isFinite(coordinate) ? coordinate : 0);
    const position = source ? source.point.map(M.roundMm) : viewport.pointOnWorkPlane(screen.x, screen.y, reference);
    if (position) setFreePlacementPosition(anchorDraft, position);
  }

  function setFreePlacementPosition(placement, position) {
    placement.position = position;
    for (const control of $("#inspector-body").querySelectorAll("[data-placement-axis]")) {
      control.value = position[Number(control.dataset.placementAxis)];
    }
    refreshPreview();
  }

  function nudgePlacement(placement, axis, delta) {
    const position = placement.position.slice();
    position[axis] += delta * placementStep;
    if (M.positionMm(position[axis])) setFreePlacementPosition(placement, position);
  }

  function placementStepLabel() {
    return (placementStep === FINE_STEP_MM ? "Fine" : "Coarse") + " movement · " + M.mm(placementStep);
  }

  function togglePlacementStep() {
    placementStep = placementStep === FINE_STEP_MM ? COARSE_STEP_MM : FINE_STEP_MM;
    $("#inspector-subtitle").textContent = placementStepLabel();
  }

  function startTransform() {
    const item = scene.items.get(selected);
    if (!item?.runRootId && !item?.part.endMount) return;
    transformDraft = { scope: "run", position: [0, 0, 0], rotation: M.IDENTITY_ROTATION };
    activeTarget = null;
    $("#inspector-body").scrollTop = 0;
    render();
    viewport.canvas.focus({ preventScroll: true });
  }

  function evaluateTransform() {
    if (transformDraft.position.every(value => value === 0) &&
      transformDraft.rotation.slice(0, 3).every(value => Math.abs(value) < 1e-10)) return null;
    const next = M.transformProject(project, scene, selected, transformDraft);
    return { next, scene: M.resolve(next, scene.maps) };
  }

  function applyTransform() {
    if (!transformDraft) return;
    try {
      const result = evaluateTransform();
      if (!result) return;
      const moved = result.scene.items.get(selected);
      const [x, y] = viewport.camera().point(moved.inlet.point);
      replace(result.next, () => {
        transformDraft = null;
        if (x < 0 || x > viewport.width || y < 0 || y > viewport.height) viewport.needsFit = true;
      }, result.scene);
      viewport.canvas.focus({ preventScroll: true });
      toast("Applied transform to " + moved.label + ".");
    } catch (error) {
      toast(errorText(error), "error");
    }
  }

  function anchorLabel() {
    return scene.anchors.get(anchorDraft.id)?.label || "Anchor " + (scene.anchors.size + 1);
  }

  function previewAnchor() {
    if (!anchorDraft) return null;
    const message = $("#anchor-error");
    const save = $('[data-action="save-anchor"]');
    try {
      const preview = M.resolveAnchor(anchorDraft, anchorLabel());
      if (positioningAnchor() && !scene.layers.get(anchorDraft.layerId).visible) throw new Error("Show the anchor's layer before placing it.");
      if (message) message.hidden = true;
      if (save) save.disabled = false;
      return preview;
    } catch (error) {
      if (message) {
        message.hidden = false;
        message.textContent = errorText(error);
      }
      if (save) save.disabled = true;
      return null;
    }
  }

  function saveAnchor() {
    const anchor = previewAnchor();
    if (!anchor) return;
    const definition = M.clone(anchor.definition);
    const creating = positioningAnchor();
    try {
      mutate(next => {
        const list = next.layout.anchors ||= [];
        const index = list.findIndex(item => item.id === definition.id);
        if (index < 0) list.push(definition);
        else list[index] = definition;
      }, () => {
        const saved = scene.anchors.get(definition.id);
        activeTarget = targetPort(activeTarget)?.anchor?.definition.id === definition.id ? activeTarget :
          saved.ports.find(port => !scene.links.has(port.key))?.key || null;
        const [x, y] = viewport.camera().point(saved.point);
        if (!scene.items.size || x < 0 || x > viewport.width || y < 0 || y > viewport.height) viewport.needsFit = true;
      });
      toast(creating ? anchor.label + " placed. Pick a start port and a part." : anchor.label + " saved.");
    } catch (error) {
      const message = $("#anchor-error");
      message.hidden = false;
      message.textContent = errorText(error);
    }
  }

  function editAnchorPorts(removeId) {
    if (!anchorDraft) return;
    if (removeId) {
      if (anchorDraft.ports.length <= 1 || scene.links.has(M.anchorKey(anchorDraft.id, removeId))) return;
      anchorDraft.ports = anchorDraft.ports.filter(port => port.id !== removeId);
    } else {
      const previous = anchorDraft.ports.at(-1);
      const newPort = { ...previous, id: M.id(), separation: (Number.isInteger(previous.separation) ? previous.separation : 0) + 100 };
      anchorDraft.ports.push(newPort);
      anchorExpanded = newPort.id;
    }
    render();
    if (!removeId) $('#inspector-body .anchor-port[open]')?.scrollIntoView({ block: "nearest" });
  }

  function removeAnchor() {
    const anchor = anchorDraft && scene.anchors.get(anchorDraft.id);
    if (!anchor || anchor.ports.some(port => scene.links.has(port.key))) return;
    mutate(next => {
      next.layout.anchors = next.layout.anchors.filter(item => item.id !== anchor.definition.id);
    }, () => {
      anchorDraft = null;
      activeTarget = null;
    });
    toast("Removed " + anchor.label + ".");
  }

  function anchorPortSummary(port) {
    const offset = Number.isInteger(port.separation) ? M.mm(port.separation) : "—";
    return offset + " · " + M.DIRECTION[port.direction].label;
  }

  function refreshAnchorPort(panel, port) {
    panel.querySelector("[data-anchor-summary]").textContent = anchorPortSummary(port);
    refreshPreview();
  }

  function updateAnchorInput(control) {
    if (!anchorDraft) return;
    const numeric = control.value === "" ? NaN : Number(control.value);
    if (control.dataset.placementAxis !== undefined) {
      anchorDraft.position[Number(control.dataset.placementAxis)] = numeric;
      refreshPreview();
    } else {
      const panel = control.closest("[data-anchor-port]");
      const port = anchorDraft.ports.find(item => item.id === panel.dataset.anchorPort);
      port.separation = numeric;
      refreshAnchorPort(panel, port);
    }
  }

  function chooseAnchorAxis(button) {
    if (!anchorDraft) return;
    const picker = button.closest("[data-anchor-direction]");
    const panel = picker.closest("[data-anchor-port]");
    const port = anchorDraft.ports.find(item => item.id === panel.dataset.anchorPort);
    const field = picker.dataset.anchorDirection;
    const components = port[field].split(",").map(Number);
    const axis = Number(button.dataset.axis);
    const sign = Number(button.dataset.sign);
    const previous = anchorAxisOrder.get(port) || {};
    const order = previous[field] || components.flatMap((value, index) => value ? [index] : []);
    const alreadySelected = components[axis] === sign;
    if (alreadySelected && order.length === 1) return;

    const nextOrder = order.filter(index => index !== axis);
    components[axis] = alreadySelected ? 0 : sign;
    if (!alreadySelected) nextOrder.push(axis);
    if (nextOrder.length > 2) components[nextOrder.shift()] = 0;
    port[field] = components.join(",");
    anchorAxisOrder.set(port, { ...previous, [field]: nextOrder });

    for (const choice of picker.querySelectorAll("button")) {
      choice.setAttribute("aria-pressed", String(components[Number(choice.dataset.axis)] === Number(choice.dataset.sign)));
    }
    refreshAnchorPort(panel, port);
  }

  function draftPart() {
    if (!scene.layers.get(draft.layerId).visible) throw new Error("Show this layer before placing the part.");
    const source = targetPort(draft.target);
    if (!source) throw new Error("Choose an open port to continue.");
    const part = {
      id: draft.id, kind: draft.kind, entityId: draft.entityId, direction: draft.direction, roll: draft.roll,
      layerId: draft.layerId,
      mount: source.anchor ? { anchorId: source.anchor.definition.id, portId: source.id } :
        source.item ? { partId: source.item.part.id, portId: source.id } : null,
    };
    if (draft.kind === "pipe") {
      part.length = { mode: draft.lengthMode, value: draft.value === "" ? NaN : Number(draft.value) };
      if (placementPipeColour) part.colour = placementPipeColour;
    } else part.inlet = draft.inlet;
    return part;
  }

  function evaluateDraft() {
    if (draft.kind === "attachment") {
      const source = targetPort(draft.target);
      const entity = scene.maps.attachments.get(draft.entityId);
      if (!source?.item || !attachmentMatches(entity, source)) throw new Error("Choose a compatible open port for " + entity.name + ".");
      if (!scene.layers.get(draft.layerId).visible) throw new Error("Show this layer before placing the attachment.");
      const attachment = { partId: source.item.part.id, portId: source.id, entityId: entity.id, layerId: draft.layerId };
      const attachments = [...project.layout.attachments, attachment];
      const next = { ...project, layout: { ...project.layout, attachments } };
      const previewScene = M.resolve(next, scene.maps);
      return { next, scene: previewScene, item: previewScene.assigned.get(source.key) };
    }
    const part = draftPart();
    const next = { ...project, layout: { ...project.layout, parts: [...project.layout.parts, part] } };
    const previewScene = M.resolve(next, scene.maps);
    return { next, scene: previewScene, item: previewScene.items.get(part.id) };
  }

  function draftFittingChoices() {
    const source = targetPort(draft.target);
    if (!source) return [];
    const entity = scene.maps.fittings.get(draft.entityId);
    const axis = source.localVector || source.vector || M.DIRECTION[draft.direction].vector;
    const groups = M.fittingOrientations(entity, scene.maps, axis, { source });
    const choice = groups.find(group => group.inlet === draft.inlet) || groups[0];
    if (choice) {
      draft.inlet = choice.inlet;
      if (!choice.rolls.includes(draft.roll)) draft.roll = choice.rolls.find(roll => roll >= draft.roll) ?? choice.rolls[0];
    }
    return groups;
  }

  function projectWithRoll(partId, roll) {
    const parts = project.layout.parts.map(part => part.id === partId ? { ...part, roll } : part);
    return { ...project, layout: { ...project.layout, parts } };
  }

  function placedFittingRolls(item) {
    const { part, entity } = item;
    const connectedPorts = new Set(item.ports.filter(port => scene.links.has(port.key) || scene.assigned.has(port.key)).map(port => port.id));
    const [choice] = M.fittingOrientations(entity, scene.maps, item.mountAxis, { inlet: part.inlet, preferredRoll: part.roll, connectedPorts });
    return choice?.rolls || [];
  }

  function continuationPort(item, layout) {
    const inlet = item.part.kind === "pipe" ? "start" : item.part.inlet;
    const open = item.ports.filter(port => !layout.links.has(port.key));
    return open.find(port => port.id !== inlet) || open[0];
  }

  function place() {
    if (!draft) return;
    try {
      const result = evaluateDraft();
      const fit = scene.items.size === 0;
      replace(result.next, () => {
        draft = null;
        selected = result.item.part.id;
        activeTarget = continuationPort(result.item, result.scene)?.key || null;
        if (fit) viewport.needsFit = true;
      }, result.scene);
      toast("Placed " + result.item.label + " · " + result.item.entity.name);
    } catch (error) {
      refreshPreview();
      toast(errorText(error), "error");
    }
  }

  function refreshPreview() {
    draftResult = null;
    if (transformDraft) {
      let result = null;
      const message = $("#transform-error");
      message.hidden = true;
      try { result = evaluateTransform(); }
      catch (error) {
        message.hidden = false;
        message.textContent = errorText(error);
      }
      $('[data-action="apply-transform"]').disabled = !result;
      const mounts = M.transformRoots(scene, selected, transformDraft.scope).map(root => root.part.mount).filter(Boolean);
      const warning = $("#transform-connection");
      warning.hidden = !mounts.length;
      if (mounts.length > 1) {
        warning.textContent = "Applying releases " + plural(mounts.length, "anchor connection") + ".";
      } else if (mounts.length) {
        const [mount] = mounts;
        const source = portName(scene.ports.get(M.mountKey(mount)));
        warning.textContent = mount.partId ? "Applying disconnects this branch at " + source + "." : "Applying releases " + source + ".";
      }
      const previewScene = M.visibleScene(result?.scene || scene);
      viewport.setScene(previewScene, { selected, transformPivot: previewScene.items.get(selected)?.inlet.point });
      return;
    }
    let preview = null;
    if (draft) {
      const message = $("#placement-error");
      try {
        draftResult = evaluateDraft();
      } catch (error) {
        if (message) {
          message.hidden = false;
          message.textContent = errorText(error);
        }
      }
      const button = $('#inspector-body [data-action="place"]');
      if (button) button.disabled = !draftResult;
      if (draftResult) {
        const { item } = draftResult;
        const resultScene = M.visibleScene(draftResult.scene);
        const geometry = viewport.geometry(resultScene);
        preview = {
          paths: geometry.entries.find(entry => entry.item === item)?.paths || [],
          bounds: geometry.bounds,
          end: continuationPort(item, resultScene),
          repositioned: geometry.entries.filter(entry => entry.item !== item),
        };
        if (message) message.hidden = true;
      }
      for (const field of $("#inspector-body").querySelectorAll("[data-draft-length]")) {
        if (field.dataset.draftLength !== draft.lengthMode) field.value = draftResult?.item[field.dataset.draftLength] ?? "";
      }
      const output = $("#draft-output-position");
      if (output) output.textContent = preview?.end && preview.end.id !== draft.inlet ?
        preview.end.name + " · " + portCoordinates(preview.end) : "";
    }
    const anchor = previewAnchor();
    const showAnchor = anchor && scene.layers.get(anchor.definition.layerId ?? M.DEFAULT_LAYER.id).visible;
    const visible = M.visibleScene(scene);
    const layout = draft?.kind === "attachment" ?
      { ...visible, targets: attachmentTargets(scene.maps.attachments.get(draft.entityId), visible) } : visible;
    viewport.setScene(layout, {
      selected: draft ? null : selected,
      selectedParts: draft ? null : selectedParts,
      preview, target: draft ? draft.target : activeTarget || (scene.originAvailable && !scene.anchors.size ? M.ORIGIN.key : null),
      placing: !!draft,
      anchorPreview: showAnchor ? anchor : null,
      positioningAnchor: positioningAnchor(),
    });
  }

  function paletteCard(type, item, attributes, active) {
    const pipe = type === "pipes";
    const fitting = type === "fittings";
    const shape = pipe ? "pipe" : item.shape;
    let subtitle = pipe ? M.mm(item.stock) + " stock" : fitting
      ? [...new Set(item.ports.map(port => "Ø" + M.number(scene.maps.pipes.get(port.pipeId).diameter)))].join(" / ") + " mm · " + plural(item.ports.length, "port")
      : connectionName(item) + " · Ø" + M.number(scene.maps.pipes.get(item.pipeId).diameter) + " mm";
    if (pipe && item.parentId) subtitle += " · Fork";
    return '<button class="part-card" aria-pressed="' + active + '" ' + attributes + ">" +
      iconBox(shape, entityTone(type, item)) +
      '<span class="part-info"><strong>' + html(item.name) + "</strong><small>" + html(subtitle) + "</small></span>" +
      (attributes.includes('data-action="start"') ? '<span class="part-end">' + icon("plus") + "</span>" : "") + "</button>";
  }

  function renderPalette() {
    for (const button of $("#palette-tabs").querySelectorAll("button")) button.setAttribute("aria-pressed", button.dataset.tab === palette);
    const filter = $("#palette-filter").value.trim().toLocaleLowerCase();
    const matches = catalogRows(palette).filter(({ entity }) =>
      [entity.name, entity.description, entity.shape].some(text => text?.toLocaleLowerCase().includes(filter)));
    const section = (label, list) => list.length ? '<section class="parts-group"><h3 class="section-label">' + label + "</h3>" +
      list.map(({ type, entity }) => {
        const kind = ENTITY_LABELS[type];
        const controls = 'data-action="start" data-kind="' + kind + '" data-id="' + html(entity.id) + '"';
        return paletteCard(type, entity, controls, draft?.entityId === entity.id && draft?.kind === kind);
      }).join("") + "</section>" : "";
    $("#palette-list").innerHTML = matches.length ? (palette === "pipes" ? section("Pipe sizes", matches) :
      section("Fundamental", matches.filter(({ type, entity }) => type === "fittings" && entity.category === "fundamental")) +
      section("Specialized", matches.filter(({ type, entity }) => type === "fittings" && entity.category === "specialized")) +
      section("Attachments", matches.filter(({ type }) => type === "attachments"))) :
      '<p class="empty-text">' + (filter ? "No matching parts." : "Add parts from the catalog.") + "</p>";
  }

  function entityHeading(entity, shape, type, label, extra = "") {
    return '<div class="entity-heading ' + extra + '">' + iconBox(shape, extra) + '<div><p class="section-label">' + html(type) +
      "</p><h3>" + html(entity.name) + '</h3></div>' + (label ? '<span class="entity-tag">' + html(label) + "</span>" : "") + "</div>";
  }

  function rollControl(roll, rolls, context) {
    if (rolls.length < 2) return "";
    const button = (label, delta) => action("roll", "", "rotate", "small roll-button", 'data-context="' + context +
      '" data-delta="' + delta + '" title="' + label + '" aria-label="' + label + '"');
    return '<section class="inspector-block"><h3>Fitting roll</h3><div class="roll-control">' +
      button("Previous fitting orientation", -1) +
      '<div class="field"><select aria-label="Fitting roll" data-roll-context="' + context + '">' +
      options(rolls.map(value => [String(value), (value * 45) + "°"]), String(roll)) + "</select></div>" +
      button("Next fitting orientation", 1) + "</div></section>";
  }

  function directions(selectedDirection) {
    return '<div class="direction-grid">' + M.DIRECTIONS.slice(0, 6).map(({ key, label }, index) =>
      '<button class="axis-' + Math.floor(index / 2) + '" data-action="direction" data-direction="' + key + '" aria-pressed="' +
      (selectedDirection === key) + '">' + label + "</button>").join("") + "</div>" +
      field("All directions", '<select id="draft-direction">' + directionOptions(selectedDirection) + "</select>");
  }

  function anchorDirectionPicker(label, field, direction) {
    const components = direction.split(",").map(Number);
    const buttons = [..."XYZ"].flatMap((axis, index) => [1, -1].map(sign =>
      '<button type="button" class="axis-' + index + '" data-action="anchor-axis" data-axis="' + index + '" data-sign="' + sign +
      '" aria-pressed="' + String(components[index] === sign) + '">' + axis + (sign > 0 ? "+" : "−") + "</button>"));
    return '<fieldset class="anchor-direction-picker" data-anchor-direction="' + field + '" aria-describedby="anchor-axis-help"><legend>' + html(label) +
      '</legend><div class="direction-grid">' + buttons.join("") + "</div></fieldset>";
  }

  function portRows(item) {
    return '<div class="port-list">' + item.ports.map(port => {
      const link = scene.links.get(port.key);
      const installed = scene.assigned.get(port.key);
      const status = installed ? installed.label + " · " + installed.entity.name : link ? portName(link) : "Open";
      const active = activeTarget === port.key;
      const coordinates = !link && !installed && item.part.kind === "fitting" && (port !== item.inlet || activeTarget === port.key) ?
        '<small class="port-position">' + html(portCoordinates(port)) + "</small>" : "";
      const row = '<button type="button" class="port-row' + (active ? " active" : "") +
        '" data-action="target" data-target="' + html(port.key) + '" aria-pressed="' + active + '"' + (visiblePort(port.key) ? "" : " disabled") +
        '><span class="port-dot ' +
        (installed ? "attached" : link ? "linked" : "") + '"></span><span><strong>' + html(port.name) + "</strong><small>" +
        html(connectionName(port) + " · " + status) + "</small>" + coordinates + "</span>" + icon("port") + "</button>";
      return installed ? '<div class="port-with-attachment">' + row +
        action("select-part", "", installed.entity.shape, "small", 'data-id="' + html(installed.part.id) +
          '" title="Select ' + html(status) + '" aria-label="Select ' + html(status) + '"') + "</div>" : row;
    }).join("") + "</div>";
  }

  function portCoordinates(port) {
    return port.point.map((value, axis) => "XYZ"[axis] + " " + M.number(value)).join(" · ") + " mm";
  }

  function props(entries) {
    return '<dl class="property-list">' + entries.map(([label, value]) =>
      '<div class="property"><dt>' + html(label) + "</dt><dd>" + html(value) + "</dd></div>").join("") + "</dl>";
  }

  function pipeFittingMeasurement(item, links = scene.links) {
    const { start, end, distance } = M.pipeFittingDistance(item, links);
    const label = "Fitting centre to centre";
    const endpoints = distance === null ? "" : start.label + " to " + end.label;
    const missing = [start, end].filter(fitting => fitting && !fitting.axisCenter).map(fitting => fitting.label);
    const note = distance !== null ? "" : !start || !end ? "Connect a fitting at both ends to measure centre to centre." :
      "A unique port-axis intersection is required at " + missing.join(" and ") + ".";
    return '<dl class="property-list"><div class="property"><dt>' + label + '</dt><dd title="' + html(endpoints) +
      '">' + (distance === null ? "—" : html(M.mm(distance))) + "</dd></div></dl>" +
      (note ? '<p class="note">' + html(note) + "</p>" : "");
  }

  function renderSelected(item) {
    const { part, entity } = item;
    if (part.kind === "attachment") {
      return '<div class="inspector-card">' + entityHeading(entity, entity.shape, "Attachment", item.label, "attachment-type") +
        (entity.description ? '<p class="note">' + html(entity.description) + "</p>" : "") +
        layerField(part.layerId || "", 'data-part-layer', "Host part’s layer") + '</div><section class="inspector-block"><h3>Connection</h3>' +
        props([["Mounted at", portName(item.port)], ["Connection", connectionName(entity)], ["Size", "Ø" + M.mm(item.diameter)],
          ["Port position", portCoordinates(item.port)]]) + "</section>" +
        '<div class="footer-actions">' + action("select-part", "Select host part", "port", "small", 'data-id="' + html(part.partId) + '"') +
        action("edit-definition", "Catalog entry", "edit", "small") +
        action("remove-part", "Remove", "trash", "small danger", 'aria-haspopup="dialog"') + "</div>";
    }
    const pipe = part.kind === "pipe";
    const fitted = !!part.endMount;
    const lengthInput = mode => fitted ? "readonly" : 'min="1" data-edit-length="' + mode + '"';
    const active = item.ports.find(port => port.key === activeTarget && targetPort(port.key));
    const properties = pipe ? props([["Pipe size", "Ø" + M.mm(entity.diameter)], ["Stock limit", M.mm(entity.stock)],
      ["Start insertion", M.mm(item.startDepth)], ["End insertion", M.mm(item.endDepth)]]) :
      props(item.ports.map(port => [port.name, "Ø" + M.number(port.diameter) + (port.depth ? " / " + M.mm(port.depth) + " depth" : " mm")]));
    const specifications = '<section class="inspector-block"><h3>' + (pipe ? "Specifications" : "Port sizes and depths") +
      "</h3>" + properties + "</section>";
    const connections = '<section class="inspector-block"><h3>Connections</h3>' + portRows(item) +
      (active ? '<p class="note">Choose a part to place at ' + html(active.name) + ".</p>" : "") + "</section>";
    return '<div class="inspector-card">' +
      entityHeading(entity, pipe ? "pipe" : entity.shape, pipe ? "Pipe" : entity.category, item.label, pipe ? "pipe-type" : entity.category) +
      (entity.description ? '<p class="note">' + html(entity.description) + "</p>" : "") +
      action("transform", "Transform", "transform", "small transform-entry") +
      layerField(item.layerId, 'data-part-layer') + "</div>" +
      (pipe ? '<section class="inspector-block"><h3>Pipe lengths</h3><div class="field-row">' +
        field("Exposed length", boxNumber("span", item.span, "mm", lengthInput("span"))) +
        field("Cut length", boxNumber("cut", item.cut, "mm", lengthInput("cut"))) +
        '</div><p class="note">' + (fitted ? "Both sockets set the length of this pipe." :
          "Exposed length is cut length minus both insertion depths.") + "</p>" +
        '<div id="pipe-fitting-measurement" class="pipe-fitting-measurement" aria-live="polite">' + pipeFittingMeasurement(item) +
        '</div><div id="selection-error" class="field-error" role="alert" hidden></div></section>' +
        '<section class="inspector-block pipe-colour"><h3>Colour</h3><div class="pipe-colour-control">' +
        colourSwatch(part.colour) + action("pipe-colour", part.colour?.toUpperCase() || "Choose colour", "", "small",
          'aria-label="Choose pipe colour" aria-haspopup="dialog"') +
        "</div></section>" : "") +
      (pipe ? specifications + connections : connections + specifications) +
      (pipe ? "" : rollControl(part.roll, placedFittingRolls(item), "selected")) +
      '<div class="footer-actions">' + action("edit-definition", "Catalog entry", "edit", "small") +
      action("remove-part", "Remove", "trash", "small danger", 'aria-haspopup="dialog"') + "</div>";
  }

  function renderTransform(item) {
    const pipe = item.part.kind === "pipe";
    const offsets = [..."XYZ"].map((axis, index) => field(axis, boxNumber("transform-" + axis, transformDraft.position[index], "mm",
      'data-placement-axis="' + index + '"'))).join("");
    const turns = [..."XYZ"].flatMap((axis, index) => [1, -1].map(sign => {
      const angle = sign > 0 ? "+45°" : "−45°";
      return '<button type="button" class="axis-' + index + '" data-action="transform-turn" data-axis="' + index + '" data-sign="' + sign +
        '" aria-label="Rotate ' + angle + ' around ' + axis + '">' + axis + " " + angle + "</button>";
    })).join("");
    return '<div class="inspector-card">' + entityHeading(item.entity, pipe ? "pipe" : item.entity.shape, "Transform preview", item.label,
      pipe ? "pipe-type" : item.entity.category) + "</div>" +
      (item.runRootId && item.runRootId !== item.part.id ? '<section class="inspector-block">' + field("Move", '<select id="transform-scope">' +
        options([["run", "Connected run"], ["branch", "Selected branch"]], transformDraft.scope) + "</select>") + "</section>" : "") +
      '<p id="transform-connection" class="note warning" hidden></p>' +
      '<section class="inspector-block"><h3>Translate (mm)</h3><div class="field-row three transform-offsets">' + offsets + "</div></section>" +
      '<section class="inspector-block"><h3>Rotate</h3><div class="direction-grid transform-rotation">' + turns +
      '</div><p class="note">Rotate around the marked ' + (pipe ? "pipe start" : "fitting inlet") + " using the world axes.</p></section>" +
      '<div id="transform-error" class="field-error" role="alert" hidden></div><div class="footer-actions transform-actions">' +
      action("apply-transform", "Apply transform", "check", "primary small") + action("reset-transform", "Reset", "", "small") +
      action("cancel-placement", "Cancel", "", "small") + "</div>";
  }

  function renderDraft() {
    const pipe = draft.kind === "pipe";
    const attachment = draft.kind === "attachment";
    const entity = scene.maps[draft.kind + "s"].get(draft.entityId);
    const port = targetPort(draft.target);
    const axis = M.DIRECTION[directionAt(port)];
    const fittingChoices = draft.kind === "fitting" ? draftFittingChoices() : [];
    const inletChoices = fittingChoices.map(choice => {
      const inlet = entity.ports.find(port => port.id === choice.inlet);
      return [inlet.id, inlet.name + " · Ø" + M.number(scene.maps.pipes.get(inlet.pipeId).diameter)];
    });
    const rolls = fittingChoices.find(choice => choice.inlet === draft.inlet)?.rolls || [];
    return '<div class="inspector-card">' +
      entityHeading(entity, pipe ? "pipe" : entity.shape, "Placing " + draft.kind, "", entityTone(draft.kind + "s", entity)) +
      '</div><section class="inspector-block"><h3>Placement</h3>' +
      field("Connect at", '<select id="draft-target">' + listTargetOptions(draft.target, attachment && entity) + "</select>") +
      layerField(draft.layerId, 'id="draft-layer"') +
      (inletChoices.length > 1 ? field("Fitting inlet", '<select id="draft-inlet">' + options(inletChoices, draft.inlet) + "</select>") : "") +
      (port?.vector ? '<p class="note">Direction follows the port' + (axis ? " <strong>" + html(axis.label) + "</strong>" : "") + ".</p>" : "") + "</section>" +
      (port === M.ORIGIN ? '<section class="inspector-block"><h3>Direction</h3>' + directions(draft.direction) + "</section>" : "") +
      (pipe ? '<section class="inspector-block"><h3>Pipe lengths</h3>' +
        '<div class="field-row">' +
        [["span", "Exposed length"], ["cut", "Cut length"]].map(([mode, label]) => field(label,
          boxNumber(mode, draft.lengthMode === mode ? draft.value : "", "mm", 'min="1" data-draft-length="' + mode + '"'))).join("") +
        '</div><p class="note">Cut length includes socket insertion. Stock limit ' + html(M.mm(entity.stock)) + ".</p></section>" :
        attachment ? "" : rollControl(draft.roll, rolls, "draft") + '<p id="draft-output-position" class="note port-position"></p>') +
      '<div id="placement-error" class="field-error" role="alert" hidden></div><div class="footer-actions">' +
      action("place", "Place " + draft.kind, "check", "primary") + action("cancel-placement", "Cancel") + "</div>";
  }

  function renderAnchorEditor() {
    const creating = positioningAnchor();
    const anchorId = anchorDraft.id;
    const attached = scene.anchors.get(anchorId)?.ports.some(port => scene.links.has(port.key));
    const rows = anchorDraft.ports.map((port, index) => {
      const key = M.anchorKey(anchorId, port.id);
      const run = scene.links.get(key);
      const present = scene.ports.has(key);
      const choose = present && !run ? action("target", activeTarget === key ? "Selected port" : "Use port", "port", "small",
        'data-target="' + html(key) + '"' + (activeTarget === key ? ' disabled' : "")) : "";
      const remove = !run && anchorDraft.ports.length > 1 ? action("remove-anchor-port", "Remove", "trash", "small danger",
        'data-id="' + html(port.id) + '" aria-label="Remove port ' + (index + 1) + '"') : "";
      return '<details class="catalog-disclosure anchor-port" data-anchor-port="' + html(port.id) + '" name="anchor-ports"' +
        (anchorExpanded === port.id ? " open" : "") + "><summary>" + icon("port") + "<strong>Port " + (index + 1) +
        '</strong><small data-anchor-summary>' + html(anchorPortSummary(port)) + "</small>" + icon("chevron") + "</summary>" +
        '<div class="port-fields"><div class="anchor-direction-pickers">' + anchorDirectionPicker("Run direction", "direction", port.direction) +
        anchorDirectionPicker("Offset toward", "offsetDirection", port.offsetDirection) + "</div>" +
        field("Separation from anchor", boxNumber("anchor-separation", Number.isFinite(port.separation) ? port.separation : "", "mm",
          'min="0" data-anchor-field="separation"')) +
        (run ? '<p class="note">Starts ' + html(run.item.label + " · " + run.item.entity.name) + ".</p>" : "") +
        (choose || remove ? '<div class="anchor-port-actions">' + choose + remove + "</div>" : "") + "</div></details>";
    });
    return '<div class="inspector-card">' + entityHeading({ name: anchorLabel() }, "anchor", creating ? "Add anchor" : "Run anchor", "", "specialized") +
      layerField(anchorDraft.layerId ?? M.DEFAULT_LAYER.id, 'id="anchor-layer"') +
      '</div><section class="inspector-block"><h3>Position (mm)</h3><div class="field-row three anchor-position">' +
      anchorDraft.position.map((coordinate, index) => field("XYZ"[index], boxNumber("anchor-coordinate",
        Number.isFinite(coordinate) ? coordinate : "", "mm", 'data-placement-axis="' + index + '"'))).join("") + "</div>" +
      (creating ? '<p class="note">Click the view to position the anchor, or enter its coordinates.</p>' : "") +
      '</section><section class="inspector-block"><div class="port-form-title anchor-port-title"><h3>Start ports</h3>' +
      action("add-anchor-port", "Add port", "plus", "small", anchorDraft.ports.length >= 2000 ? "disabled" : "") +
      '</div><p class="note" id="anchor-axis-help">Two axes make a 45° diagonal. A third replaces the oldest.</p><div class="anchor-port-list">' + rows.join("") + "</div></section>" +
      '<div id="anchor-error" class="field-error" role="alert" hidden></div><div class="footer-actions anchor-placement-actions">' +
      action("save-anchor", creating ? "Place anchor" : "Save anchor", "check", "primary") +
      action("cancel-placement", creating ? "Cancel" : "Close") + "</div>" +
      (!creating ? '<div class="footer-actions">' + action("remove-anchor", "Remove anchor", "trash", "small danger",
        attached ? 'disabled title="Remove the runs connected to this anchor first"' : "") + "</div>" : "");
  }

  function renderOutliner() {
    const rows = [...scene.items.values()].map(item => {
      const active = selected === item.part.id || selectedParts.has(item.part.id);
      const pipe = item.part.kind === "pipe";
      const detail = item.port ? portName(item.port) : pipe ? M.mm(item.span) + " exposed" : plural(item.ports.length, "port");
      return '<button class="layout-row ' + (active ? "active" : "") + '" aria-pressed="' + active +
      '" data-action="select-part" data-id="' + html(item.part.id) + '">' +
      iconBox(pipe ? "pipe" : item.entity.shape, entityTone(item.part.kind + "s", item.entity)) +
      "<span><strong>" + html(item.label + " · " + item.entity.name) + "</strong><small>" +
      html(detail + " · " + layerLabel(scene.layers.get(item.layerId))) + "</small></span></button>";
    });
    for (const anchor of scene.anchors.values()) {
      rows.push('<button class="layout-row" data-action="select-anchor" data-id="' + html(anchor.definition.id) + '">' +
        iconBox("anchor", "specialized") + "<span><strong>" + html(anchor.label) + "</strong><small>" +
        html(plural(anchor.ports.length, "start port") + " · " + layerLabel(scene.layers.get(anchor.layerId))) + "</small></span></button>");
    }
    const batch = selectedParts.size > 1 ? renderPartBatch() : "";
    return rows.length ? batch + '<div class="layout-list">' + rows.join("") + "</div>" : '<p class="empty-text">Placed parts will appear here.</p>';
  }

  function renderInspector() {
    const item = scene.items.get(selected);
    const idle = !item && !draft && !anchorDraft && !transformDraft;
    $("#inspector-subtitle").textContent = draft ? "Preview and place a component" : anchorDraft || transformDraft ? placementStepLabel() :
      idle ? "Layers and placed components" : inspector === "layout" ? "Placed components and anchors" : "Dimensions and connections";
    const layoutButton = $('[data-action="toggle-layout"]');
    layoutButton.disabled = idle;
    layoutButton.setAttribute("aria-pressed", !idle && inspector === "layout");
    const content = idle ? renderLayoutOverview() : inspector === "layout" ? renderOutliner() : draft ? renderDraft() :
      anchorDraft ? renderAnchorEditor() : transformDraft ? renderTransform(item) : selectedParts.size > 1 ? renderPartBatch() : renderSelected(item);
    $("#inspector-body").innerHTML = renderPlacementPipeColours() + content;
  }

  function renderLayoutOverview() {
    return '<section class="inspector-block inspector-layers" aria-labelledby="inspector-layers-title" data-layer-controls>' +
      '<h3 id="inspector-layers-title">Layers</h3>' +
      field("Placement layer", '<select data-placement-layer>' + placementLayerOptions() + '</select>') +
      '<div class="layer-list">' + layerRows() + '</div>' +
      '<form class="layer-add-form" data-add-layer novalidate>' +
      field("New layer name", textInput("layer-name", "", 60, "required")) +
      '<button class="button primary small" type="submit">' + icon("plus") + 'Add layer</button></form>' +
      '<div class="field-error" data-layers-error role="alert" hidden></div></section>' +
      '<section class="inspector-block" aria-labelledby="inspector-components-title">' +
      '<h3 id="inspector-components-title">Components</h3>' + renderOutliner() + "</section>";
  }

  function layerLabel(layer) {
    return layer.name + (layer.visible ? "" : " (hidden)");
  }

  function layerChoices(selectedId, visibleOnly = false) {
    return [...scene.layers.values()].filter(layer => layer.visible || !visibleOnly)
      .map(layer => option(layer.id, layerLabel(layer), selectedId)).join("");
  }

  function layerField(selectedId, attributes, inheritedLabel) {
    const fallback = inheritedLabel ? option("", inheritedLabel, selectedId) :
      selectedId ? "" : '<option value="" selected disabled>Mixed layers</option>';
    return field("Layer", "<select " + attributes + ">" + fallback + layerChoices(selectedId) + "</select>");
  }

  function moveSelectedParts(layerId) {
    const ids = new Set(partSelection());
    const items = [...ids].map(id => scene.items.get(id));
    if (layerId ? !scene.layers.has(layerId) : items.length !== 1 || items[0].part.kind !== "attachment") return;
    if (items.every(({ part, layerId: effectiveLayer }) => (part.kind === "attachment" ? part.layerId || "" : effectiveLayer) === layerId)) return;
    mutate(next => {
      for (const part of next.layout.parts) if (ids.has(part.id)) part.layerId = layerId;
      for (const attachment of next.layout.attachments) {
        if (!ids.has(M.key(attachment.partId, attachment.portId))) continue;
        if (layerId) attachment.layerId = layerId;
        else delete attachment.layerId;
      }
    });
    $("#inspector-body [data-part-layer]")?.focus({ preventScroll: true });
    if (ids.size > 1) toast("Moved " + plural(ids.size, "part") + " to " + scene.layers.get(layerId).name + ".");
  }

  function placementLayer() {
    if (scene.layers.get(placementLayerId)?.visible) return placementLayerId;
    return [...scene.layers.values()].find(layer => layer.visible)?.id || M.DEFAULT_LAYER.id;
  }

  function placementLayerOptions() {
    return layerChoices(placementLayer(), true) || option("", "Show a layer to place parts");
  }

  function layerRows() {
    const counts = new Map();
    for (const entries of [scene.items, scene.anchors]) {
      for (const entry of entries.values()) counts.set(entry.layerId, 1 + (counts.get(entry.layerId) || 0));
    }
    return [...scene.layers.values()].map(layer =>
      '<div class="layer-row"><label class="layer-visibility"><input type="checkbox" data-layer-visible="' + html(layer.id) + '"' +
      (layer.visible ? " checked" : "") + '><span><strong>' + html(layer.name) + "</strong><small>" +
      html(plural(counts.get(layer.id) || 0, "item")) + "</small></span></label>" +
      '<div class="layer-actions">' + action("rename-layer", "", "edit", "small",
        'data-id="' + html(layer.id) + '" aria-label="Rename ' + html(layer.name) + '" title="Rename layer"') +
      (layer.id === M.DEFAULT_LAYER.id ? "" : action("delete-layer", "", "trash", "small danger",
        'data-id="' + html(layer.id) + '" aria-label="Delete ' + html(layer.name) + '" title="Move contents to the default layer and delete layer"')) +
      "</div></div>").join("");
  }

  function renderLayers() {
    $("#placement-layer").innerHTML = placementLayerOptions();
    $("#layer-list").innerHTML = layerRows();
    $("#layers-error").hidden = true;
  }

  function editLayers(edit, after) {
    mutate(next => {
      const definitions = next.layout.layers ||= [...scene.layers.values()].map(layer => ({ ...layer }));
      edit(definitions, next.layout);
    }, after);
  }

  function addLayer(form) {
    const scope = form.closest("dialog") || $("#inspector-body");
    const name = form.elements.namedItem("layer-name").value.trim();
    const layer = { id: M.id(), name, visible: true };
    try {
      editLayers(layers => layers.push(layer), () => { placementLayerId = layer.id; });
      form.reset();
      scope.querySelector('[data-add-layer] [name="layer-name"]')?.focus({ preventScroll: true });
    } catch (error) {
      const warning = form.closest("[data-layer-controls]").querySelector("[data-layers-error]");
      warning.hidden = false;
      warning.textContent = errorText(error);
    }
  }

  function renameLayer(id) {
    const layer = scene.layers.get(id);
    if (!layer) return;
    showSmall("Rename layer", field("Name", textInput("layer-title", layer.name, 60, "required autofocus")),
      "Save name", form => editLayers(layers => {
        layers.find(entry => entry.id === id).name = form.elements.namedItem("layer-title").value.trim();
      }));
  }

  function deleteLayer(id) {
    const layer = scene.layers.get(id);
    if (!layer || id === M.DEFAULT_LAYER.id) return;
    const fallback = scene.layers.get(M.DEFAULT_LAYER.id);
    editLayers((layers, layout) => {
      layers.splice(layers.findIndex(entry => entry.id === id), 1);
      for (const entries of [layout.parts, layout.anchors || [], layout.attachments]) {
        for (const entry of entries) if (entry.layerId === id) entry.layerId = fallback.id;
      }
    });
    toast("Deleted " + layer.name + ". Its contents moved to " + fallback.name + ".");
  }

  function render(preserveInspector = false) {
    $("#project-name").textContent = project.name;
    $("#undo").disabled = !undoHistory.length;
    $("#redo").disabled = !redoHistory.length;
    $("#scene-count").textContent = plural(scene.items.size, "component");
    $("#port-count").textContent = plural(scene.open.length, "open port");
    $("#port-count").classList.toggle("open-port-count", !!scene.open.length);
    const selection = draft ? [] : partSelection();
    const count = $("#part-selection-count");
    count.textContent = selection.length ? selectionLabel(selection) : "";
    count.hidden = !selection.length;
    const port = visiblePort(draft ? draft.target : activeTarget);
    const readout = $("#port-coordinate-status");
    readout.hidden = !port?.item;
    $("#port-coordinate-name").textContent = port?.item ? portName(port) : "";
    $("#port-coordinate-values").textContent = port?.item ? portCoordinates(port) : "";
    $("#blank-hint").hidden = scene.items.size > 0 || scene.anchors.size > 0 || !!draft || !!anchorDraft;
    $('[data-action="new-anchor"]').setAttribute("aria-pressed", String(positioningAnchor()));
    renderSaveStatus();
    renderPalette();
    if (!preserveInspector) renderInspector();
    refreshPreview();
    if (layersDialog.open) renderLayers();
  }

  function catalogTab(type, entry) {
    if (type === "pipes") return "pipes";
    const threaded = connection => connection === "male" || connection === "female";
    const hasThreads = type === "fittings" ? entry.ports.some(port => threaded(port.connection)) : threaded(entry.connection);
    return hasThreads ? "threaded" : "fittings";
  }

  function catalogRows(tab = catalog.tab) {
    const types = tab === "pipes" ? ["pipes"] : ["fittings", "attachments"];
    return types.flatMap(type => [...scene.maps[type].values()]
      .filter(entity => catalogTab(type, entity) === tab)
      .map(entity => ({ type, entity })));
  }

  function openCatalog(type = catalog.type, entityId = catalog.id) {
    const entry = scene.maps[type].get(entityId);
    if (entry) catalog.tab = catalogTab(type, entry);
    catalog.type = type;
    setCatalogListOpen(false);
    if (!catalogDialog.open) catalogDialog.showModal();
    clearCatalogDraft(entityId, true);
  }

  function catalogDefinition() {
    return catalog.fresh || catalog.edited || project.schema[catalog.type].find(entry => entry.id === catalog.id) || null;
  }

  function catalogParent(definition) {
    return scene.maps[catalog.type].get(definition?.parentId);
  }

  function catalogEntry(definition = catalogDefinition()) {
    return definition && M.catalogEntity(catalog.type, definition, catalogParent(definition), scene.maps.pipes);
  }

  function setCatalogListOpen(open) {
    $('[data-action="catalog-list"]').setAttribute("aria-expanded", String(open));
  }

  function renderCatalog(resetList = false) {
    const { tab, type, id, fresh } = catalog;
    const list = $("#catalog-list");
    const top = resetList ? 0 : list.scrollTop;
    const entry = catalogEntry();
    for (const button of $("#catalog-tabs").querySelectorAll("button")) button.setAttribute("aria-pressed", button.dataset.tab === tab);
    $("#catalog-new").innerHTML = icon("plus") + (tab === "threaded" ? "Add threaded fitting" : "Add " + ENTITY_LABELS[tab]);
    $("#catalog-new-attachment").hidden = tab === "pipes";
    $("#catalog-list-label").textContent = entry && !fresh ? entry.name : "Choose entry";
    list.innerHTML = catalogRows().map(({ type: entryType, entity }) =>
      paletteCard(entryType, entity, 'data-action="catalog-select" data-type="' + entryType + '" data-id="' +
        html(entity.id) + '" data-name="' + html(entity.name) + '"', !fresh && type === entryType && id === entity.id)).join("") ||
      '<p class="empty-text">No entries yet.</p>';
    list.scrollTop = top;
    const active = resetList && list.querySelector('[aria-pressed="true"]');
    if (active && list.clientHeight) {
      const viewport = list.getBoundingClientRect();
      const bounds = active.getBoundingClientRect();
      if (bounds.top < viewport.top) list.scrollTop += bounds.top - viewport.top;
      else if (bounds.bottom > viewport.bottom) list.scrollTop += bounds.bottom - viewport.bottom;
    }
    renderCatalogForm(entry);
  }

  function pipeOptions(selectedId) {
    const pipes = [...scene.maps.pipes.values()];
    return pipes.length ? pipes.map(pipe =>
      option(pipe.id, pipe.name + " · " + M.mm(pipe.stock) + " stock", selectedId)).join("") : option("", "Add a pipe size first");
  }

  function attachmentOptions(port) {
    const diameter = scene.maps.pipes.get(port.pipeId)?.diameter;
    return [...scene.maps.attachments.values()]
      .filter(entity => attachmentMatches(entity, { diameter, connection: port.connection }) || entity.id === port.suggestedAttachmentId)
      .map(item => option(item.id, item.name, port.suggestedAttachmentId)).join("");
  }

  function catalogSource(label, property, content, custom, portIds = []) {
    if (custom === null) return content;
    const mode = custom ? "custom" : "reference";
    const next = custom ? "reference" : "custom";
    const currentLabel = custom ? "Custom" : "Reference";
    const nextLabel = custom ? "Reference" : "Custom";
    return '<div class="catalog-source-field"><fieldset' + (custom ? "" : " disabled") + '>' +
      content + '</fieldset><button type="button" class="catalog-source-toggle" data-action="catalog-source" aria-label="' +
      html("Use custom value for " + label) + '" aria-pressed="' + custom + '" aria-describedby="catalog-source-help"' +
      ' title="Hold to switch to ' + nextLabel + '" data-source-field="' + property + '" data-source-mode="' + mode +
      '" data-source-ports="' + html(portIds.join(" ")) + '"><span class="catalog-source-face" data-mode="' + mode +
      '" aria-hidden="true">' + currentLabel + '</span><span class="catalog-source-face catalog-source-next" data-mode="' + next +
      '" aria-hidden="true">' + nextLabel + "</span></button></div>";
  }

  function portPatch(definition, id) {
    return definition.portOverrides?.find(patch => patch.id === id);
  }

  function catalogPort(port, entry, definition, parent, open) {
    const prefix = "port-" + port.id + "-";
    const pipe = scene.maps.pipes.get(port.pipeId);
    const socket = port.connection === "socket";
    const offsets = M.portPositionMm(port, pipe?.diameter || 1);
    const depthInMm = M.portDepthMm(port, pipe?.diameter || 1);
    const existingPort = scene.maps.fittings.get(entry.id)?.ports.some(saved => saved.id === port.id);
    const canSize = catalog.fresh || parent || !existingPort;
    const inherits = parent?.ports.some(candidate => candidate.id === port.id);
    const patch = portPatch(definition, port.id) || {};
    const source = (label, property, control) => catalogSource(label, property, control,
      inherits ? Object.hasOwn(patch, property) : null, [port.id]);
    const select = (label, name, choices, extra = "") => field(label, '<select name="' + prefix + name + '" ' + extra + ">" + choices + "</select>");
    const removable = entry.ports.length > 1 && (!parent || Object.hasOwn(definition, "portOrder"));
    const position = source("Port offset scaling", "positionUnit", select("Port offset scaling", "pos-unit",
      options([["mm", "Fixed"], ["diameters", "Scale with pipe size"]], port.position.unit), 'data-position-unit')) +
      '<div class="field-row three">' + offsets.map((coordinate, index) =>
        source("XYZ"[index] + " offset", M.PORT_OFFSETS[index],
          field("XYZ"[index] + " offset", boxNumber(prefix + "pos" + index, coordinate)))).join("") + "</div>";
    const insertion = '<div class="field-row">' +
      source("Insertion depth unit", "depthUnit", select("Insertion depth unit", "depth-unit",
        options([["mm", "Millimeters"], ["percent", "% of diameter"]], port.depth.unit), 'data-depth-unit="' + port.depth.unit + '"')) +
      source("Insertion depth", "depthValue", field("Insertion depth", '<input type="number" name="' + prefix + 'depth" data-depth-value inputmode="' +
        (port.depth.unit === "mm" ? "numeric" : "decimal") + '" step="' + (port.depth.unit === "mm" ? "1" : "any") +
        '" min="0" value="' + html(port.depth.value) + '">')) + '</div><p class="note depth-preview" data-depth-preview>Effective insertion ' +
      html(M.mm(depthInMm)) + ".</p>";
    return '<details class="catalog-port catalog-disclosure" name="fitting-ports" data-port="' + html(port.id) + '"' + (open ? " open" : "") + '><summary>' +
      icon("port") + "<strong>" + html(port.name) + "</strong><small>" + html(connectionName(port) + (pipe ? " · Ø" + M.number(pipe.diameter) : "")) +
      "</small>" + icon("chevron") + "</summary>" +
      '<div class="port-fields"><div class="field-row">' +
      source("Port name", "name", field("Port name", textInput(prefix + "name", port.name, 42))) +
      (catalog.portGroups ? "" : source("Pipe size", "pipeId", select("Pipe size", "pipe", pipeOptions(port.pipeId), canSize ? 'data-reload-port="true"' : "disabled"))) + "</div>" +
      '<div class="field-row">' + source("Connection", "connection", select("Connection", "connection",
        options(Object.entries(M.CONNECTIONS), port.connection), 'data-reload-port="true"')) +
      source("Outward direction", "direction", select("Outward direction", "direction", directionOptions(port.direction))) + "</div>" +
      source("Suggested attachment", "suggestedAttachmentId", select("Suggested attachment", "attachment",
        option("", "None", port.suggestedAttachmentId || "") + attachmentOptions(port))) +
      position +
      (socket ? insertion : "") +
      (removable ? action("delete-port", "Remove port", "trash", "small danger", 'data-port="' + html(port.id) + '"') : "") +
      "</div></details>";
  }

  function readCatalogForm(entry = catalogEntry()) {
    const form = $("#catalog-form");
    if (!form || !entry) return null;
    const value = name => form.elements.namedItem(name)?.value ?? "";
    const numeric = name => value(name).trim() === "" ? NaN : Number(value(name));
    const next = { ...entry, name: value("name").trim(), description: value("description").trim() };
    if (catalog.type === "pipes") return { ...next, diameter: numeric("diameter"), stock: numeric("stock") };
    if (catalog.type === "attachments") return { ...next, pipeId: value("pipe"), shape: value("shape"), connection: value("connection") };
    const ports = entry.ports.map(port => {
      const prefix = "port-" + port.id + "-";
      const connection = value(prefix + "connection");
      const suggestedAttachmentId = value(prefix + "attachment");
      const pipeId = value(catalogPipeInput(port.id));
      const positionUnit = value(prefix + "pos-unit");
      const offsets = [0, 1, 2].map(i => numeric(prefix + "pos" + i));
      if (offsets.some(offset => !Number.isInteger(offset))) throw new Error(port.name + " offsets must be in whole millimeters.");
      const previousDiameter = scene.maps.pipes.get(port.pipeId)?.diameter || 1;
      const nextDiameter = scene.maps.pipes.get(pipeId)?.diameter || 1;
      let coordinates = offsets;
      if (positionUnit === "diameters") {
        if (port.position.unit === "diameters") {
          const originalOffsets = M.portPositionMm(port, previousDiameter);
          coordinates = offsets.map((offset, i) => offset === originalOffsets[i] ? port.position.coordinates[i] : offset / previousDiameter);
        } else {
          coordinates = offsets.map(offset => offset / nextDiameter);
        }
      }
      return {
        id: port.id, name: value(prefix + "name").trim(), pipeId, connection, direction: value(prefix + "direction"),
        position: { unit: positionUnit, coordinates },
        depth: form.elements.namedItem(prefix + "depth") ? { unit: value(prefix + "depth-unit"), value: numeric(prefix + "depth") } :
          entry.parentId ? port.depth : { unit: "percent", value: 0 },
        ...(suggestedAttachmentId ? { suggestedAttachmentId } : {}),
      };
    });
    return { ...next, shape: value("shape"), category: value("category"), ports };
  }

  function catalogPipeInput(portId) {
    const group = catalog.portGroups?.findIndex(ids => ids.includes(portId)) ?? -1;
    return group >= 0 ? "port-size-" + group : "port-" + portId + "-pipe";
  }

  function catalogSizeGroups(entry, definition, parent) {
    if (catalog.separateSizes) return entry.ports.map(port => [port.id]);
    return M.fittingPortGroups(entry, scene.maps).flatMap(group => {
      const sources = new Map();
      for (const id of group) {
        const inherited = parent.ports.some(port => port.id === id);
        const mode = inherited ? Object.hasOwn(portPatch(definition, id) || {}, "pipeId") ? "custom" : "reference" : "local";
        if (!sources.has(mode)) sources.set(mode, []);
        sources.get(mode).push(id);
      }
      return [...sources.values()];
    });
  }

  function catalogSizeFields(entry, definition, parent) {
    const matching = catalog.portGroups.some(group => group.length > 1);
    return '<div class="catalog-ports"><div class="port-form-title"><h3>Port sizes</h3>' +
      (matching ? action("catalog-separate-sizes", "Size ports separately", "", "small") : "") +
      "</div>" +
      catalog.portGroups.map((group, index) => {
        const ports = group.map(portId => entry.ports.find(port => port.id === portId));
        const label = ports.map(port => port.name).join(" / ");
        const custom = parent.ports.some(port => port.id === group[0]) ?
          Object.hasOwn(portPatch(definition, group[0]) || {}, "pipeId") : null;
        return catalogSource(label, "pipeId", field(label, '<select name="port-size-' + index +
          '" data-size-group="' + index + '" aria-label="' + html(label) + '">' + pipeOptions(ports[0].pipeId) + "</select>"), custom, group);
      }).join("") + "</div>";
  }

  function renderCatalogForm(entry, openPorts) {
    const editor = catalogEditor;
    const previousScroll = openPorts ? editor.querySelector(".catalog-form-scroll")?.scrollTop || 0 : 0;
    const remarksOpen = openPorts && editor.querySelector(".catalog-remarks")?.open;
    const referencesOpen = openPorts && editor.querySelector(".catalog-references")?.open;
    const portsOpen = openPorts && editor.querySelector(".catalog-port-settings")?.open;
    if (!entry) {
      editor.innerHTML = '<p class="empty-text">Choose an entry or add a ' + ENTITY_LABELS[catalog.type] + ".</p>";
      return;
    }
    const { type, fresh } = catalog;
    const definition = catalogDefinition();
    const uses = fresh ? [] : M.references(project, type, entry.id, scene.maps);
    const parent = catalogParent(definition);
    const label = ENTITY_LABELS[type];
    const heading = fresh ? parent ? "New derivative of " + parent.name : "New " + label : entry.name;
    const source = (label, property, control) => catalogSource(label, property, control,
      parent ? Object.hasOwn(definition, property) : null);
    const valueField = (label, property, control) => source(label, property, field(label, control));
    catalog.portGroups = type === "fittings" && parent && entry.category === "fundamental" ?
      catalogSizeGroups(entry, definition, parent) : null;
    let fields = "";
    if (type === "pipes") {
      fields = '<div class="field-row">' + valueField("Diameter", "diameter", boxNumber("diameter", entry.diameter, "mm", 'min="1"')) +
        valueField("Stock length", "stock", boxNumber("stock", entry.stock, "mm", 'min="1"')) + "</div>";
    } else if (type === "attachments") {
      fields = '<div class="field-row">' +
        valueField("Pipe size", "pipeId", '<select name="pipe">' + pipeOptions(entry.pipeId) + "</select>") +
        valueField("Connection", "connection", '<select name="connection">' + options(Object.entries(M.CONNECTIONS), entry.connection) + "</select>") + "</div>" +
        valueField("Shape", "shape", '<select name="shape">' + options(Object.entries(M.ATTACHMENT_SHAPES), entry.shape) + "</select>");
    } else {
      const expanded = new Set(openPorts || []);
      const customPorts = !parent || Object.hasOwn(definition, "portOrder");
      const settings = '<div class="field-row">' +
        valueField("Category", "category", '<select name="category">' + options([["fundamental", "Fundamental"], ["specialized", "Specialized"]], entry.category) + "</select>") +
        valueField("Shape", "shape", '<select name="shape">' + options(Object.entries(M.SHAPES), entry.shape) + "</select>") + "</div>" +
        (fresh && !entry.parentId ? '<div class="entry-actions">' + action("template-ports", "Use shape's default ports", "", "small") + "</div>" : "") +
        '<div class="catalog-ports">' + source("Port list", "portOrder",
          '<div class="port-form-title"><h3>Port list</h3>' +
          (customPorts ? action("add-port", "Add port", "plus", "small", entry.ports.length >= 8 ? "disabled" : "") : "") + "</div>") +
        (!fresh && !parent ? '<p class="note">Create a size variant to change the pipe size of an existing port.</p>' : "") +
        entry.ports.map(port => catalogPort(port, entry, definition, parent, expanded.has(port.id))).join("") + "</div>";
      fields = catalog.portGroups ? catalogSizeFields(entry, definition, parent) +
        '<details class="catalog-disclosure catalog-port-settings"' + (portsOpen ? " open" : "") +
        '><summary><strong>Fitting and port details</strong>' + icon("chevron") + '</summary><div class="port-fields">' +
        settings + "</div></details>" : settings;
    }
    editor.innerHTML = '<form id="catalog-form" class="catalog-form' + (parent ? " catalog-derived" : "") +
      '" novalidate><div class="catalog-form-scroll" tabindex="0" role="region" aria-label="Entry fields">' +
      '<div class="entry-actions"><h3>' + iconBox(type === "pipes" ? "pipe" : entry.shape, entityTone(type, entry)) +
      '<span>' + html(heading) + "</span></h3>" + (fresh ? "" :
        action("catalog-duplicate", "Duplicate", "duplicate", "small") +
        (type === "fittings" && entry.category === "fundamental" ? action("catalog-variant", "Create size variant", "plus", "small") : "") +
        action("catalog-delete", "Delete", "trash", "small danger", uses.length ? 'disabled title="This entry is in use"' : "")) + "</div>" +
      (uses.length ? '<details class="catalog-disclosure catalog-references warning"' + (referencesOpen ? " open" : "") + '><summary>' +
        icon("warning") + "<strong>In use</strong><small>" + html(plural(uses.length, "reference")) + "</small>" + icon("chevron") +
        '</summary><ul class="issue-list">' + uses.map(use => "<li>" + html(use) + "</li>").join("") + "</ul></details>" : "") +
      (!fresh && parent ? '<p class="note">Parent · ' + html(parent.name) + "</p>" : "") +
      field("Name", textInput("name", entry.name, 72, "required")) +
      (parent ? '<p id="catalog-source-help" class="note">Hold a source button to switch modes, or press Enter or Space when it has focus.</p>' : "") + fields +
      '<details class="catalog-disclosure catalog-remarks"' + (remarksOpen ? " open" : "") + '><summary>' + icon("edit") +
      "<strong>Description / remarks</strong>" + icon("chevron") + '</summary><div class="port-fields">' +
      source("Description / remarks", "description", '<textarea class="remarks-input" name="description" aria-label="Description / remarks" maxlength="1000" placeholder="Material, standard, supplier, or other notes">' +
      html(entry.description) + "</textarea>") + '</div></details></div><div id="catalog-error" class="field-error" role="alert"' + (catalog.error ? "" : " hidden") + ">" +
      html(catalog.error) + '</div><div class="dialog-foot">' +
      (fresh ? action("catalog-cancel", "Cancel") : "") + '<button class="button primary" type="submit">' + icon("check") +
      (fresh ? "Add to catalog" : "Save changes") + "</button></div></form>";
    editor.querySelector(".catalog-form-scroll").scrollTop = previousScroll;
  }

  function newCatalogEntry(mode, type = catalog.type) {
    const entry = catalogEntry();
    const identity = { id: M.id(), name: "", description: "" };
    let fresh;
    if (mode !== "new" && entry) {
      const name = mode === "variant" ? (entry.shape === "tee" ? "Reducing tee" : entry.name.slice(0, 63) + " variant") : entry.name.slice(0, 65) + " copy";
      fresh = { id: identity.id, parentId: entry.id, name: M.availableCatalogName(name, scene.maps.catalogNames) };
    } else {
      const pipeId = project.schema.pipes[0]?.id || "";
      if (type === "pipes") fresh = { ...identity, diameter: 20, stock: 3000 };
      else if (type === "attachments") fresh = { ...identity, pipeId, shape: "tap", connection: catalog.tab === "threaded" ? "male" : "socket" };
      else if (catalog.tab === "threaded") fresh = { ...identity, shape: "threaded", category: "specialized", ports: M.templatePorts("threaded", pipeId) };
      else fresh = { ...identity, shape: "coupler", category: "fundamental", ports: M.templatePorts("coupler", pipeId) };
    }
    catalog.type = type;
    catalog.fresh = fresh;
    catalog.separateSizes = mode === "variant";
    catalog.edited = null;
    catalog.error = "";
    setCatalogListOpen(false);
    renderCatalog();
    $("#catalog-form [name=name]")?.focus();
    $("#catalog-form [name=name]")?.select();
  }

  function catalogStorage(entry, definition = catalogDefinition()) {
    if (!definition.parentId) return entry;
    const raw = { id: definition.id, parentId: definition.parentId, name: entry.name };
    for (const field of M.CATALOG_FIELDS[catalog.type]) {
      if (Object.hasOwn(definition, field)) raw[field] = entry[field];
    }
    if (catalog.type !== "fittings") return raw;

    if (Object.hasOwn(definition, "portOrder")) raw.portOrder = entry.ports.map(port => port.id);
    const inherited = new Set(catalogParent(definition).ports.map(port => port.id));
    const previous = new Map(catalogEntry(definition).ports.map(port => [port.id, port]));
    const form = $("#catalog-form");
    const patches = entry.ports.flatMap(port => {
      const existing = portPatch(definition, port.id) || {};
      const fields = inherited.has(port.id) ? M.PORT_FIELDS.filter(field => Object.hasOwn(existing, field)) : M.PORT_FIELDS;
      const before = previous.get(port.id);
      const values = fields.map(field => {
        // An unchanged number can be a rounded display of an override saved in another unit.
        if (before && Object.hasOwn(existing, field)) {
          const axis = M.PORT_OFFSETS.indexOf(field);
          if (axis >= 0) {
            const diameter = scene.maps.pipes.get(before.pipeId)?.diameter || 1;
            if (form.elements.namedItem("port-" + port.id + "-pos" + axis)?.valueAsNumber === M.portPositionMm(before, diameter)[axis]) {
              return [field, existing[field]];
            }
          } else if (field === "depthValue") {
            const input = form.elements.namedItem("port-" + port.id + "-depth");
            if (!input || input.valueAsNumber === before.depth.value) return [field, existing[field]];
          }
        }
        return [field, M.catalogPortValue(port, field) ?? null];
      });
      return fields.length ? [{ id: port.id, ...Object.fromEntries(values) }] : [];
    });
    if (patches.length) raw.portOverrides = patches;
    return raw;
  }

  function setCatalogDraft(definition) {
    if (catalog.fresh) catalog.fresh = definition;
    else catalog.edited = definition;
    catalog.error = "";
  }

  function openedCatalogPorts() {
    return [...catalogEditor.querySelectorAll(".catalog-port[open]")].map(port => port.dataset.port);
  }

  function cancelCatalogSourceHold() {
    if (!catalogSourceHold) return;
    clearTimeout(catalogSourceHold.timer);
    catalogSourceHold.button.removeAttribute("data-holding");
    catalogSourceHold = null;
  }

  function beginCatalogSourceHold(event) {
    const button = event.target.closest("button[data-source-field]");
    if (!button || event.button !== 0 || !event.isPrimary) return;
    cancelCatalogSourceHold();
    button.setPointerCapture(event.pointerId);
    button.style.setProperty("--source-hold-duration", SOURCE_HOLD_MS + "ms");
    button.setAttribute("data-holding", "");
    const timer = setTimeout(() => {
      cancelCatalogSourceHold();
      if (button.isConnected && catalogDialog.open) changeCatalogSource(button);
    }, SOURCE_HOLD_MS);
    catalogSourceHold = { button, pointerId: event.pointerId, timer };
  }

  function changeCatalogSource(control) {
    const opened = openedCatalogPorts();
    const field = control.dataset.sourceField;
    const ids = control.dataset.sourcePorts.split(" ").filter(Boolean);
    const custom = control.dataset.sourceMode === "reference";
    try {
      const entry = readCatalogForm();
      const definition = catalogStorage(entry);
      const parent = catalogParent(definition);
      if (ids.length) {
        const patches = definition.portOverrides || [];
        for (const id of ids) {
          let patch = patches.find(candidate => candidate.id === id);
          if (custom) {
            if (!patch) {
              patch = { id };
              patches.push(patch);
            }
            patch[field] = M.catalogPortValue(entry.ports.find(port => port.id === id), field) ?? null;
          } else if (patch) delete patch[field];
        }
        definition.portOverrides = patches.filter(patch => Object.keys(patch).length > 1);
        if (!definition.portOverrides.length) delete definition.portOverrides;
      } else if (field === "portOrder") {
        if (custom) definition.portOrder = entry.ports.map(port => port.id);
        else {
          delete definition.portOrder;
          definition.portOverrides = definition.portOverrides?.filter(patch => parent.ports.some(port => port.id === patch.id));
          if (!definition.portOverrides?.length) delete definition.portOverrides;
        }
      } else if (custom) {
        definition[field] = entry[field];
      } else {
        delete definition[field];
      }
      const effective = catalogEntry(definition);
      setCatalogDraft(definition);
      renderCatalogForm(effective, opened);
      const controls = [...$("#catalog-form").querySelectorAll("[data-source-field]")];
      controls.find(next => next.dataset.sourceField === field &&
        (!ids.length ? !next.dataset.sourcePorts : next.dataset.sourcePorts.split(" ").includes(ids[0])))?.focus({ preventScroll: true });
    } catch (error) {
      showCatalogError(error);
    }
  }

  function separateCatalogSizes() {
    try {
      const entry = readCatalogForm();
      setCatalogDraft(catalogStorage(entry));
      catalog.separateSizes = true;
      renderCatalogForm(catalogEntry(), openedCatalogPorts());
      $("#catalog-form [data-source-field=pipeId]")?.focus({ preventScroll: true });
    } catch (error) {
      showCatalogError(error);
    }
  }

  function saveCatalog() {
    const type = catalog.type;
    try {
      const entry = readCatalogForm();
      const definition = catalogStorage(entry);
      const index = project.schema[type].findIndex(entity => entity.id === entry.id);
      mutate(next => {
        if (index < 0) next.schema[type].push(definition);
        else next.schema[type][index] = definition;
      });
      catalog.fresh = null;
      catalog.edited = null;
      catalog.id = entry.id;
      catalog.tab = catalogTab(type, scene.maps[type].get(entry.id));
      catalog.error = "";
      renderCatalog();
      toast(entry.name + " saved to the catalog.");
    } catch (error) {
      showCatalogError(error);
    }
  }

  function showCatalogError(error) {
    const fieldError = $("#catalog-error");
    fieldError.hidden = false;
    fieldError.textContent = errorText(error);
  }

  function refreshDepthPreview(portFields) {
    const depth = portFields.querySelector("[data-depth-value]");
    const unit = portFields.querySelector("[data-depth-unit]").value;
    const pipe = scene.maps.pipes.get($("#catalog-form").elements.namedItem(catalogPipeInput(portFields.dataset.port))?.value);
    const preview = portFields.querySelector("[data-depth-preview]");
    preview.textContent = pipe && depth.value !== "" && depth.validity.valid ? "Effective insertion " +
      M.mm(M.portDepthMm({ connection: "socket", depth: { unit, value: depth.valueAsNumber } }, pipe.diameter)) + "." : "Enter a valid insertion depth.";
  }

  function changeDepthUnit(control) {
    if (catalogDefinition()?.parentId) {
      updateCatalogPortField(control);
      return;
    }
    const portFields = control.closest("[data-port]");
    const depth = portFields.querySelector("[data-depth-value]");
    const pipe = scene.maps.pipes.get($("#catalog-form").elements.namedItem(catalogPipeInput(portFields.dataset.port))?.value);
    if (pipe && depth.value !== "" && depth.validity.valid) {
      const effective = M.portDepthMm({ connection: "socket", depth: { unit: control.dataset.depthUnit, value: depth.valueAsNumber } }, pipe.diameter);
      depth.value = control.value === "mm" ? effective : Number((effective * 100 / pipe.diameter).toFixed(6));
    }
    depth.step = control.value === "mm" ? "1" : "any";
    depth.inputMode = control.value === "mm" ? "numeric" : "decimal";
    control.dataset.depthUnit = control.value;
    refreshDepthPreview(portFields);
  }

  function updateCatalogPortField(control) {
    const portId = control.dataset.sizeGroup !== undefined ? catalog.portGroups[Number(control.dataset.sizeGroup)][0] :
      control.closest("[data-port]").dataset.port;
    try {
      const entry = readCatalogForm();
      const port = entry.ports.find(candidate => candidate.id === portId);
      if (!entry.parentId) {
        if (port.connection !== "socket") port.depth = { unit: "percent", value: 0 };
        if (port.suggestedAttachmentId && !attachmentMatches(scene.maps.attachments.get(port.suggestedAttachmentId), {
          diameter: scene.maps.pipes.get(port.pipeId)?.diameter, connection: port.connection,
        })) delete port.suggestedAttachmentId;
      }
      const opened = openedCatalogPorts();
      setCatalogDraft(catalogStorage(entry));
      renderCatalogForm(catalogEntry(), opened);
      const name = control.dataset.sizeGroup === undefined ? control.name : catalogPipeInput(portId);
      $("#catalog-form").elements.namedItem(name)?.focus({ preventScroll: true });
    } catch (error) {
      const previous = catalogEntry().ports.find(candidate => candidate.id === portId);
      if (control.name.endsWith("-connection")) control.value = previous.connection;
      else if (control.matches("[data-depth-unit]")) control.value = previous.depth.unit;
      else if (control.matches("[data-position-unit]")) control.value = previous.position.unit;
      else control.value = previous.pipeId;
      showCatalogError(error);
    }
  }

  function deleteCatalog() {
    const { type, id } = catalog;
    const entry = scene.maps[type].get(id);
    const uses = M.references(project, type, id, scene.maps);
    if (!entry || uses.length) return;
    showSmall("Delete catalog entry", '<p>Delete ' + html(entry.name) + ' from the catalog? You can restore it with Undo.</p>',
      "Delete entry", () => {
        mutate(next => { next.schema[type] = next.schema[type].filter(item => item.id !== id); });
        clearCatalogDraft(null);
        toast("Deleted " + entry.name + ".");
      }, true);
  }

  function modifyPorts(operation, portId) {
    let entry;
    try { entry = readCatalogForm(); }
    catch (error) { showCatalogError(error); return; }
    const opened = openedCatalogPorts();
    const firstPipeId = project.schema.pipes[0]?.id || "";
    if (operation === "template") {
      entry.ports = M.templatePorts(entry.shape, entry.ports[0]?.pipeId || firstPipeId);
      opened.splice(0, opened.length, entry.ports[0].id);
    } else if (operation === "add") {
      const port = M.templatePorts("coupler", firstPipeId)[1];
      port.id = M.id();
      port.name = "Port " + (entry.ports.length + 1);
      entry.ports.push(port);
      opened.splice(0, opened.length, port.id);
    } else {
      entry.ports = entry.ports.filter(port => port.id !== portId);
    }
    setCatalogDraft(catalogStorage(entry));
    renderCatalogForm(catalogEntry(), opened);
    if (operation === "add") $("#catalog-editor").querySelector(".catalog-port[open]")?.scrollIntoView({ block: "nearest" });
  }

  function download(bytes, filename, type) {
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function basename(name) {
    return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64) || "pipework";
  }

  function saveFile(data, filename) {
    download(JSON.stringify(data, null, 2) + "\n", filename, "application/json");
    toast("Exported " + filename + ".");
  }

  function savePdf() {
    try {
      const bytes = M.createPdf(project, scene);
      download(bytes, basename(project.name) + ".pdf", "application/pdf");
      toast("Exported layered PDF.");
    } catch (error) {
      toast("PDF export failed. " + errorText(error), "error");
    }
  }

  function showSmall(title, contents, submitLabel, handler, danger = false) {
    smallSubmit = handler;
    smallDialog.innerHTML = '<header class="dialog-head"><h2 id="small-title">' + html(title) +
      '</h2><button class="icon-button" data-action="close-dialog" aria-label="Close">' + icon("close") +
      '</button></header><form id="small-form"><div class="small-content">' + contents +
      '<div id="small-error" class="field-error" role="alert" hidden></div></div><div class="dialog-foot">' +
      action("close-dialog", handler ? "Cancel" : "Close") +
      (handler ? '<button type="submit" class="button ' + (danger ? "danger" : "primary") + '">' + html(submitLabel) + "</button>" : "") +
      "</div></form>";
    if (!smallDialog.open) smallDialog.showModal();
  }

  function colourSwatch(colour) {
    return '<span class="pipe-swatch' + (colour === null ? " mixed" : "") + '"' +
      (colour ? ' style="--pipe-swatch:' + html(colour) + '"' : "") + ' aria-hidden="true"></span>';
  }

  function renderPlacementPipeColours() {
    const inUse = [...scene.items.values()].filter(item => item.part.kind === "pipe" && item.part.colour)
      .map(item => item.part.colour.toLowerCase());
    const colours = [...new Set(["", placementPipeColour, ...inUse])].sort();
    return '<section class="placement-pipe-colours" aria-labelledby="placement-colour-title">' +
      '<h3 id="placement-colour-title">Next pipe colour</h3><div class="placement-colour-options">' + colours.map(colour => {
        const label = colour ? colour.toUpperCase() : "Default";
        return '<button type="button" class="button small placement-colour-choice" data-action="placement-pipe-colour" data-colour="' +
          html(colour) + '" aria-pressed="' + (colour === placementPipeColour) + '">' + colourSwatch(colour) + html(label) + "</button>";
      }).join("") + "</div></section>";
  }

  function choosePlacementPipeColour(colour) {
    if (colour === placementPipeColour || (colour && !M.isPipeColour(colour))) return;
    placementPipeColour = colour;
    renderInspector();
    refreshPreview();
    $('.placement-colour-choice[aria-pressed="true"]')?.focus({ preventScroll: true });
  }

  function commonPipeColour(ids) {
    const colours = ids.map(id => scene.items.get(id).part.colour?.toLowerCase() || "");
    return colours.every(colour => colour === colours[0]) ? colours[0] : null;
  }

  function fittingPipeChoices(ids) {
    if (ids.length !== 2) return null;
    const [first, second] = ids.map(id => scene.items.get(id));
    if (first?.part.kind !== "fitting" || second?.part.kind !== "fitting") return null;
    const open = item => item.ports.filter(port => targetPort(port.key));
    const targets = open(second);
    const stocks = [...scene.maps.pipes.values()].sort((a, b) => a.stock - b.stock);
    const choices = [];
    let aligned = false;
    for (const start of open(first)) {
      for (const end of targets) {
        const lengths = M.fittingPipeLengths(start, end);
        if (!lengths) continue;
        aligned = true;
        const pipes = stocks.filter(pipe => pipe.diameter === start.diameter && pipe.stock >= lengths.cut);
        if (pipes.length) choices.push({ start, end, pipes, ...lengths });
      }
    }
    return { choices, aligned };
  }

  function showFitPipe() {
    const fits = fittingPipeChoices(partSelection())?.choices;
    if (!fits?.length) return;
    const mount = port => ({ partId: port.item.part.id, portId: port.id });
    showSmall("Fit pipe",
      field("Sockets", '<select id="fit-pipe-sockets" autofocus>' + fits.map((fit, index) =>
        option(String(index), portName(fit.start) + " ↔ " + portName(fit.end))).join("") + "</select>") +
      field("Pipe stock", '<select id="fit-pipe-stock"></select>') +
      field("Layer", '<select id="fit-pipe-layer">' + layerChoices(placementLayer(), true) + "</select>") +
      '<div id="fit-pipe-lengths" aria-live="polite"></div>',
      "Fit pipe", () => {
        const fit = fits[Number($("#fit-pipe-sockets").value)];
        const part = {
          id: M.id(), kind: "pipe", entityId: $("#fit-pipe-stock").value, direction: M.ORIGIN_DIRECTION, roll: 0,
          layerId: $("#fit-pipe-layer").value, mount: mount(fit.start), endMount: mount(fit.end),
          ...(placementPipeColour ? { colour: placementPipeColour } : {}),
        };
        const next = { ...project, layout: { ...project.layout, parts: [...project.layout.parts, part] } };
        const candidate = M.resolve(next, scene.maps);
        const pipe = candidate.items.get(part.id);
        replace(next, () => {
          selectedParts.clear();
          selected = part.id;
          activeTarget = null;
          inspector = "selection";
        }, candidate);
        toast("Fitted " + pipe.label + " · " + M.mm(pipe.cut) + " cut.");
      });
    const sockets = $("#fit-pipe-sockets");
    const update = () => {
      const fit = fits[Number(sockets.value)];
      $("#fit-pipe-stock").innerHTML = fit.pipes.map(pipe =>
        option(pipe.id, pipe.name + " · " + M.mm(pipe.stock) + " stock")).join("");
      $("#fit-pipe-lengths").innerHTML = props([["Exposed length", M.mm(fit.span)], ["Cut length", M.mm(fit.cut)]]);
    };
    sockets.addEventListener("change", update);
    update();
  }

  function renderPartBatch() {
    const ids = partSelection();
    const pipes = pipeSelection();
    const fit = fittingPipeChoices(ids);
    const layerIds = new Set(ids.map(id => scene.items.get(id).layerId));
    const layer = layerIds.size === 1 ? [...layerIds][0] : "";
    const colour = pipes.length ? commonPipeColour(pipes) : null;
    return '<div class="inspector-card part-batch"><h3>' + html(selectionLabel(ids)) + "</h3>" +
      layerField(layer, 'data-part-layer') + (pipes.length ?
        '<div class="pipe-colour-control">' + colourSwatch(colour) +
        action("pipe-colour", pipes.length === ids.length ? "Change colour" : "Change pipe colour", "", "small", 'aria-haspopup="dialog"') +
        (colour === null ? '<span class="note">Mixed colours</span>' : "") + "</div>" : "") +
      (fit ? '<div class="fit-pipe-control">' +
        action("fit-pipe", "Fit pipe", "pipe", "small", fit.choices.length ? 'aria-haspopup="dialog"' : "disabled") +
        (fit.choices.length ? "" : '<p class="note warning">' + (fit.aligned ?
          "No matching pipe stock covers the cut length." : "Requires open sockets of the same diameter facing each other on one axis.") + "</p>") +
        "</div>" : "") + "</div>";
  }

  function pipeColourPalette() {
    const digits = [...M.COLOUR_DIGITS];
    const colours = Array.from({ length: 6 }, () => []);
    for (const [red, r] of digits.entries()) {
      for (const [green, g] of digits.entries()) {
        for (const [blue, b] of digits.entries()) {
          const maximum = Math.max(red, green, blue);
          const minimum = Math.min(red, green, blue);
          const chroma = maximum - minimum;
          const hue = !chroma ? red : maximum === red ? ((green - blue) / chroma + 6) % 6 :
            maximum === green ? (blue - red) / chroma + 2 : (red - green) / chroma + 4;
          colours[Math.floor(hue)].push({ hex: "#" + r + g + b, chroma, minimum, hue });
        }
      }
    }
    // The outer ring runs back toward its vertex. End it on the pure corner hue.
    for (const sector of colours) sector.sort((a, b) =>
      a.chroma - b.chroma || a.minimum - b.minimum || (a.chroma === 5 ? b.hue - a.hue : a.hue - b.hue));
    const rays = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
    const cells = [{ q: 0, r: 0, hex: "" }];
    for (let ring = 1; ring <= 8; ring++) {
      for (const [sector, start] of rays.entries()) {
        const end = rays[(sector + 1) % rays.length];
        for (let index = 0; index < ring; index++) {
          // Snake between rings so a hue run stays adjacent even when it crosses a row.
          const offset = ring % 2 ? index : ring - 1 - index;
          const [q, r] = start.map((value, axis) => (ring - offset) * value + offset * end[axis]);
          const { hex } = colours[sector][ring * (ring - 1) / 2 + index];
          cells.push({ q, r, hex });
        }
      }
    }
    return cells;
  }

  function showPipeColour() {
    const ids = pipeSelection();
    if (!ids.length) return;
    const selectedIds = new Set(ids);
    const current = commonPipeColour(ids);
    const swatches = pipeColourPalette().map(({ q, r, hex }) => {
      const name = hex ? hex.toUpperCase() : "Default pipe colour";
      return '<button type="button" class="colour-cell" data-action="choose-pipe-colour" data-colour="' + hex +
        '" data-colour-q="' + q + '" data-colour-r="' + r + '" aria-pressed="' + (hex === current) +
        '" aria-label="' + name + '" title="' + name + '" tabindex="' + (hex === (current ?? "") ? 0 : -1) +
        '" style="--swatch-x:' + (100 * (8.5 + q + r / 2) / 17) + '%;--swatch-y:' + (100 * (13 + 1.5 * r) / 26) + "%;" +
        (hex ? "--cell-colour:" + hex : "") + '"></button>';
    }).join("");
    const title = ids.length > 1 ? "Colour for " + plural(ids.length, "pipe") : "Pipe colour";
    showSmall(title, '<div id="pipe-colour-grid" class="pipe-colour-grid" role="group" aria-label="216 pipe colours">' +
      swatches + '</div><div class="pipe-colour-control"><span id="colour-preview">' + colourSwatch(current) + "</span>" +
      field("Hex colour", textInput("pipe-colour-value", current ?? "", 4, 'id="pipe-colour-value" placeholder="#36C" spellcheck="false"' +
        (current === null ? " data-colour-mixed" : ""))) +
      "</div>", "Apply colour", form => {
      const input = form.elements.namedItem("pipe-colour-value");
      if (input.hasAttribute("data-colour-mixed")) throw new Error("Choose a colour or select the centre swatch for Default.");
      const colour = input.value.trim().toLowerCase();
      if (colour && !M.isPipeColour(colour)) throw new Error("Use #RGB with digits 0, 3, 6, 9, C or F.");
      if (colour === current) return;
      mutate(next => {
        for (const part of next.layout.parts) {
          if (!selectedIds.has(part.id)) continue;
          if (colour) part.colour = colour;
          else delete part.colour;
        }
      });
    });
  }

  function syncPipeColour(value) {
    $("#pipe-colour-value").removeAttribute("data-colour-mixed");
    const colour = value.trim().toLowerCase();
    const valid = M.isPipeColour(colour);
    $("#colour-preview").innerHTML = colourSwatch(valid ? colour : "");
    for (const cell of $("#pipe-colour-grid").querySelectorAll(".colour-cell")) {
      const active = cell.dataset.colour === colour;
      cell.setAttribute("aria-pressed", String(active));
      cell.tabIndex = active || (!valid && !cell.dataset.colour) ? 0 : -1;
    }
  }

  function shortcutButton(entry) {
    return '<button type="button" class="keycap shortcut-binding" data-action="shortcut-bind" data-id="' + entry.id +
      '" aria-label="Assign shortcut for ' + html(entry.label) + '" aria-pressed="false">' + html(Keys.format(bindings[entry.id])) + "</button>";
  }

  function openShortcuts() {
    assigningKey = null;
    shortcutFeedback("");
    const [free, ...groups] = Keys.groups;
    const axes = ["X", "Y", "Z"].map((axis, i) => '<tr><th scope="row" class="shortcut-axis-' + i + '">' + axis + "</th><td>" +
      shortcutButton(free.entries[i * 2]) + "</td><td>" + shortcutButton(free.entries[i * 2 + 1]) + "</td></tr>");
    const sections = groups.map(group => '<details class="catalog-disclosure shortcut-section"><summary><strong>' + html(group.label) +
      "</strong>" + icon("chevron") + '</summary><div class="shortcut-rows">' +
      group.entries.map(entry => '<div class="shortcut-row"><span>' + html(entry.label) + "</span>" + shortcutButton(entry) + "</div>").join("") +
      "</div></details>");
    const stepToggle = Keys.byId.get("toggle-step");
    $("#shortcuts-body").innerHTML = '<section class="shortcut-free"><h3>Free placement</h3><p class="note">Fine movement uses 1 mm steps. Coarse movement uses 10 mm steps. Keep focus outside input fields.</p>' +
      '<table class="shortcut-axes"><thead><tr><th scope="col">Axis</th><th scope="col">Increase</th><th scope="col">Decrease</th></tr></thead><tbody>' +
      axes.join("") + '</tbody></table><div class="shortcut-row"><span>' + html(stepToggle.label) + "</span>" + shortcutButton(stepToggle) +
      "</div></section>" + sections.join("") +
      '<details class="catalog-disclosure shortcut-section"><summary><strong>Mouse and touch</strong>' + icon("chevron") +
      '</summary><dl class="shortcut-rows shortcut-gestures"><div class="shortcut-row"><dt>Orbit</dt><dd>Drag</dd></div>' +
      '<div class="shortcut-row"><dt>Pan</dt><dd>Shift + drag</dd></div><div class="shortcut-row"><dt>Zoom</dt><dd>Scroll or pinch</dd></div></dl></details>';
    shortcutsDialog.showModal();
  }

  function shortcutFeedback(message, warning = false) {
    const feedback = $("#shortcut-feedback");
    feedback.textContent = message;
    feedback.hidden = !message;
    feedback.classList.toggle("warning", warning);
  }

  function refreshShortcutButtons() {
    for (const button of shortcutsDialog.querySelectorAll('[data-action="shortcut-bind"]')) {
      const active = button.dataset.id === assigningKey;
      button.setAttribute("aria-pressed", String(active));
      button.textContent = active ? "Press a key" : Keys.format(bindings[button.dataset.id]);
    }
  }

  function updateShortcutHints() {
    const hint = $("#shortcuts-key");
    hint.textContent = bindings.shortcuts ? Keys.format(bindings.shortcuts) : "";
    hint.hidden = !bindings.shortcuts;
    for (const [action, ids] of [["undo", ["undo"]], ["redo", ["redo", "redo-alt"]], ["fit", ["fit"]]]) {
      const button = $('[data-action="' + action + '"]');
      const keys = ids.map(id => bindings[id]).filter(Boolean).map(Keys.format);
      const label = button.getAttribute("aria-label");
      button.title = keys.length ? label + " (" + keys.join(" / ") + ")" : label;
    }
  }

  function persistShortcuts() {
    assigningKey = null;
    refreshShortcutButtons();
    updateShortcutHints();
    try {
      localStorage.setItem(KEY_STORAGE, JSON.stringify(bindings));
      return true;
    } catch {
      return false;
    }
  }

  function saveShortcuts(message) {
    if (persistShortcuts()) shortcutFeedback(message);
    else shortcutFeedback(message + " This change is available for the current tab.", true);
    if (linkedFile) queueProjectFileSave();
  }

  function beginShortcutAssignment(id) {
    assigningKey = id;
    refreshShortcutButtons();
    shortcutFeedback("Press a key. Use Esc to cancel or Backspace to clear the assignment.");
  }

  function captureShortcut(event) {
    if (!assigningKey) return;
    if (event.key === "Tab") {
      assigningKey = null;
      refreshShortcutButtons();
      shortcutFeedback("");
      return;
    }
    const pressed = Keys.fromEvent(event);
    if (!pressed) return;
    event.preventDefault();
    if (event.repeat) return;
    if (pressed === "Escape") {
      assigningKey = null;
      refreshShortcutButtons();
      shortcutFeedback("Assignment canceled.");
      return;
    }
    const binding = pressed === "Backspace" ? null : pressed;
    const conflict = Keys.conflict(bindings, assigningKey, binding);
    if (conflict) {
      shortcutFeedback(Keys.format(binding) + " is already assigned to " + conflict.label + " in " + conflict.group + ".", true);
      return;
    }
    const entry = Keys.byId.get(assigningKey);
    bindings[entry.id] = binding;
    saveShortcuts(binding ? entry.label + " uses " + Keys.format(binding) + "." : entry.label + " is unassigned.");
  }

  function updateLengths(input, commit) {
    const item = scene.items.get(selected);
    if (!item || item.part.kind !== "pipe") return;
    try {
      const mode = input.dataset.editLength;
      const value = input.value === "" ? NaN : Number(input.value);
      const next = M.clone(project);
      next.layout.parts.find(part => part.id === item.part.id).length = { mode, value };
      const candidate = M.resolve(next, scene.maps);
      if (commit) replace(next, null, candidate, true);
      const updated = candidate.items.get(selected);
      for (const field of $("#inspector-body").querySelectorAll("[data-edit-length]")) {
        if (commit || field !== input) field.value = updated[field.dataset.editLength];
      }
      $("#pipe-fitting-measurement").innerHTML = pipeFittingMeasurement(updated, candidate.links);
      $("#selection-error").hidden = true;
    } catch (error) {
      for (const field of $("#inspector-body").querySelectorAll("[data-edit-length]")) {
        if (commit || field !== input) field.value = commit ? item[field.dataset.editLength] : "";
      }
      $("#pipe-fitting-measurement").innerHTML = pipeFittingMeasurement(item);
      const warning = $("#selection-error");
      warning.hidden = false;
      warning.textContent = errorText(error);
    }
  }

  function setFittingRoll(context, roll) {
    if (context === "draft" && draft?.kind === "fitting") {
      draft.roll = roll;
      render();
      return;
    }
    const item = scene.items.get(selected);
    if (item?.part.kind !== "fitting" || item.part.roll === roll) return;
    try {
      const next = projectWithRoll(item.part.id, roll);
      replace(next, null, M.resolve(next, scene.maps));
    } catch (error) {
      toast(errorText(error), "error");
    }
  }

  function turnFitting(context, delta) {
    let current;
    let rolls;
    if (context === "draft" && draft?.kind === "fitting") {
      const choice = draftFittingChoices().find(group => group.inlet === draft.inlet);
      rolls = choice?.rolls || [];
      current = draft.roll;
    } else {
      const item = scene.items.get(selected);
      if (item?.part.kind !== "fitting") return;
      rolls = placedFittingRolls(item);
      current = item.part.roll;
    }
    if (rolls.length < 2) return;
    const index = (rolls.indexOf(current) + delta + rolls.length) % rolls.length;
    setFittingRoll(context, rolls[index]);
  }

  function setDirection(direction) {
    if (!draft || draft.target !== M.ORIGIN.key) return;
    draft.direction = direction;
    render();
  }

  function removePart() {
    if (!selected || selectedParts.size > 1) return;
    const item = scene.items.get(selected);
    const partId = item.part.id;
    const directions = item.ports.flatMap(port => {
      const linked = scene.links.get(port.key);
      if (!linked?.item) return [];
      const axis = M.DIRECTION[directionAt(port)]?.label;
      return [[port.id, [port.name, axis, "Toward " + linked.item.label].filter(Boolean).join(" · ")]];
    });
    showSmall("Remove " + item.label + " · " + item.entity.name,
      (directions.length ? field("Removal direction", '<select name="remove-direction" aria-describedby="remove-summary" autofocus>' +
        options([["", "This part only"], ...directions], "") + "</select>") : "") +
      '<p id="remove-summary" class="note warning" aria-live="polite"></p>',
      "Remove", form => {
        const removed = M.removalIds(scene, partId, form.elements.namedItem("remove-direction")?.value);
        const next = M.removeParts(project, scene, removed);
        const mount = item.part.mount;
        replace(next, () => {
          activeTarget = mount ? M.mountKey(mount) : M.ORIGIN.key;
          selected = mount?.partId && visiblePart(mount.partId) ? mount.partId : null;
          const anchor = scene.anchors.get(mount?.anchorId);
          anchorDraft = anchor ? M.clone(anchor.definition) : null;
          anchorExpanded = anchor ? mount.portId : null;
          draft = null;
          transformDraft = null;
          selectedParts.clear();
        }, M.resolve(next, scene.maps));
        toast("Removed " + plural(removed.size, "part") + ".");
      }, true);

    const direction = smallDialog.querySelector('[name="remove-direction"]');
    const summarize = () => {
      const removed = M.removalIds(scene, partId, direction?.value);
      const attachments = project.layout.attachments.filter(attachment => removed.has(attachment.partId)).length;
      const hidden = [...removed].filter(id => !visiblePart(id)).length;
      $("#remove-summary").textContent = "Removes " + plural(removed.size, "part") +
        (hidden ? " (" + hidden + " on hidden layers)" : "") +
        (attachments ? " and " + plural(attachments, "installed attachment") : "") + ". Undo restores the removal.";
    };
    direction?.addEventListener("change", summarize);
    summarize();
  }

  function resetLayout(next, nextScene = M.resolve(next), file = null) {
    layoutSession++;
    recoveredDraft = null;
    const resetSelection = () => {
      selected = next.layout.parts[0]?.id || null;
      selectedParts.clear();
      activeTarget = null;
      draft = null;
      anchorDraft = null;
      transformDraft = null;
      placementPipeColour = "";
      inspector = "selection";
      viewport.needsFit = true;
    };
    if (file) {
      linkedFile = file;
      rememberProjectFile(file);
      undoHistory.length = 0;
      redoHistory.length = 0;
      project = next;
      scene = nextScene;
      resetSelection();
      reconcile();
      render();
      return;
    }
    if (linkedFile) {
      linkedFile = null;
      rememberProjectFile(null);
    }
    replace(next, resetSelection, nextScene);
  }

  function newProject() {
    showSmall("New layout", field("Project name", textInput("project-title", "Untitled layout", 90, "required autofocus")) +
      (scene.items.size || scene.anchors.size ? '<p class="note">Keeps your catalog. Export your current project to retain a separate copy, or use Undo to return to it.</p>' : ""),
      "Create layout", form => resetLayout(M.blankProject(form.elements.namedItem("project-title").value.trim(), project.schema)));
  }

  function renameProject() {
    showSmall("Rename layout", field("Project name", textInput("project-title", project.name, 90, "required autofocus")),
      "Save name", form => {
        const name = form.elements.namedItem("project-title").value.trim();
        mutate(next => { next.name = name; });
      });
  }

  function openExample() {
    const replaceWithExample = () => resetLayout(M.exampleProject());
    if (scene.items.size || scene.anchors.size) showSmall("Open example layout", '<p>The example includes its own catalog. Use Undo to return to your current project.</p>',
      "Open example", replaceWithExample);
    else replaceWithExample();
  }

  function parseProjectFile(contents) {
    const value = M.readProject(JSON.parse(contents));
    const { shortcuts, ...layoutProject } = value;
    let restoredShortcuts = null;
    if (Object.hasOwn(value, "shortcuts")) {
      if (!shortcuts || typeof shortcuts !== "object" || Array.isArray(shortcuts)) throw new Error("Project shortcuts must be an object.");
      restoredShortcuts = Keys.settings(shortcuts);
    }
    return { layoutProject, restoredShortcuts, checked: M.resolve(layoutProject) };
  }

  function rememberProjectFile(file) {
    recentFile = file ? { handle: file.handle, token: file.token } : null;
    Files.reference(recentFile).catch(() => {});
    try {
      if (file) localStorage.removeItem(FILE_MODE_STORAGE);
    } catch { /* The selected file remains linked in this tab. */ }
  }

  async function readLinkedProject(reference, requestAccess = true, startupProject = null) {
    if (requestAccess && await reference.handle.requestPermission(Files.permission) !== "granted") {
      throw new Error("Allow read and write access to link this project file.");
    }
    await linkedFile?.saving;
    const contents = await Files.readText(await reference.handle.getFile());
    const { layoutProject, checked, restoredShortcuts } = parseProjectFile(contents);
    if (startupProject && (project !== startupProject || fileActionPending || document.querySelector("dialog[open]"))) return false;
    if (restoredShortcuts) {
      bindings = restoredShortcuts;
      persistShortcuts();
    }
    resetLayout(layoutProject, checked, { handle: reference.handle, token: M.id(), contents, pending: null, saving: null, error: "" });
    projectFileDialog.close();
    return true;
  }

  async function useProjectFile(operation) {
    if (fileActionPending) return;
    fileActionPending = true;
    const warning = $("#project-file-error");
    warning.hidden = true;
    try {
      await operation();
    } catch (error) {
      if (error.name !== "AbortError") {
        if (projectFileDialog.open) {
          warning.textContent = errorText(error);
          warning.hidden = false;
        } else toast("Project file: " + errorText(error), "error");
      }
    } finally {
      fileActionPending = false;
    }
  }

  function openProjectFile() {
    if (!Files.supported) { $("#project-file").click(); return; }
    useProjectFile(async () => {
      const handle = await Files.open();
      await readLinkedProject({ handle });
    });
  }

  function exportProject() {
    saveFile({ ...project, shortcuts: bindings }, basename(project.name) + ".projects");
  }

  function saveProjectAs() {
    if (!Files.supported) { exportProject(); return; }
    useProjectFile(async () => {
      const session = layoutSession;
      const previousFile = linkedFile;
      const recovered = recoveredDraft;
      const handle = await Files.saveAs(basename(project.name) + ".projects");
      await previousFile?.saving;
      if (session !== layoutSession) return;
      const contents = projectFileContents();
      const pending = previousFile?.pending;
      await pending?.saved;
      await Files.write(handle, contents, null);
      if (session === layoutSession) {
        for (const draft of [pending?.contents === contents ? pending : null, recovered]) {
          if (!draft) continue;
          if (unprotectedEdits.get(draft.token) === draft) unprotectedEdits.delete(draft.token);
          Files.clearRecovery(draft.token, draft.contents).catch(() => {});
        }
        recoveredDraft = null;
        linkedFile = { handle, token: M.id(), contents, pending: null, saving: null, error: "" };
        rememberProjectFile(linkedFile);
        if (projectFileContents() !== contents) queueProjectFileSave();
        renderSaveStatus();
        projectFileDialog.close();
      }
      toast("Saved " + handle.name + " to your PC.");
    });
  }

  function saveProjectFile() {
    const file = linkedFile;
    if (!file) { saveProjectAs(); return; }
    useProjectFile(async () => {
      if (await file.handle.requestPermission(Files.permission) !== "granted") {
        throw new Error("Allow write access to save to this project file.");
      }
      await file.saving;
      if (linkedFile !== file) return;
      file.error = "";
      queueProjectFileSave();
      await file.saving;
    });
  }

  function continueInBrowser() {
    try { localStorage.setItem(FILE_MODE_STORAGE, "browser"); } catch { /* The editor can still run without browser storage. */ }
    projectFileDialog.close();
  }

  function recoverProjectFile(preferRecent) {
    useProjectFile(async () => {
      const copies = new Map();
      try {
        for (const draft of await Files.recoveries()) copies.set(draft.token, draft);
      } catch (error) {
        if (!unprotectedEdits.size) throw error;
      }
      for (const [token, draft] of unprotectedEdits) copies.set(token, draft);
      const drafts = [...copies.values()].sort((a, b) => b.updatedAt - a.updatedAt);
      if (!drafts.length) { toast("No unsaved PC project edits to recover."); return; }
      const choices = drafts.map(draft => [draft.token, draft.name + " · " + new Date(draft.updatedAt).toLocaleString()]);
      const preferred = preferRecent && drafts.find(draft => draft.token === recentFile?.token);
      const saveAction = Files.supported ? "Save project file" : "Export project";
      showSmall("Recover unsaved edits", field("Recovery copy", '<select name="recovery" autofocus>' +
        options(choices, (preferred || drafts[0]).token) + "</select>") +
        '<p class="note">The recovery copy opens in the editor. Save it to your PC with ' + saveAction + '.</p>', "Recover copy", form => {
        const draft = drafts.find(entry => entry.token === form.elements.namedItem("recovery").value);
        const { layoutProject, checked, restoredShortcuts } = parseProjectFile(draft.contents);
        if (restoredShortcuts) {
          bindings = restoredShortcuts;
          persistShortcuts();
        }
        resetLayout(layoutProject, checked);
        recoveredDraft = draft;
        continueInBrowser();
        toast("Recovered " + draft.name + ".");
      });
    });
  }

  window.addEventListener("beforeunload", event => {
    if (!unprotectedEdits.size) return;
    event.preventDefault();
    event.returnValue = true;
  });

  async function restoreProjectFile() {
    const initialProject = project;
    try {
      recentFile = await Files.reference();
      await migrateFileRecovery(recentFile);
    } catch { /* The file picker can still link a project for this tab. */ }
    if (!Files.supported) {
      for (const action of ["open-project-file", "save-project-file"]) {
        $('#project-menu [data-action="' + action + '"]').hidden = true;
      }
      return;
    }
    try {
      if (localStorage.getItem(FILE_MODE_STORAGE) === "browser") return;
    } catch { /* File access can still work without browser storage. */ }
    let recovery = false;
    try { recovery = !!recentFile && await Files.hasRecovery(recentFile.token); }
    catch { /* Disk access is still available. */ }
    if (fileActionPending || project !== initialProject || document.querySelector("dialog[open]")) return;
    if (recentFile && !recovery) {
      try {
        if (await recentFile.handle.queryPermission(Files.permission) === "granted" && project === initialProject && !fileActionPending) {
          if (await readLinkedProject(recentFile, false, initialProject)) return;
        }
      } catch { /* Offer to reopen the file or choose another one. */ }
    }
    if (fileActionPending || project !== initialProject || document.querySelector("dialog[open]")) return;
    const reopen = projectFileDialog.querySelector('[data-action="reopen-project-file"]');
    if (recentFile) {
      reopen.textContent = "Open " + recentFile.handle.name + " from disk";
      reopen.hidden = false;
    }
    if (recovery) {
      $("#project-file-prompt").textContent = "The browser has a recovery copy with edits that may be newer than the file on your PC.";
      projectFileDialog.querySelector('[data-action="recover-project-file"]').hidden = false;
    }
    projectFileDialog.showModal();
  }

  async function importFile(event, type) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const contents = await Files.readText(file);
      if (type === "project") {
        const { layoutProject, checked, restoredShortcuts } = parseProjectFile(contents);
        const apply = () => {
          resetLayout(layoutProject, checked);
          let message = "Opened " + layoutProject.name + ".";
          if (restoredShortcuts) {
            bindings = restoredShortcuts;
            message += persistShortcuts() ? " Restored keyboard shortcuts." : " Restored keyboard shortcuts for this tab.";
          }
          toast(message);
        };
        const shortcutNotice = restoredShortcuts ? '<p class="note">This file also restores its saved keyboard shortcuts.</p>' : "";
        if (scene.items.size || scene.anchors.size) showSmall("Open imported project", '<p>Open ' + html(layoutProject.name) +
          '? Export the current project to retain a separate copy, or use Undo to return to its layout.</p>' + shortcutNotice, "Open project", apply);
        else apply();
      } else {
        const value = M.readSchema(JSON.parse(contents));
        const apply = () => {
          mutate(next => { next.schema = value; });
          clearCatalogDraft(catalog.id);
          toast("Imported catalog schema.");
        };
        M.resolve({ ...project, schema: value });
        showSmall("Apply imported schema", '<p>This replaces the pipe, fitting, and attachment definitions in this project. Use Undo to restore the current catalog.</p>',
          "Apply schema", apply);
      }
    } catch (error) {
      toast("Import failed. " + errorText(error), "error");
    }
  }

  function clearCatalogDraft(id, resetList = false) {
    const rows = catalogRows();
    const row = rows.find(({ type, entity }) => type === catalog.type && entity.id === id) || rows[0];
    catalog.type = row?.type || (catalog.tab === "pipes" ? "pipes" : "fittings");
    catalog.id = row?.entity.id || null;
    catalog.fresh = null;
    catalog.edited = null;
    catalog.separateSizes = false;
    catalog.error = "";
    renderCatalog(resetList);
  }

  function cancelPlacement() {
    const restoreTransformFocus = !!transformDraft;
    draft = null;
    anchorDraft = null;
    transformDraft = null;
    render();
    if (restoreTransformFocus) $('[data-action="transform"]').focus({ preventScroll: true });
  }

  document.addEventListener("click", event => {
    const menu = $("#project-menu");
    if (!event.target.closest("#project-menu")) menu.open = false;
    const button = event.target.closest("button[data-action]");
    if (!button || button.disabled) return;
    const data = button.dataset;
    if (menu.contains(button)) menu.open = false;
    switch (data.action) {
      case "start": startPlacement(data.kind, data.id); break;
      case "layers": renderLayers(); layersDialog.showModal(); break;
      case "rename-layer": renameLayer(data.id); break;
      case "delete-layer": deleteLayer(data.id); break;
      case "pipe-colour": showPipeColour(); break;
      case "placement-pipe-colour": choosePlacementPipeColour(data.colour); break;
      case "fit-pipe": showFitPipe(); break;
      case "choose-pipe-colour":
        $("#pipe-colour-value").value = data.colour;
        syncPipeColour(data.colour);
        break;
      case "palette":
        palette = data.tab;
        $("#palette-filter").value = "";
        renderPalette();
        break;
      case "select-part": {
        const extend = event.ctrlKey || event.metaKey;
        selectPart(data.id, { extend, keepList: extend });
        break;
      }
      case "select-anchor": selectAnchor(data.id); break;
      case "target":
        chooseTarget(data.target);
        if (button.classList.contains("port-row")) {
          $("#inspector-body").querySelector('.port-row[data-target="' + CSS.escape(data.target) + '"]')?.focus({ preventScroll: true });
        }
        break;
      case "transform": startTransform(); break;
      case "transform-turn":
        transformDraft.rotation = M.rotateStep(transformDraft.rotation, Number(data.axis), Number(data.sign));
        refreshPreview();
        break;
      case "reset-transform":
        transformDraft.rotation = M.IDENTITY_ROTATION;
        setFreePlacementPosition(transformDraft, [0, 0, 0]);
        break;
      case "apply-transform": applyTransform(); break;
      case "place": place(); break;
      case "cancel-placement": cancelPlacement(); break;
      case "new-anchor": startAnchor(); break;
      case "anchor-axis": chooseAnchorAxis(button); break;
      case "save-anchor": saveAnchor(); break;
      case "add-anchor-port": editAnchorPorts(); break;
      case "remove-anchor-port": editAnchorPorts(data.id); break;
      case "remove-anchor": removeAnchor(); break;
      case "direction": setDirection(data.direction); break;
      case "roll": turnFitting(data.context, Number(data.delta)); break;
      case "toggle-layout":
        draft = null;
        anchorDraft = null;
        transformDraft = null;
        inspector = inspector === "layout" ? "selection" : "layout";
        render();
        break;
      case "view": viewport.setView(data.view); break;
      case "projection":
        viewport.perspective = !viewport.perspective;
        button.setAttribute("aria-pressed", String(viewport.perspective));
        button.textContent = viewport.perspective ? "Persp" : "Ortho";
        viewport.queue();
        break;
      case "fit": viewport.fit(); break;
      case "pan":
        viewport.setMode(viewport.mode === "pan" ? "select" : "pan");
        button.setAttribute("aria-pressed", viewport.mode === "pan");
        break;
      case "grid":
        viewport.grid = !viewport.grid;
        button.setAttribute("aria-pressed", viewport.grid);
        viewport.queue();
        break;
      case "ports":
        viewport.markers = !viewport.markers;
        button.setAttribute("aria-pressed", viewport.markers);
        viewport.queue();
        break;
      case "theme":
        setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light", true);
        break;
      case "catalog": openCatalog(); break;
      case "catalog-list": setCatalogListOpen(button.getAttribute("aria-expanded") !== "true"); break;
      case "edit-definition": {
        const item = scene.items.get(selected);
        if (item) openCatalog(item.part.kind + "s", item.entity.id);
        break;
      }
      case "catalog-tab":
        catalog.tab = data.tab;
        clearCatalogDraft(null, true);
        break;
      case "catalog-select": {
        const row = scene.maps.catalogNames.get(M.catalogNameKey(data.name));
        if (!row) break;
        setCatalogListOpen(false);
        catalog.type = row.type;
        clearCatalogDraft(row.entity.id);
        if ($('[data-action="catalog-list"]').offsetWidth) $('[data-action="catalog-list"]').focus({ preventScroll: true });
        break;
      }
      case "catalog-cancel": clearCatalogDraft(catalog.id); break;
      case "catalog-source":
        if (event.detail === 0) changeCatalogSource(button);
        break;
      case "catalog-new": newCatalogEntry("new", data.type || (catalog.tab === "pipes" ? "pipes" : "fittings")); break;
      case "catalog-duplicate": newCatalogEntry("duplicate"); break;
      case "catalog-variant": newCatalogEntry("variant"); break;
      case "catalog-separate-sizes": separateCatalogSizes(); break;
      case "catalog-delete": deleteCatalog(); break;
      case "add-port": modifyPorts("add"); break;
      case "delete-port": modifyPorts("delete", data.port); break;
      case "template-ports": modifyPorts("template"); break;
      case "export-pdf": savePdf(); break;
      case "close-dialog": button.closest("dialog")?.close(); break;
      case "remove-part": removePart(); break;
      case "undo": travel(undoHistory, redoHistory); break;
      case "redo": travel(redoHistory, undoHistory); break;
      case "new-project": newProject(); break;
      case "rename-project": renameProject(); break;
      case "open-example": openExample(); break;
      case "shortcuts": openShortcuts(); break;
      case "shortcut-bind": beginShortcutAssignment(data.id); break;
      case "shortcut-reset":
        bindings = Keys.settings();
        saveShortcuts("Default shortcuts restored.");
        break;
      case "open-project-file": openProjectFile(); break;
      case "reopen-project-file": useProjectFile(() => readLinkedProject(recentFile)); break;
      case "recover-project-file": recoverProjectFile(projectFileDialog.open); break;
      case "continue-browser": continueInBrowser(); break;
      case "save-project-file": saveProjectFile(); break;
      case "save-project-as": saveProjectAs(); break;
      case "export-project": exportProject(); break;
      case "export-schema": saveFile(project.schema, basename(project.name) + ".schema"); break;
      case "import-project": $("#project-file").click(); break;
      case "import-schema": $("#schema-file").click(); break;
    }
  });

  document.addEventListener("submit", event => {
    if (event.target.matches("[data-add-layer]")) {
      event.preventDefault();
      addLayer(event.target);
    } else if (event.target.id === "catalog-form") {
      event.preventDefault();
      saveCatalog();
    } else if (event.target.id === "small-form") {
      event.preventDefault();
      if (!smallSubmit) return;
      try {
        smallSubmit(event.target);
        smallDialog.close();
      } catch (error) {
        const warning = $("#small-error");
        warning.hidden = false;
        warning.textContent = errorText(error);
      }
    }
  });

  document.addEventListener("change", event => {
    const control = event.target;
    if (control.id === "draft-target") chooseTarget(control.value);
    else if (control.matches("[data-placement-layer]") && control.value) {
      const scope = control.closest("dialog") || $("#inspector-body");
      placementLayerId = control.value;
      if (draft) draft.layerId = placementLayerId;
      if (positioningAnchor()) anchorDraft.layerId = placementLayerId;
      render();
      scope.querySelector("[data-placement-layer]")?.focus({ preventScroll: true });
    } else if (control.matches("[data-layer-visible]")) {
      const scope = control.closest("dialog") || $("#inspector-body");
      const id = control.dataset.layerVisible;
      editLayers(layers => { layers.find(layer => layer.id === id).visible = control.checked; });
      scope.querySelector('[data-layer-visible="' + id + '"]')?.focus({ preventScroll: true });
    } else if (control.id === "draft-layer" && draft) {
      draft.layerId = control.value;
      refreshPreview();
    } else if (control.id === "anchor-layer" && anchorDraft) {
      anchorDraft.layerId = control.value;
      refreshPreview();
    } else if (control.matches("[data-part-layer]")) moveSelectedParts(control.value);
    else if (control.id === "draft-direction") setDirection(control.value);
    else if (control.id === "transform-scope" && transformDraft) {
      transformDraft.scope = control.value;
      refreshPreview();
    }
    else if (control.id === "draft-inlet" && draft) {
      draft.inlet = control.value;
      render();
    } else if (control.matches("select[data-roll-context]")) setFittingRoll(control.dataset.rollContext, Number(control.value));
    else if (control.matches("[data-edit-length]")) updateLengths(control, true);
    else if (control.matches("[data-depth-unit]")) changeDepthUnit(control);
    else if (control.matches("[data-reload-port], [data-size-group]") ||
      (control.matches("[data-position-unit]") && catalogDefinition()?.parentId)) updateCatalogPortField(control);
  });

  $("#project-file").addEventListener("change", event => { importFile(event, "project"); });
  $("#schema-file").addEventListener("change", event => { importFile(event, "schema"); });
  $("#palette-filter").addEventListener("input", renderPalette);
  catalogEditor.addEventListener("pointerdown", beginCatalogSourceHold);
  catalogEditor.addEventListener("pointermove", event => {
    if (event.pointerId !== catalogSourceHold?.pointerId) return;
    const { left, right, top, bottom } = catalogSourceHold.button.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) cancelCatalogSourceHold();
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    catalogEditor.addEventListener(type, event => {
      if (event.pointerId === catalogSourceHold?.pointerId) cancelCatalogSourceHold();
    });
  }
  catalogEditor.addEventListener("contextmenu", event => {
    if (event.target.closest("button[data-source-field]")) event.preventDefault();
  });
  catalogEditor.addEventListener("input", event => {
    if (event.target.matches("[data-depth-value]")) refreshDepthPreview(event.target.closest("[data-port]"));
  });
  $("#inspector-body").addEventListener("input", event => {
    if (event.target.matches("[data-draft-length]") && draft) {
      draft.lengthMode = event.target.dataset.draftLength;
      draft.value = event.target.value;
      refreshPreview();
    }
    if (event.target.matches("[data-edit-length]")) updateLengths(event.target, false);
    if (event.target.matches("input[data-placement-axis], input[data-anchor-field]")) {
      const control = event.target;
      if (transformDraft) {
        transformDraft.position[Number(control.dataset.placementAxis)] = control.value === "" ? NaN : Number(control.value);
        refreshPreview();
      } else updateAnchorInput(control);
    }
  });
  smallDialog.addEventListener("input", event => {
    if (event.target.id === "pipe-colour-value") syncPipeColour(event.target.value);
  });
  smallDialog.addEventListener("keydown", event => {
    if (!event.target.matches(".colour-cell")) return;
    const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    const q = Number(event.target.dataset.colourQ) + offset[0];
    const r = Number(event.target.dataset.colourR) + offset[1];
    const neighbour = $("#pipe-colour-grid").querySelector('[data-colour-q="' + q + '"][data-colour-r="' + r + '"]');
    if (neighbour) {
      event.target.tabIndex = -1;
      neighbour.tabIndex = 0;
      neighbour.focus();
    }
  });
  $("#inspector-body").addEventListener("toggle", event => {
    const panel = event.target;
    if (!panel.isConnected || !panel.matches(".anchor-port")) return;
    if (panel.open) anchorExpanded = panel.dataset.anchorPort;
    else if (anchorExpanded === panel.dataset.anchorPort) anchorExpanded = null;
  }, true);

  function shortcutMode() {
    if (anchorDraft || transformDraft) return "free";
    if (draft) return draft.kind + (draft.target === M.ORIGIN.key ? "-origin" : "-connected");
    return selectedParts.size <= 1 && scene.items.get(selected)?.part.kind === "fitting" ? "fitting-selected" : "workspace";
  }

  function runShortcut(entry) {
    switch (entry.command) {
      case "move": nudgePlacement(transformDraft || anchorDraft, entry.axis, entry.delta); break;
      case "toggle-step": togglePlacementStep(); break;
      case "direction": setDirection(entry.value); break;
      case "roll": turnFitting(draft ? "draft" : "selected", entry.value); break;
      case "place":
        if (transformDraft) applyTransform();
        else if (anchorDraft) saveAnchor();
        else place();
        break;
      case "cancel": cancelPlacement(); break;
      case "undo": travel(undoHistory, redoHistory); break;
      case "redo": travel(redoHistory, undoHistory); break;
      case "fit": viewport.fit(); break;
      case "remove": removePart(); break;
      case "shortcuts": openShortcuts(); break;
    }
  }

  function handleShortcut(event) {
    if (event.defaultPrevented || event.isComposing) return;
    if (shortcutsDialog.open) {
      captureShortcut(event);
      return;
    }
    if (document.querySelector("dialog[open]")) return;
    const target = event.target instanceof Element ? event.target : null;
    const typing = target?.closest("input, textarea, select, [contenteditable]");
    if (typing && event.key === "Enter" && target.matches("[data-edit-length], [data-draft-length]")) {
      event.preventDefault();
      if (target.matches("[data-draft-length]")) place();
      else target.blur();
      return;
    }
    const entry = Keys.match(bindings, shortcutMode(), event);
    if (!entry || (typing && !(event.key === "Escape" && entry.command === "cancel"))) return;
    const nativeActivation = (event.key === "Enter" || event.key === " ") && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
    if (nativeActivation && target?.closest("button, summary, a[href]")) return;
    event.preventDefault();
    runShortcut(entry);
  }

  const heldKeys = new Set();
  let tappedShift = false;
  const physicalKey = event => event.code || event.key.toLowerCase();
  document.addEventListener("keydown", event => {
    if (event.key === "Shift") {
      if (!event.repeat) tappedShift = !heldKeys.size && !event.defaultPrevented && Keys.fromEvent(event) === "Shift";
      heldKeys.add(physicalKey(event));
      return;
    }
    heldKeys.add(physicalKey(event));
    tappedShift = false;
    handleShortcut(event);
  });
  document.addEventListener("keyup", event => {
    heldKeys.delete(physicalKey(event));
    if (event.key !== "Shift") return;
    // A Shift chord or gesture should never toggle the movement step on release.
    const alone = tappedShift && !heldKeys.size;
    tappedShift = false;
    if (alone) handleShortcut(event);
  });
  document.addEventListener("pointerdown", () => { tappedShift = false; }, true);
  window.addEventListener("blur", () => {
    tappedShift = false;
    heldKeys.clear();
    cancelCatalogSourceHold();
  });

  catalogDialog.addEventListener("close", cancelCatalogSourceHold);
  smallDialog.addEventListener("close", () => { smallSubmit = null; });
  shortcutsDialog.addEventListener("close", () => { assigningKey = null; });
  projectFileDialog.addEventListener("cancel", event => {
    event.preventDefault();
    continueInBrowser();
  });
  updateShortcutHints();
  if (!loadFailed) persist();
  else storageWorks = false;
  render();
  restoreProjectFile();
  if (loadFailed) toast("The saved project could not be loaded. Open a project file or start a new layout.", "error");
})();
