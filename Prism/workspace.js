"use strict";
let toastTimer,
  clipboard = [];
function notifyUser(text) {
  clearTimeout(toastTimer);
  $("toast").textContent = text;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 3300);
}
function copyKeys() {
  clipboard = [...selected].map((i) =>
    structuredClone(
      tool === "base" ? profile().settings[i] : activeLayer().pixels[i],
    ),
  );
  $("pasteKeys").disabled = false;
  notifyUser(
    "Скопировано LED · " + clipboard.length + "  /  Ctrl+V для вставки",
  );
}
function applyPixels(ids, styles) {
  if (locked()) return;
  checkpoint();
  const groups = new Map();
  ids.forEach((id, j) => {
    const s = styles[j % styles.length];
    if (isRoute(s?.fx)) {
      if (!groups.has(s.routeId)) groups.set(s.routeId, crypto.randomUUID());
      setPaint(id, { ...s, routeId: groups.get(s.routeId) });
    } else setPaint(id, s);
  });
  tool = "select";
  selected = new Set(ids);
  refresh();
}
function pasteKeys() {
  if (!clipboard.length) return notifyUser("Сначала скопируйте клавиши");
  applyPixels([...selected], clipboard);
  notifyUser("Вставлено LED · " + selected.size);
}
function mirrorMap() {
  const rows = new Map();
  for (const i of all) {
    const l = board.lamps[i];
    const key =
      l.zone === "Клавиши"
        ? "row" + l.y
        : l.zone === "Панель"
          ? "panel" + l.y
          : "side";
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(i);
  }
  const mirror = [];
  for (const [key, ids] of rows) {
    if (key === "side") {
      for (const i of ids) {
        const lamp = board.lamps[i];
        const other = ids.filter((j) => board.lamps[j].zone !== lamp.zone);
        mirror[i] =
          other.sort(
            (a, b) =>
              Math.abs(board.lamps[a].y - lamp.y) -
              Math.abs(board.lamps[b].y - lamp.y),
          )[0] ?? i;
      }
    } else {
      ids.sort((a, b) => board.lamps[a].x - board.lamps[b].x);
      ids.forEach((i, j) => (mirror[i] = ids[ids.length - 1 - j]));
    }
  }
  return mirror;
}
function mirrorKeys() {
  const mirror = mirrorMap();
  const styles = [...selected].map((i) => {
    const s = structuredClone(
      tool === "base" ? profile().settings[i] : activeLayer().pixels[i],
    );
    if (s) {
      s.angle = (540 - s.angle) % 360;
      if (s.center) s.center[0] = 16 - s.center[0];
    }
    return s;
  });
  applyPixels(
    [...selected].map((i) => mirror[i]),
    styles,
  );
  notifyUser("Зеркальная копия · " + selected.size + " LED");
}

let pathOriginal = [],
  pathId,
  route = [],
  pathHistory = [],
  pathMode = 0,
  pathStroke = null,
  pathColors = [],
  pathNodes = [],
  pathConfigs = [],
  pathStart = 0,
  pathFrame,
  pathPreviewTime = 0,
  pathPreview = [];
