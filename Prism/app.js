"use strict";
const $ = (id) => document.getElementById(id);
const add = (root, tag, txt = "", cls = "") => {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = txt;
  root.append(el);
  return el;
};
const sliders = {
  level: "Яркость",
  speed: "Скорость",
  size: "Масштаб",
  angle: "Угол",
};
const validHex = (v) => typeof v === "string" && /^#[a-f0-9]{6}$/i.test(v);
let model,
  board,
  profiles,
  current,
  selected,
  leds,
  historyStack,
  compiled,
  drag,
  link,
  testing = false,
  paused = false,
  clock = 0,
  hits = [],
  last = 0;
const profile = () => profiles[current];

let housing = null;
const key = () =>
  "prism.v1." + model + (housing ? "." + housing.lamps.length : "");
$("hive").onclick = () => {
  if (housing) {
    localStorage.removeItem("prism.hive." + model);
    load();
  } else $("cache").click();
};
$("cache").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file || link) return;
  try {
    if (file.size > 1500000) throw Error("Карта слишком большая");
    const raw = JSON.parse(await file.text()),
      map = shellMap(raw);
    if (link) return;
    const lamps = (raw.lamps ?? raw.data.lamps).map(
      ({ lamp_id, lamp_purposes, x, y }) => ({ lamp_id, lamp_purposes, x, y }),
    );
    localStorage.setItem("prism.hive." + map.model, JSON.stringify({ lamps }));
    $("model").value = map.model;
    load();
  } catch (err) {
    message(err.message);
  }
  e.target.value = "";
};
const fresh = () => ({
  name: "Основной",
  background: true,
  stack: [emptyLayer(board.lamps.length, "Слой 1")],
  active: 0,
  master: 100,
  disabled: [],
  settings: board.lamps.map(() => structuredClone(defaults)),
  map: board.lamps.map((_, i) => i),
});
function validate(p, n = board.lamps.length) {
  if (
    !p ||
    (p.piece !== undefined &&
      ![...pictures, ...scenes, ...trails, ...reel].some(
        (item) => item.name === p.piece,
      )) ||
    typeof p.name !== "string" ||
    !p.name.trim() ||
    p.name.length > 50 ||
    !Array.isArray(p.map) ||
    new Set(p.map).size !== n ||
    p.map.length !== n ||
    !p.map.every((i) => Number.isInteger(i) && i >= 0 && i < n) ||
    !Array.isArray(p.settings) ||
    p.settings.length !== n
  )
    throw Error("Проверьте профиль и раскладку");
  for (const s of upgrade(p, n)) {
    const limits = {
      speed: 100,
      level: 100,
      size: 100,
      angle: 360,
      react: reactions.length - 1,
      fx: reelStart + reelEffects.length - 1,
    };
    if (
      !s ||
      (isRoute(s.fx) &&
        (!Number.isFinite(s.phase) ||
          s.phase < 0 ||
          s.phase >= 1 ||
          !Number.isInteger(s.steps) ||
          s.steps < 2 ||
          s.steps > 640 ||
          typeof s.routeId !== "string" ||
          s.routeId.length > 64)) ||
      (s.trigger !== undefined &&
        !["press", "hold", "release"].includes(s.trigger)) ||
      (s.decay !== undefined &&
        (!Number.isInteger(s.decay) || s.decay < 40 || s.decay > 200)) ||
      (s.center != null &&
        (!Array.isArray(s.center) ||
          s.center.length !== 2 ||
          !s.center.every((v) => Number.isFinite(v) && Math.abs(v) < 32))) ||
      (s.reverse !== undefined && typeof s.reverse !== "boolean") ||
      (s.blend !== undefined && !blendModes.includes(s.blend)) ||
      (s.opacity !== undefined &&
        (!Number.isInteger(s.opacity) || s.opacity < 0 || s.opacity > 100)) ||
      (s.trail !== undefined && !percent(s.trail)) ||
      (s.power !== undefined &&
        (!Number.isInteger(s.power) || s.power < 0 || s.power > 100)) ||
      (s.only !== undefined && typeof s.only !== "boolean") ||
      (s.accent != null && !validHex(s.accent)) ||
      !Array.isArray(s.colors) ||
      s.colors.length !== 3 ||
      !s.colors.every(validHex) ||
      !Object.entries(limits).every(
        ([k, max]) => Number.isInteger(s[k]) && s[k] >= 0 && s[k] <= max,
      )
    )
      throw Error("Некорректные параметры");
  }
  return p;
}
function message(t) {
  if ($("trial").open) showTrialMessage(t);
  if(home.open) homeNote(t);
  $("msg").hidden = !t;
  $("msg").textContent = t;
}
let storageBlocked = false;
let lastStoreOK = false;
function store() {
  lastStoreOK = false;
  if (storageBlocked) {
    $("storage").textContent = "Автосохранение отключено · сохраните JSON";
    return;
  }
  try {
    localStorage.setItem(
      bankStorage(key()),
      JSON.stringify({ profiles, current, slots, comparison: comparison || undefined }),
    );
    lastStoreOK = true;
    $("storage").textContent = "Сохранено локально";
    localStorage.setItem("prism.model", model);
  } catch {
    $("storage").textContent = "Нет доступа к памяти · сохраните JSON";
  }
}
function load() {
  resetOutput();
  clearPressed();
  slots = [0, null, null, null, null];
  model = $("model").value;
  board = layout(model);
  hits = [];
  testing = false;
  housing = null;
  if (model !== "68")
    try {
      const raw = localStorage.getItem("prism.hive." + model);
      if (raw) {
        const parsed = shellMap(JSON.parse(raw));
        if (parsed.model === model) {
          housing = parsed;
          board.lamps.push(...housing.lamps);
        }
      }
    } catch {}
  $("hive").hidden = model === "68";
  $("hive").textContent = housing ? "Убрать карту Hive" : "Карта Hive";
  $("tune").hidden = true;
  $("cal").classList.remove("active");
  message(
    model === "68"
      ? ""
      : "Экспериментальная поддержка Centauri80 · проверьте раскладку и порядок LED через калибровку.",
  );
  profiles = [fresh()];
  current = 0;
  readComparison(null);
  try {
    storageBlocked = false;
    const saved =
      readBank(key()) ?? (housing ? extendBank(model, housing.lamps) : null);
    const obj = JSON.parse(saved);
    if (
      saved !== null &&
      (!obj ||
        !Array.isArray(obj.profiles) ||
        !Number.isInteger(obj.current) ||
        !obj.profiles[obj.current])
    )
      throw Error("Некорректная запись");
    if (obj && Number.isInteger(obj.current) && obj.profiles[obj.current]) {
      profiles = obj.profiles.map((p) => validate(p));
      current = obj.current;
      readComparison(obj.comparison);
      if (Array.isArray(obj.slots) && obj.slots.length === 5)
        slots = obj.slots.map((i) =>
          Number.isInteger(i) && profiles[i] ? i : null,
        );
    }
  } catch {
    storageBlocked = true;
    message(
      "Не удалось прочитать локальные настройки. Исходные данные сохранены. Для восстановления откройте «•••».",
    );
  }
  renderBoard();
  switchProfile(current);
}
let tool = "select",
  brush = {
    ...defaults,
    fx: 9,
    react: 0,
    colors: ["#ff3e80", "#774aff", "#00f8ce"],
  },
  redoStack = [];
let demoBrush = null;
const brushTools = ["brush", "erase", "sample", "muteKeys"];
const toolsList = ["select", "box", ...brushTools, "base"];
const source = (i) =>
  tool === "base"
    ? profile().settings[i]
    : (activeLayer().pixels[i] ?? emptyPixel(i));
function emptyPixel(i) {
  // A new layer must not clone the lower layer's mask, blend, route or triggers.
  const base = profile().settings[i];
  if (
    profile().active === 0 &&
    profile().background &&
    base.level > 0 &&
    !base.only &&
    !isRoute(base.fx)
  )
    return base;
  return { ...defaults, fx: 9, react: 0, colors: brush.colors };
}
const config = () =>
  brushTools.includes(tool) ? brush : source(selected.values().next().value);
function refresh() {
  flowFrames = [];
  clearPressed();
  compiled = Array(all.length);
  all.forEach(compile);
  hits = [];
  demoBrush = null;
  select([...selected]);
  store();
  homeSync();
}
function switchProfile(i) {
  home.stamp = null;
  cancelAudition();
  compareBeforeSwitch(i);
  home.inspected=null;
  home.isolate=false;home.selectedResponse=null;resetArea();
  closeZoneFocus();
  beginFade();
  soloLayer = null;
  clipIndex = 0;
  scrub = false;
  clipStart = clock;
  testMode(false);
  centerMode(false);
  current = i;
  tool = "select";
  drag = null;
  historyStack = [];
  redoStack = [];
  $("profile").replaceChildren(
    ...profiles.map((p, j) => {
      const duplicate = profiles
        .slice(0, j)
        .filter((prev) => prev.name === p.name).length;
      return new Option(
        duplicate ? p.name + " · " + (duplicate + 1) : p.name,
        j,
      );
    }),
  );
  $("profile").value = i;
  $("ontoLayer").checked = false;
  showSlots();
  compareAfterSwitch();
  selected = new Set(all);
  refresh();
}
function snapshot() {
  return { state: structuredClone(profile()), tool, ids: [...selected],
    inspected:profile().stack.indexOf(home.inspected),
    area:profile().stack.indexOf(home.area),
    response:profile().stack.indexOf(home.selectedResponse) };
}
function syncHistory() {
  $("undo").disabled = !historyStack.length;
  $("redo").disabled = !redoStack.length;
}
function checkpoint() {
  historyStack.push(snapshot());
  if (historyStack.length > 40) historyStack.shift();
  redoStack = [];
  syncHistory();
}
function restore(from, to) {
  if (!from.length) return;
  to.push(snapshot());
  const entry = from.pop();
  soloLayer = null;
  scrub = false;
  profiles[current] = entry.state;
  home.picking=null;
  home.inspected=profile().stack[entry.inspected]||null;
  home.area=profile().stack[entry.area]||null;
  home.selectedResponse=profile().stack[entry.response]||null;
  tool = entry.tool;
  selected = new Set(entry.ids);
  refresh();
}
$("undo").onclick = () => restore(historyStack, redoStack);
$("redo").onclick = () => restore(redoStack, historyStack);
function applyEdit(i, changes) {
  const s = { ...source(i), ...changes };
  // A reaction added directly to an empty pixel should not paint a permanent base.
  if (
    changes.react &&
    tool !== "base" &&
    !activeLayer().pixels[i] &&
    (!profile().background || profile().active > 0)
  ) {
    s.only = true;
    s.fx = 9;
    s.blend = "screen";
  }
  return s;
}
function edit(changes, record = true) {
  demoBrush = null;
  if (brushTools.includes(tool)) {
    Object.assign(brush, changes);
    tool = "brush";
    sync();
    return;
  }
  if (tool !== "base" && locked()) return;
  if (record) checkpoint();
  if (tool !== "base") ensureLayer();
  for (const i of selected) {
    const s = applyEdit(i, changes);
    if (
      s.part === "back" &&
      s.level === 0 &&
      changes.level === undefined &&
      (changes.colors || changes.fx != null)
    )
      s.level = defaults.level;

    if (tool === "base") profile().settings[i] = s;
    else activeLayer().pixels[i] = s;
    compile(i);
  }
  sync();
  store();
}
function changeTool(id) {
  demoBrush = null;
  if (testing) $("cal").click();
  if (playMode) testMode(false);
  centerMode(false);
  if (id === "base" && solo()) {
    soloLayer = null;
    all.forEach(compile);
  }
  if (id === "base" && !profile().background) {
    checkpoint();
    profile().background = true;
    tool = id;
    selected = new Set(all);
    refresh();
    return;
  }
  tool = id;
  select(id === "base" ? all : [...selected]);
}
function setPaint(i, s) {
  if (!s && !profile().stack.length) return;
  ensureLayer().pixels[i] = s ? structuredClone(s) : null;
  compile(i);
}
function paintSelection(s, painting = false) {
  if (locked()) return;
  checkpoint();
  for (const i of selected) {
    if (painting && mutedKeys.has(i)) setMuted(i, false);
    setPaint(i, s);
  }
  tool = "select";
  select([...selected]);
  store();
}
function syncCanvas() {
  syncHistory();
  for (const t of toolsList) {
    $(t).classList.toggle("active", tool === t);
    $(t).setAttribute("aria-pressed", tool === t);
  }
  $("board").dataset.mode = tool;
  const on = profile().background;
  $("background").textContent = on ? "Вкл" : "Выкл";
  $("background").setAttribute("aria-pressed", on);
  $("background").classList.toggle("active", on);
  $("preset").options[0].textContent = profile().piece || "Пресеты";
  $("fill").disabled = tool === "base";
  $("fill").textContent =
    selected.size === all.length ? "Залить всё" : "Залить · " + selected.size;
  $("selected").textContent =
    tool === "base"
      ? "Фон · все LED"
      : brushTools.includes(tool)
        ? "Мазки · " + activeLayer().pixels.filter(Boolean).length + " LED"
        : selected.size === 1
          ? board.lamps[[...selected][0]].name +
            " · LED " +
            profile().map[[...selected][0]]
          : selected.size + " / " + all.length + " LED";
  $("brushDot").style.background =
    "linear-gradient(120deg," +
    (brush.fx === 9 ? [brush.colors[0], brush.colors[0]] : brush.colors).join(
      ",",
    ) +
    ")";
  $("target").textContent = "Кисть · " + fxName(brush.fx);
  $("hint").textContent = playMode
    ? "Нажимайте клавиши на клавиатуре или на макете. Esc — выход из теста."
    : {
        box: "Потяните рамку по клавишам · Shift добавляет · Alt убирает",
        select:
          "Выделите клавиши и выберите эффект · Shift добавляет · Alt убирает · Shift+Del стирает",
        brush:
          "Shift + мазок рисует градиент · Правая кнопка стирает · Ctrl+Z отменяет мазок",
        erase:
          "Стирает мазок только на текущем слое. Под ним видны остальные слои.",
        muteKeys:
          "Проведите по клавишам, чтобы отключить их на всех слоях. Повторный клик вернёт свет.",
        sample:
          "Нажмите на клавишу, чтобы скопировать в кисть цвет, эффект и отклик.",
        base: "Настройки фона действуют под всеми мазками. Нажмите «Кисть», чтобы рисовать поверх.",
      }[tool];
}
function setupCanvas() {
  for (const t of toolsList) $(t).onclick = () => changeTool(t);
  $("background").onclick = () => {
    checkpoint();
    profile().background = !profile().background;
    if (tool === "base") tool = "select";
    refresh();
  };
  $("clear").onclick = () => {
    if (locked(true)) return;
    if (playMode) testMode(false);
    centerMode(false);
    if (paused) $("pause").click();
    if (testing) $("cal").click();
    checkpoint();
    resetSequence();
    closeZoneFocus();
    profile().stack = [];
    profile().active = -1;
    $("ontoLayer").checked = false;
    profile().offKeys = [];
    profile().disabled = [];
    profile().master = 100;
    delete profile().shell;
    profile().settings = all.map(() => structuredClone(defaults));
    profile().background = false;
    delete profile().piece;
    // The next effect applies to the whole empty canvas, just as on a new profile.
    tool = "select";
    fadeFrom = null;
    if (!$("catalog").hidden) $("catalogClose").click();
    selected = new Set(all);
    refresh();
  };
  $("fill").onclick = () => paintSelection(brush, true);
  for (const hex of [
    "#ff365e",
    "#ff952f",
    "#ffdf4f",
    "#a4ff45",
    "#00efbc",
    "#27beff",
    "#6365ff",
    "#be58ff",
    "#ff78cf",
    "#ffffff",
    "#000000",
  ]) {
    const btn = add($("swatches"), "button");
    btn.style.background = hex;
    btn.title = hex === "#000000" ? "Погасить" : "Цвет " + hex;
    btn.ariaLabel = btn.title;
    btn.onclick = () => {
      const changes = {
        fx: 9,
        colors: [hex, ...config().colors.slice(1)],
        only: false,
        react: 0,
        level: config().level || 85,
        ...(hex === "#000000" ? { opacity: 100, blend: "normal" } : {}),
      };

      edit(changes);
      saveRecent(hex);
      stopIndex = 0;
      syncPicker(config());
    };
  }
  for (const [label, list] of [
    ["Захват RGB", pullScenes],
    ["Из ролика · RGB", firstReel],
    ["Маршруты", trails],
    ["Сцены", scenes],
    ["Рисунки", pictures],
  ]) {
    const group = add($("preset"), "optgroup");
    group.label = label;
    for (const item of list) group.append(new Option(item.name, item.name));
  }
  $("preset").onchange = (e) => {
    const item = [...scenes, ...pictures, ...trails, ...reel].find(
      (p) => p.name === e.target.value,
    );
    if (!item) return;
    if (locked(true)) {
      e.target.value = "";
      return;
    }
    if (testing) $("cal").click();
    checkpoint();
    resetSequence();
    rememberPreset(item.name);
    const settings = recipe(board, item);
    profile().stack = [emptyLayer(all.length, item.name)];
    profile().active = 0;
    profile().disabled = profile().disabled.filter((z) => z !== "Клавиши");
    activeLayer().pixels = settings.map((s) => (s.part === "ink" ? s : null));
    profile().settings = settings.map((s) =>
      s.part === "ink"
        ? { ...s, fx: 9, react: 0, only: false, level: 0, part: "back" }
        : s,
    );
    profile().background = !item.pull;
    profile().piece = item.name;
    tool = "select";
    const ink = all.filter((i) => activeLayer().pixels[i]);
    selected = new Set(ink.length ? ink : all);
    refresh();
    if (item.pull) {
      tab(!!item.react);
      if (item.react) notifyUser("Зажмите одну или две клавиши и отпустите");
    }
    e.target.value = "";
  };
}
let all, groups;
function select(ids) {
  if (!ids.length) return;
  selected = new Set(ids);
  leds.forEach((el, i) =>
    el.classList.toggle(
      "chosen",
      selected.size !== leds.length && selected.has(i),
    ),
  );
  for (const [el, list] of groups)
    el.classList.toggle(
      "active",
      list.length === selected.size && list.every((i) => selected.has(i)),
    );
  sync();
}
function renderBoard() {
  const root = $("board");
  root.replaceChildren();
  leds = [];
  groups = [];
  const made = model === "68",
    width = made ? 17.35 : 18.35,
    height = made ? 6.75 : 7.94,
    offset = made ? 1.38 : 1.3;
  root.style.aspectRatio = width + "/" + height;
  function position(el, x, y, w, h) {
    Object.assign(el.style, {
      left: ((x + 0.675) * 100) / width + "%",
      top: ((y + offset) * 100) / height + "%",
      width: (w * 100) / width + "%",
      height: (h * 100) / height + "%",
    });
  }
  function led(parent, i) {
    const el = add(parent, "div", "", "led");
    el.dataset.id = i;
    leds[i] = el;
    return el;
  }
  for (const k of board.keys) {
    const el = add(root, "div", "", k.label.length > 1 ? "key wide" : "key");
    position(el, keyPosition(k) + 0.044, k.y + 0.045, k.w - 0.088, 0.88);
    k.ids.forEach((id, j) => {
      const part = led(el, id);
      part.style.left = (j * 100) / k.ids.length + "%";
      part.style.width = 100 / k.ids.length + "%";
    });
    k.caption = add(el, "span", k.label);
  }
  board.lamps.forEach((l, i) => {
    if (leds[i]) return;
    const el = led(root, i);
    const w = l.zone === "Панель" ? 0.241 : 0.159,
      h = l.zone === "Панель" ? 0.21 : 0.35;
    position(
      el,
      casePosition(l.x, l.zone, made) - (l.w || w) / 2,
      l.y - (l.h || h) / 2,
      (l.w || w) * (!made && l.zone === "Панель" ? 17 / 16 : 1),
      l.h || h,
    );
  });
  layoutCase(root, position);
  dressBoard(root, position);
  all = leds.map((_, i) => i);
  $("groups").replaceChildren();
  function group(title, list) {
    if (!list.length) return;
    const b = add($("groups"), "button", title);
    groups.push([b, list]);
    b.onclick = () => {
      closeZoneFocus();
      tool = "select";
      select(list);
    };
  }
  group("Всё", all);
  group(
    "Клавиши",
    board.keys.flatMap((k) => k.ids),
  );
  for (const [name, re] of [
    ["WASD", /^Key[WASD]$/],
    ["Стрелки", /^Arrow/],
    ["Пробел", /^Space$/],
    ["F1–12", /^F\d/],
  ]) {
    group(
      name,
      board.keys.filter((k) => re.test(k.code)).flatMap((k) => k.ids),
    );
  }
  if (made)
    for (const z of ["Панель", "Слева", "Справа"])
      group(
        z,
        all.filter((i) => board.lamps[i].zone === z),
      );
  if (!made) mountZoneShortcuts();
  $("count").textContent =
    board.keys.length + " КЛАВИШ · " + all.length + " LED";
  $("probe").max = all.length - 1;
  $("probe").value = 0;
}
function hit(ids, held = false) {
  const l = board.lamps[ids[Math.floor(ids.length / 2)]];
  const event = {
    x: l.x,
    y: l.y,
    time: clock,
    ids,
    up: held ? null : clock + 0.32,
  };
  hits.push(event);
  if (hits.length > 32) {
    const expired = hits.findIndex((h) => h.up != null);
    if (expired >= 0) hits.splice(expired, 1);
  }
  return event;
}
function point(x, y) {
  const id = document.elementFromPoint(x, y)?.dataset.id;
  if (id === undefined) return;
  const i = +id;
  $("where").textContent = board.lamps[i].name + " · LED " + profile().map[i];
  if (!drag || drag.visited.has(i)) return;
  drag.visited.add(i);
  if (testing) {
    if (scanTimer) {
      stopScan();
      drag = null;
      return;
    }
    checkpoint();
    const map = profile().map,
      j = map.indexOf(probe());
    [map[i], map[j]] = [map[j], map[i]];
    select([i]);
    store();
    step(1);
    drag = null;
    return;
  }
  if (drag.mode === "muteKeys") {
    if (!drag.changed) {
      checkpoint();
      drag.muting = !mutedKeys.has(i);
      drag.changed = true;
    }
    setMuted(i, drag.muting);
    return;
  }
  if (drag.mode === "sample") {
    const s = visible(i);
    if (s) {
      brush = structuredClone(s);
      delete brush.part;
      changeTool("brush");
    }
    drag = null;
    return;
  }
  if (drag.mode === "brush" || drag.mode === "erase") {
    if (!drag.changed) checkpoint();
    drag.changed = true;

    if (drag.gradient) {
      paintStroke(drag);
      return;
    }
    for (const id of new Set([i, drag.mirror?.[i] ?? i])) {
      if (drag.mode === "brush" && mutedKeys.has(id)) setMuted(id, false);
      setPaint(id, drag.mode === "brush" ? brush : null);
    }
    return;
  }
  if (drag.remove) drag.set.delete(i);
  else drag.set.add(i);
  select([...drag.set]);
  hit([i]);
}
function movePointer(e) {
  if (!drag) {
    point(e.clientX, e.clientY);
    return;
  }
  if (e.pointerId !== drag.pointer) return;
  if (drag.mode === "box" && !testing) return boxDrag(e);
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / drag.pitch));
  const x = drag.x,
    y = drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  for (let n = 1; n <= steps && drag; n++)
    point(x + (dx * n) / steps, y + (dy * n) / steps);
}
$("board").oncontextmenu = (e) => e.preventDefault();
$("board").onpointerdown = (e) => {
  if (drag || ![0, 2].includes(e.button)) return;
  if (livePointer(e) || playMode || choosingCenter) return;
  if (!testing && e.target.closest(".caseDot")) return;
  closeZoneFocus();
  demoBrush = null;
  e.preventDefault();
  if (tool === "base" && !testing) changeTool("select");
  if (
    !testing &&
    (e.button === 2 || ["brush", "erase"].includes(tool)) &&
    locked()
  )
    return;
  drag = {
    gradient: tool === "brush" && e.button === 0 && e.shiftKey && !testing,
    mirror: $("reflect").classList.contains("active") ? mirrorMap() : null,
    mode: e.button === 2 ? "erase" : tool,
    pointer: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    pitch: Math.max(1, $("board").clientWidth / 230),
    visited: new Set(),
    remove: e.altKey,
    set: new Set(e.shiftKey || e.altKey || e.ctrlKey ? selected : []),
  };
  $("board").setPointerCapture(e.pointerId);
  movePointer(e);
};
$("board").onpointermove = movePointer;
function endStroke(e) {
  if (!drag || (e.pointerId !== undefined && drag.pointer !== e.pointerId))
    return;
  if (e.type === "pointerup") movePointer(e);
  $("marquee").hidden = true;
  if (drag?.changed) {
    sync();
    store();
  }
  drag = null;
}
for (const type of ["pointerup", "pointercancel", "blur"])
  window.addEventListener(type, endStroke);