function pathSettings(index) {
  const prior = pathOriginal.includes(route[index])
    ? activeLayer().pixels[route[index]]
    : null;
  return {
    ...defaults,
    level: 100,
    react: 0,
    blend: "screen",
    ...prior,
    fx: effects.length + pathMode,
    phase: index / Math.max(1, route.length),
    routeId: pathId,
    steps: Math.max(2, route.length),
    colors: pathColors,
    speed: +$("pathSpeed").value,
    size: +$("pathSize").value,
    reverse: $("pathReverse").checked,
  };
}
function refreshPath() {
  const len = route.length;
  $("routeSpeed").value = $("pathSpeed").value + "%";
  $("routeSize").value = $("pathSize").value + "%";
  $("routeBoard").classList.toggle("mixed", $("pathMix").checked);
  $("pathColors").style.borderLeft = "6px solid " + pathColors[0];
  $("routeCount").textContent = len + " LED";
  $("pathStatus").textContent =
    len < 2
      ? "Выберите минимум 2 LED"
      : routeEffects[pathMode] +
        " · " +
        board.lamps[route[0]].name +
        " → " +
        board.lamps[route[len - 1]].name;
  $("pathApply").disabled = len < 2;
  $("pathNew").disabled = len < 2 || profile().stack.length >= limitLayers;
  $("pathNew").title =
    profile().stack.length >= limitLayers
      ? "Достигнут лимит слоёв"
      : "Добавить поверх рисунка";
  $("undoPath").disabled = !pathHistory.length;
  Array.from($("routeModes").children).forEach((el, i) =>
    el.classList.toggle("active", pathMode === i),
  );
  pathConfigs = [];
  const nodes = new Map(route.map((id, j) => [id, j]));
  pathPreview = Array.from($("routeModes").children, (button, i) => {
    const base = prepare({
      ...defaults,
      fx: effects.length + i,
      steps: 12,
      colors: pathColors,
      size: +$("pathSize").value,
      reverse: $("pathReverse").checked,
      level: 100,
      react: 0,
    });
    return Array.from(button.querySelectorAll("i"), (el, j) => ({
      el,
      cfg: { ...base, phase: j / 12 },
    }));
  }).flat();
  pathPreviewTime = 0;
  pathNodes.forEach((node, i) => {
    node.classList.toggle("off", !nodes.has(i) && !$("pathMix").checked);
    node.dataset.order = nodes.has(i) ? String(nodes.get(i) + 1) : "";
    node.classList.toggle("head", i === route[0]);
    node.classList.toggle("tail", i === route[len - 1]);
    node.title =
      board.lamps[i].name +
      (nodes.has(i) ? " · " + (nodes.get(i) + 1) + " / " + len : "");
    if (!nodes.has(i)) node.style.setProperty("--rgb", "rgb(0,0,0)");
  });
  route.forEach((i, j) => (pathConfigs[i] = prepare(pathSettings(j))));
}
function renderPath(t) {
  if (!$("routeDialog").open) return;
  const seconds = (t - pathStart) / 1000;
  if (t >= pathPreviewTime) {
    for (const { el, cfg } of pathPreview) {
      const c = color(cfg, board.lamps[0], 0, t / 1000, []);
      el.style.backgroundColor = "rgb(" + c.join(",") + ")";
    }
    pathPreviewTime = t + 75;
  }
  const mixMode = $("pathMix").checked;
  for (const i of mixMode ? all : route) {
    const cfg = pathConfigs[i];
    let rgb = cfg ? color(cfg, board.lamps[i], i, seconds, []) : [0, 0, 0];
    if (mixMode) {
      const base = renderPixel(compiled[i], i);
      rgb = cfg ? composite(base, rgb, cfg.blend, cfg.opacity ?? 100) : base;
      rgb =
        profile().blackout || profile().disabled.includes(board.lamps[i].zone)
          ? [0, 0, 0]
          : rgb.map((v) => Math.round((v * profile().master) / 100));
    }
    pathNodes[i].style.setProperty("--rgb", "rgb(" + rgb.join(",") + ")");
  }
  pathFrame = requestAnimationFrame(renderPath);
}
function changePath(ids, record = true) {
  if (record) {
    pathHistory.push(route.slice());
    if (pathHistory.length > 40) pathHistory.shift();
  }
  route = [...new Set(ids)];
  pathStart = performance.now();
  refreshPath();
}
function drawPath(e) {
  if (!pathStroke || pathStroke.pointer !== e.pointerId) return;
  const dx = e.clientX - pathStroke.x,
    dy = e.clientY - pathStroke.y;
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / pathStroke.pitch));
  const next = new Set(route);
  for (let n = 1; n <= count; n++) {
    const target = document.elementFromPoint(
      pathStroke.x + (dx * n) / count,
      pathStroke.y + (dy * n) / count,
    );
    const i = Number(target?.dataset.id);
    if (!Number.isInteger(i) || target !== pathNodes[i]) continue;
    if (pathStroke.erase) next.delete(i);
    else next.add(i);
  }
  if (route.length !== next.size) {
    changePath(next, !pathStroke.recorded);
    pathStroke.recorded = true;
  }
  pathStroke.x = e.clientX;
  pathStroke.y = e.clientY;
}
function openRoute() {
  if (testing) $("cal").click();
  if (playMode) testMode(false);
  endPreview();
  centerMode(false);
  const root = $("board").cloneNode(true);
  root.id = "routeBoard";
  root.querySelectorAll(".caseDot").forEach((dot) => dot.remove());
  root.removeAttribute("data-mode");
  root.className = "solid";
  $("pathCanvas").replaceChildren(root);
  pathNodes = [];
  for (const node of root.querySelectorAll(".led")) {
    node.className = "led";
    pathNodes[+node.dataset.id] = node;
  }
  for (const caption of root.querySelectorAll(".key span"))
    caption.style.removeProperty("--rgb");
  root.oncontextmenu = (e) => e.preventDefault();
  root.onpointerdown = (e) => {
    if (pathStroke || ![0, 2].includes(e.button)) return;
    e.preventDefault();
    root.setPointerCapture(e.pointerId);
    pathStroke = {
      x: e.clientX,
      y: e.clientY,
      pointer: e.pointerId,
      erase: e.button === 2,
      pitch: Math.max(1, root.clientWidth / 230),
    };
    drawPath(e);
  };
  root.onpointermove = drawPath;
  root.onpointerup = (e) => {
    drawPath(e);
    pathStroke = null;
  };
  root.onlostpointercapture = () => (pathStroke = null);
  const existing = [...selected]
    .map((i) => activeLayer().pixels[i])
    .filter((s) => isRoute(s?.fx));
  const same =
    existing.length && existing.every((s) => s.routeId === existing[0].routeId);
  const previous = same
    ? all.filter((i) => {
        const s = activeLayer().pixels[i];
        return isRoute(s?.fx) && s.routeId === existing[0].routeId;
      })
    : [];
  pathOriginal = previous;
  pathId = crypto.randomUUID();
  const s = previous.length ? activeLayer().pixels[previous[0]] : config();
  pathColors = s.colors.slice();
  pathMode = previous.length ? s.fx - effects.length : 0;
  $("pathMix").checked = false;
  $("pathColors").value = "";
  $("pathSpeed").value = s.speed;
  $("pathSize").value = s.size;
  $("pathReverse").checked = !!s.reverse;
  pathHistory = [];
  $("routeDialog").showModal();
  $("routeDialog").scrollTop = 0;
  const ids = previous.length
    ? previous.sort(
        (a, b) => activeLayer().pixels[a].phase - activeLayer().pixels[b].phase,
      )
    : selected.size === all.length
      ? []
      : [...selected];
  changePath(ids, false);
  pathFrame = requestAnimationFrame(renderPath);
}
function commitRoute(newLayer) {
  if (!newLayer && locked()) return;
  soloLayer = null;
  if (route.length < 2 || (newLayer && profile().stack.length >= limitLayers))
    return;
  checkpoint();
  if (newLayer) {
    profile().stack.push(emptyLayer(all.length, routeEffects[pathMode]));
    profile().active = profile().stack.length - 1;
  }
  if (!newLayer) for (const id of pathOriginal) setPaint(id, null);
  route.forEach((id, j) => setPaint(id, pathSettings(j)));
  selected = new Set(route);
  tool = "select";
  $("routeDialog").close();
  if (paused) $("pause").click();
  refresh();
  notifyUser("Маршрут сохранён · " + route.length + " LED");
}
function setupRoutes() {
  $("routeOpen").onclick = openRoute;
  $("menu").addEventListener("close", () => {
    $("restorePins").checked = false;
  });
  $("routeClose").onclick = () => $("routeDialog").close();
  $("routeDialog").onclose = () => {
    if ($("routeDialog").open) return;
    pathPreview = [];
    cancelAnimationFrame(pathFrame);
    pathStroke = null;
    pathNodes = [];
    pathConfigs = [];
    $("pathCanvas").replaceChildren();
  };
  routeEffects.forEach((name, i) => {
    const b = add($("routeModes"), "button");
    const spark = add(b, "span");
    for (let j = 0; j < 12; j++) {
      add(spark, "i");
    }
    add(b, "strong", name);
    b.onclick = () => {
      pathMode = i;
      refreshPath();
    };
  });
  $("pathColors").add(new Option("Из редактора", ""));
  for (const name in presets) $("pathColors").add(new Option(name, name));
  $("pathColors").onchange = (e) => {
    pathColors = (presets[e.target.value] || config().colors).slice();
    refreshPath();
  };
  for (const id of ["pathSize", "pathSpeed", "pathReverse"])
    $(id).oninput = refreshPath;
  $("snake").onclick = () => changePath(keyPath(board, "snake"));
  $("borderPath").onclick = () => changePath(keyPath(board, "border"));
  $("spiralPath").onclick = () => changePath(keyPath(board, "spiral"));
  $("columnsPath").onclick = () => changePath(keyPath(board, "columns"));
  $("pathMix").onchange = refreshPath;
  $("chosenPath").onclick = () => changePath(selected);
  $("clearPath").onclick = () => changePath([]);
  $("undoPath").onclick = () => {
    if (pathHistory.length) changePath(pathHistory.pop(), false);
  };
  $("pathApply").onclick = () => commitRoute(false);
  $("pathNew").onclick = () => commitRoute(true);
  $("copyKeys").onclick = copyKeys;
  $("pasteKeys").onclick = pasteKeys;
  $("mirrorKeys").onclick = mirrorKeys;
}