window.onkeydown = (e) => {
  if ($("trial").open || $("outputDialog").open) return;
  if ($("lab").open || $("studioDialog").open || $("layerDialog").open) return;
  if(home.open) return homeKey(e);
  if (deskShortcut(e)) return;
  if ($("routeDialog").open) {
    if ((e.ctrlKey || e.metaKey) && e.code === "KeyZ") {
      e.preventDefault();
      if (!pathStroke) $("undoPath").click();
    }
    return;
  }
  if (
    e.repeat ||
    $("menu").open ||
    $("bindings").open ||
    e.target.matches(
      "input[type=text],input[type=number],input[type=search],textarea",
    )
  )
    return;
  if (e.code === "Escape") {
    if (choosingCenter) {
      centerMode(false);
      sync();
      return;
    }
    if (playMode) {
      testMode(false);
      sync();
      return;
    }
    if (document.body.classList.contains("focus")) {
      toggleFocus(false);
      return;
    }
  }
  if (e.altKey && !e.ctrlKey && /^Digit[1-5]$/.test(e.code)) {
    e.preventDefault();
    openSlot(Number(e.code.slice(-1)) - 1);
    return;
  }
  if (playMode) {
    const k = board.keys.find((k) => k.code === e.code);
    if (k) {
      e.preventDefault();
      press(k, e.code);
    }
    return;
  }
  if (
    (e.ctrlKey || e.metaKey) &&
    !e.altKey &&
    !drag &&
    !testing &&
    ["KeyC", "KeyV"].includes(e.code)
  ) {
    if (e.code === "KeyC" && window.getSelection()?.toString()) return;
    e.preventDefault();
    if (e.code === "KeyC") copyKeys();
    else pasteKeys();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && ["KeyZ", "KeyY"].includes(e.code)) {
    e.preventDefault();
    $(e.shiftKey || e.code === "KeyY" ? "redo" : "undo").click();
    return;
  }
  if (e.code === "Delete" && e.shiftKey && tool === "select" && !testing) {
    paintSelection(null);
    return;
  }
  if (e.code === "Escape" && tool !== "select") {
    changeTool("select");
    return;
  }
  const key = board.keys.find((k) => k.code === e.code);
  if (key) press(key, e.code);
};
$("demo").onclick = () => {
  if (paused) $("pause").click();
  const gate =
    tool !== "base" && !brushTools.includes(tool)
      ? activeLayer().sourceKeys
      : null;
  if (gate) {
    const keys = demoCodes({ sourceKeys: gate, react: config().react });
    for (const k of keys) hit(k.ids);
    return;
  }
  const key = board.keys.find((k) => k.code === "KeyG");
  const origin =
    tool === "brush" || tool === "base" || selected.size === all.length
      ? key.ids
      : [[...selected][0]];
  if (pairedEffect(config().react)) {
    const other = demoPartner(origin[0], tool === "brush" ? null : selected);
    if (other != null) hit([other]);
  }
  if (tool === "brush") {
    demoBrush = { s: prepare(brush), time: clock };
    hit(key.ids);
  } else
    hit(
      tool === "base" || selected.size === all.length
        ? key.ids
        : [selected.values().next().value],
    );
};
const probe = () =>
  Math.min(all.length - 1, Math.max(0, Math.floor(+$("probe").value) || 0));