const bankName = /^prism\.v1\.(68|79|81)(?:\.([1-9]\d{0,2}))?$/;
const hiveName = /^prism\.hive\.(79|81)$/;
// Keep the logical layout IDs stable in backups. Pre-route editors cannot
// validate these effects, so preserve their last compatible local copy.
const bankStorage = (id) => id.replace(/^prism\.v1\./, "prism.v12.");
function readBank(id) {
  const saved = localStorage.getItem(bankStorage(id));
  if (saved !== null || !bankName.test(id)) return saved;
  const v11 = localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v11."));
  if (v11 !== null) return v11;
  const v10 = localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v10."));
  if (v10 !== null) return v10;
  const v9 = localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v9."));
  if (v9 !== null) return v9;
  const v8 = localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v8."));
  if (v8 !== null) return v8;
  const v7 = localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v7."));
  if (v7 !== null) return v7;
  const v6 = localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v6."));
  if (v6 !== null) return v6;
  const v5 = localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v5."));
  if (v5 !== null) return v5;
  const v4 = localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v4."));
  if (v4 !== null) return v4;
  const v3 = localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v3."));
  if (v3 !== null) return v3;
  const raw =
    localStorage.getItem(id.replace(/^prism\.v1\./, "prism.v2.")) ??
    localStorage.getItem(id);
  if (raw === null) return null;
  const data = JSON.parse(raw);
  for (const p of data.profiles) {
    if (!pictures.some((pic) => pic.name === p.piece)) continue;
    for (const s of p.settings)
      if (s.part === "back" && s.level === 5 && s.fx === 9 && s.react === 0)
        s.level = 0;
  }
  return JSON.stringify(data);
}
function makeBackup() {
  const entries = {};
  for (const storageId of Object.keys(localStorage)) {
    const id = storageId.replace(/^prism\.v(?:[2-9]|10|11|12)\./, "prism.v1.");
    if (
      (bankName.test(id) || hiveName.test(id)) &&
      id !== key() &&
      !Object.hasOwn(entries, id)
    )
      entries[id] = JSON.parse(readBank(id));
  }
  entries[key()] = structuredClone({ profiles, current, slots });
  return { format: "PrismRGB", version: 1, entries };
}
function checkBank(id, bank) {
  const match = bankName.exec(id);
  const invalid = () => {
    throw Error("Некорректная копия профилей");
  };
  if (!match || (match[1] === "68" && match[2])) invalid();
  const n = match[1] === "68" ? 285 : Number(match[1]) + Number(match[2] || 0);
  if (
    n > 640 ||
    !Array.isArray(bank?.profiles) ||
    !Number.isInteger(bank.current) ||
    !bank.profiles[bank.current]
  )
    invalid();
  const list = bank.profiles.map((p) => validate(p, n));
  const pins = bank.slots ?? [0, null, null, null, null];
  if (
    !Array.isArray(pins) ||
    pins.length !== 5 ||
    pins.some((i) => i !== null && (!Number.isInteger(i) || !list[i]))
  )
    invalid();
  return { profiles: list, slots: pins, current: bank.current };
}
function restoreBackup(data, replacePins = false) {
  if (link) throw Error("Сначала отключите USB в редакторе");
  if (
    data?.format !== "PrismRGB" ||
    data.version !== 1 ||
    !data.entries ||
    !Object.keys(data.entries).some((k) => bankName.test(k))
  )
    throw Error("Выберите резервную копию PRISM");
  const changes = new Map();
  let added = 0;
  for (const [id, value] of Object.entries(data.entries)) {
    const old = readBank(id);
    const hive = hiveName.exec(id);
    if (hive) {
      if (shellMap(value).model !== hive[1] || !Array.isArray(value.lamps))
        throw Error("Карта Hive не соответствует раскладке");
      const lamps = value.lamps.map(({ lamp_id, lamp_purposes, x, y }) => ({
        lamp_id,
        lamp_purposes,
        x,
        y,
      }));
      if (old === null) changes.set(id, JSON.stringify({ lamps }));
      continue;
    }
    const incoming = checkBank(id, value);
    const local =
      id === key()
        ? structuredClone({ profiles, current, slots })
        : old === null
          ? null
          : checkBank(id, JSON.parse(old));
    if (!local) {
      added += incoming.profiles.length;
      changes.set(bankStorage(id), JSON.stringify(incoming));
      continue;
    }
    const known = new Map(local.profiles.map((p, i) => [JSON.stringify(p), i]));
    const remap = incoming.profiles.map((p) => {
      const fingerprint = JSON.stringify(p);
      if (known.has(fingerprint)) return known.get(fingerprint);
      const i = local.profiles.push(p) - 1;
      known.set(fingerprint, i);
      added++;
      return i;
    });
    if (replacePins)
      local.slots = incoming.slots.map((i) => (i === null ? null : remap[i]));
    changes.set(bankStorage(id), JSON.stringify(local));
  }
  // Validate every layout before writing. Undo successful writes on quota errors.
  const written = [];
  try {
    for (const [id, value] of changes) {
      const old = localStorage.getItem(id);
      localStorage.setItem(id, value);
      written.push([id, old]);
    }
  } catch {
    for (const [id, old] of written.reverse()) {
      if (old === null) localStorage.removeItem(id);
      else localStorage.setItem(id, old);
    }
    throw Error(
      "Не удалось восстановить копию. Проверьте свободное место в браузере.",
    );
  }
  return added;
}
function setupBackups() {
  $("backup").onclick = () => {
    try {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(makeBackup())], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download =
        "Prism-all-" + new Date().toISOString().slice(0, 10) + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      alert(
        "Не удалось прочитать все профили. Сохраните текущий профиль через «Скачать JSON».",
      );
    }
  };
  $("restoreAll").onclick = () => $("backupFile").click();
  $("backupFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    try {
      if (file.size > 16 * 1024 * 1024)
        throw Error("Размер копии больше 16 МБ");
      const added = restoreBackup(
        JSON.parse(await file.text()),
        $("restorePins").checked,
      );
      $("restorePins").checked = false;
      $("menu").close();
      load();
      notifyUser("Восстановление завершено · Новых профилей " + added);
    } catch (err) {
      alert(err.message);
    }
  };
}