function step(n) {
  $("probe").value = (probe() + n + all.length) % all.length;
}
$("probe").onchange = () => step(0);
$("prev").onclick = () => step(-1);
$("next").onclick = () => step(1);
$("cal").onclick = () => {
  if (playMode) testMode(false);
  centerMode(false);
  stopScan();
  testing = !testing;
  if (testing) setupScanZones();
  demoBrush = null;
  $("cal").classList.toggle("active", testing);
  $("tune").hidden = !testing;
};
$("reset").onclick = () => {
  checkpoint();
  profile().map = all.slice();
  select(all);
  store();
};
$("pause").onclick = () => {
  paused = !paused;
  showPause();
  $("pause").ariaLabel = paused ? "Продолжить" : "Пауза";
};
function motionChange(i) {
  return {
    fx: i,
    only: false,
    ...(i >= reelStart ? { colors: fxPalette(i) } : {}),
  };
}
function setupEditor() {
  motionIds.forEach((i) => {
    const name = fxName(i);
    const b = add($("effects"), "button");
    effectTile(b, i, name, false);
    b.onclick = (event) => {
      if (i === 9) stopIndex = 0;
      if (wantsLayer(event)) addEffectLayer(i, false);
      else edit(motionChange(i));
    };
  });
  $("scheme").add(new Option("Своя палитра", ""));
  $("scheme").options[0].disabled = true;
  for (const name in presets) $("scheme").add(new Option(name, name));
  $("scheme").onchange = (e) => {
    edit({ colors: presets[e.target.value] });
    saveRecent(config().colors[stopIndex]);
  };
  reactions.forEach((name, i) => $("react").add(new Option(name, i)));
  $("react").onchange = (e) => {
    const react = +e.target.value;
    edit(reactChange(config(), react));
  };
  $("only").onchange = (e) => {
    const only = e.target.checked;
    const change = { only };
    if (only && !config().react) change.react = 1;
    edit(change);
  };
  $("blend").onchange = (e) => edit({ blend: e.target.value });
  let fading = false;
  $("opacity").oninput = (e) => {
    edit({ opacity: +e.target.value }, !fading);
    fading = true;
  };
  $("opacity").onchange = () => (fading = false);
  $("auto").onclick = () => edit({ accent: null });
  $("accent").onclick = () => {
    if (!brushTools.includes(tool)) checkpoint();
  };
  $("accent").oninput = (e) => edit({ accent: e.target.value }, false);
  let adjusting = false;
  $("power").oninput = (e) => {
    edit({ power: +e.target.value }, !adjusting);
    adjusting = true;
  };
  $("power").onchange = () => (adjusting = false);

  for (let i = 0; i < 3; i++) {
    const root = add($("colors"), "label"),
      picker = add(root, "input"),
      hex = add(root, "input");
    picker.type = "color";
    hex.type = "text";
    hex.maxLength = 7;
    picker.ariaLabel = "Цвет " + (i + 1);
    hex.ariaLabel = "HEX " + (i + 1);
    function set(value, record) {
      if (!validHex(value)) {
        sync();
        return;
      }
      const colors = config().colors.slice();
      colors[i] = value.toLowerCase();
      edit({ colors }, record);
    }
    picker.onclick = () => {
      if (!brushTools.includes(tool)) checkpoint();
    };
    picker.oninput = () => set(picker.value, false);
    hex.onchange = () =>
      set(hex.value.startsWith("#") ? hex.value : "#" + hex.value, true);
    hex.onkeydown = (e) => {
      if (e.key === "Enter") hex.blur();
    };
  }
  for (const [k, name] of Object.entries(sliders)) {
    const label = add($("sliders"), "label", name),
      input = add(label, "input");
    input.type = "range";
    input.max = k === "angle" ? 360 : 100;
    input.id = k;
    add(label, "output");
    let changing = false;
    input.oninput = () => {
      edit({ [k]: +input.value }, !changing);
      changing = true;
    };
    input.onchange = () => (changing = false);
  }
}
function sync() {
  endPreview();
  syncCanvas();
  renderRail();
  syncDesktop();
  syncPro();
  syncFinish();
  syncSelectionBar();
  const s = config();
  const mixed =
    !brushTools.includes(tool) &&
    [...selected].some((i) => source(i).fx !== s.fx);
  $("effectName").textContent = mixed ? "Несколько эффектов" : fxName(s.fx);
  Array.from($("effects").children).forEach((el, i) =>
    el.classList.toggle("active", !mixed && motionIds[i] === s.fx),
  );

  syncLive();
  $("react").value = s.fx === 10 || s.fx === 11 ? s.fx - 9 : s.react;
  $("layers").hidden = tool === "base";
  $("blend").value = activeLayer().blend ?? s.blend ?? "normal";
  $("opacity").value = s.opacity ?? 100;
  $("alpha").value = (s.opacity ?? 100) + "%";
  $("only").checked = !!s.only;
  $("accent").value = s.accent || "#ffffff";
  $("auto").classList.toggle("active", !s.accent);
  $("power").value = s.power ?? 100;
  $("strength").value = (s.power ?? 100) + "%";
  $("scheme").value =
    Object.keys(presets).find((k) => String(presets[k]) === String(s.colors)) ||
    "";
  $("gradient").style.background =
    "linear-gradient(90deg," + s.colors.join(",") + ")";
  Array.from($("colors").children).forEach((el, i) => {
    el.children[0].value = s.colors[i];
    el.children[1].value = s.colors[i].toUpperCase();
  });
  for (const k in sliders) {
    $(k).value = s[k];
    $(k).nextElementSibling.value = s[k] + (k === "angle" ? "°" : "%");
  }
}
$("model").onchange = load;
$("profile").onchange = (e) => switchProfile(+e.target.value);
$("save").onclick = () => {
  askName("Копия профиля", "Профиль " + (profiles.length + 1), 50, (name) => {
    profiles.push({ ...structuredClone(profile()), workbench: false, name });
    switchProfile(profiles.length - 1);
  });
};
$("files").onclick = () => {
  $("del").disabled = profiles.length === 1;
  $("menu").showModal();
};
$("del").onclick = () => {
  if (profiles.length > 1 && confirm("Удалить «" + profile().name + "»?")) {
    slots = slots.map((n) => (n === current ? null : n > current ? n - 1 : n));
    readComparison(null);
    profiles.splice(current, 1);
    switchProfile(0);
    $("menu").close();
  }
};
$("exp").onclick = () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ model, profile: profile() })], {
      type: "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Prism-" + model + "-" + profile().name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
$("imp").onclick = () => $("upload").click();
$("upload").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 1800000) throw Error("Файл слишком большой");
    const data = JSON.parse(await file.text());
    if (data.model !== model) throw Error("Выберите соответствующую раскладку");
    profiles.push({ ...validate(data.profile), workbench: false });
    switchProfile(profiles.length - 1);
    $("menu").close();
  } catch (err) {
    if(home.open) homeNote(err.message);
    else alert(err.message);
  }
  e.target.value = "";
};
async function disconnect(error) {
  if (!link) return;
  stopScan();
  const old = link;
  link = null;
  const secondary = stopPair();
  $("connect").disabled = true;
  try {
    await Promise.all([old.stop(), secondary]);
  } catch {
    error = Error("Не удалось вернуть штатный режим. Переподключите USB.");
  }
  $("status").classList.remove("live");
  $("status").textContent = "Предпросмотр";
  $("connect").textContent = "Подключить USB";
  $("mapOpen").disabled =
    $("hive").disabled =
    $("model").disabled =
    $("connect").disabled =
      false;
  if (error) message(error.message);
}
$("connect").onclick = async () => {
  if (link) return disconnect();
  const approved=home.open && home.confirmed===model;
  home.confirmed=null;
  if (!navigator.hid)
    return message("Откройте файл в настольном Chrome или Edge с WebHID.");
  $("mapOpen").disabled =
    $("hive").disabled =
    $("model").disabled =
    $("connect").disabled =
      true;
  try {
    const devices = await navigator.hid.requestDevice({
      filters: [0x3854, 0x306f].map((vendorId) => ({
        vendorId,
        usagePage: 0xff60,
        usage: 97,
      })),
    });
    if (!devices.length) return;
    const device = devices.find((d) => compatible(d, model)) || devices[0];
    const desc =
      device.productName +
      " · " +
      [device.vendorId, device.productId]
        .map((n) => n.toString(16).padStart(4, "0"))
        .join(":");
    $("info").textContent = desc;
    if (!compatible(device, model))
      throw Error(
        desc + " · Не совпадает модель или формат HID. Запись отключена.",
      );
    if (
      model !== "68" &&
      !approved && !confirm(
        "Экспериментальный USB-режим Centauri80. Порядок LED может отличаться. Начать проверку режима RGB?",
      )
    )
      return;
    link = new RGBLink(device, model, disconnect);
    const opened = link;
    await opened.start(!!housing);
    if (link !== opened) return;
    $("status").classList.add("live");
    $("status").textContent = desc;
    $("connect").textContent = "Отключить";
    message("");
  } catch (e) {
    if (link) await disconnect(e);
    else message(e.message);
  } finally {
    $("mapOpen").disabled = $("hive").disabled = $("model").disabled = !!link;
    $("connect").disabled = false;
  }
};
navigator.hid?.addEventListener("disconnect", (e) => {
  if (pairLink?.device === e.device) stopPair("Вторая клавиатура отключена");
  if (link?.device === e.device) disconnect(Error("Клавиатура отключена"));
});
window.addEventListener("pagehide", () => disconnect());
function frame(now, timer = false) {
  if (!timer) requestAnimationFrame(frame);
  if (now + 1 < nextFrame) return;
  const period = 1000 / quality.refreshRate;
  nextFrame = (now - nextFrame >= period ? now : nextFrame) + period;
  if (!paused) clock += Math.min(0.1, (now - last) / 1000);
  last = now;
  updateOutput(now);
  if ($("trial").open) return renderTrial(now);
  updateSequence(now);
  hits = hits.filter((h) => h.up == null || clock - h.up < 9);
  const previewHits = preview?.example
    ? [
        ...hits,
        {
          x: preview.x,
          y: preview.y,
          ids: [preview.origin],
          time: clock - ((clock - preview.start) % 2),
          up:
            clock -
            ((clock - preview.start) % 2) +
            (preview.hold ? 1.08 : 0.32),
        },
      ]
    : hits;
  if (preview?.partner != null && preview.example) {
    const l = board.lamps[preview.partner];
    previewHits.push({
      ...previewHits.at(-1),
      x: l.x,
      y: l.y,
      ids: [preview.partner],
    });
  }
  if (demoBrush && clock - demoBrush.time > 2.3) demoBrush = null;
  const data = [],
    map = profile().map,
    id = probe();
  for (let i = 0; i < leds.length; i++) {
    const cfg = demoBrush?.s || compiled[i];
    const l = board.lamps[i];
    let rgb = testing
      ? map[i] === id
        ? [200, 200, 200]
        : [0, 0, 0]
      : outputRGB(l, i, cfg, hits);
    if (profile().blackout || mutedKeys.has(i)) rgb = [0, 0, 0];
    if (!testing) rgb = corrected(finalLight(rgb, i, now));
    else lastColors = [];
    data[map[i]] = rgb;
    if (home.open && benchTools.sample && !profile().blackout)
      rgb = auditionPixel(i, rgb);
    // Hover never changes live USB output or the saved profile.
    if (preview?.cfg[i] && !testing && !profile().blackout)
      rgb = corrected(outputRGB(l, i, preview.cfg[i], previewHits));
    const css = "rgb(" + rgb.join(",") + ")";
    if (leds[i].rgb !== css) {
      leds[i].style.setProperty("--rgb", css);
      leds[i].rgb = css;
      leds[i].classList.toggle("off", !rgb.some(Boolean));
    }
  }
  for (const k of board.keys) {
    const col = leds[k.ids[Math.floor(k.ids.length / 2)]].rgb;
    if (k.caption.rgb !== col) {
      k.caption.rgb = col;
      k.caption.parentElement.style.setProperty("--rgb", col);
    }
  }
  renderCasePreview(previewHits);
  if (home.open && home.page === "inspect") updateReadout(data, map);
  updateStrip(now);
  animateTiles(now);
  link?.draw(data);
  drawPair(data, map);
}
document.addEventListener("click", (e) => {
  if (e.detail && e.target.closest("button")) document.activeElement?.blur();
});
setupCanvas();
setupEditor();
setupStudio();
setupConsole();
setupLive();
setupRoutes();
setupBackups();
setupDesktop();
setupPro();
setupFinish();
setupLab();
setupTrial();
setupAtelier();
setupQuality();
setupHome();
setupWorkbench();
setupMix();
setupZones();
try {
  const m = localStorage.getItem("prism.model");
  if (["68", "79", "81"].includes(m)) $("model").value = m;
} catch {}
load();
openPreferredView();
requestAnimationFrame(frame);
