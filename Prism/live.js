"use strict";
// The five slots belong to a layout. A recipe becomes a normal profile only on first use.
const quickNames = ["Основной", "Арена", "Прибой", "Неон", "Полночь"];
const quickColors = [
  ["#13d9fb", "#9c62ff"],
  ["#ff5124", "#ffc449"],
  ["#00eed5", "#4974fa"],
  ["#ff52bc", "#7031fe"],
  ["#878bff", "#e1ccff"],
];
let slots = [],
  playMode = false,
  choosingCenter = false,
  reactTab = false;
let preview = null,
  previewTimer,
  lastStrip = 0;
const pressed = new Map(),
  seen = new Set();
function factory(index) {
  const p = fresh();
  p.name = quickNames[index];
  p.map = profile().map.slice();
  if (!index) return p;
  const ids = [0, 13, 3, 7, 14];
  p.settings = recipe(board, scenes[ids[index]]);
  const accent = emptyLayer(
    all.length,
    ["", "Навигация", "Прибой", "Горизонт", "Сумерки"][index],
  );
  const reactive = emptyLayer(all.length, "Отклик");
  p.stack = [accent, reactive];
  const rgb = [
    [],
    ["#ffe286", "#ff521c", "#ff1053"],
    ["#a4ffff", "#01f2bf", "#295aff"],
    ["#fd49cc", "#794dff", "#39e6ff"],
    ["#eddbff", "#a390ff", "#5a70ff"],
  ][index];
  p.settings.forEach((s, i) => {
    const edge = board.lamps[i].zone !== "Клавиши";
    Object.assign(s, {
      react: 0,
      level: edge ? 42 : [0, 14, 55, 53, 9][index],
    });
    reactive.pixels[i] = {
      ...defaults,
      fx: 9,
      react: [0, 21, 17, 19, 18][index],
      colors: rgb,
      only: true,
      blend: "screen",
      level: 92,
      decay: [0, 65, 125, 105, 155][index],
    };
  });
  for (const k of board.keys) {
    const code = k.code;
    const match = [
      false,
      /^Key[WASD]$|^Arrow|Shift|Space/.test(code),
      k.y >= 3.9,
      /^F\d|Escape|Enter|Space|Arrow/.test(code),
      /^Key|^Digit/.test(code),
    ][index];
    if (match)
      for (const id of k.ids)
        accent.pixels[id] = {
          ...defaults,
          fx: [0, 12, 29, 5, 8][index],
          react: 0,
          angle: [0, 0, 15, 0, 140][index],
          colors: rgb,
          level: [0, 95, 78, 100, 26][index],
          speed: [0, 31, 23, 32, 8][index],
          blend: "screen",
        };
  }
  return p;
}
function showSlots() {
  $("quick").replaceChildren();
  quickNames.forEach((name, i) => {
    const p = profiles[slots[i]];
    const b = add($("quick"), "button");
    b.classList.toggle("active", slots[i] === current);
    b.title = (p?.name || name) + " · Alt+" + (i + 1);
    add(b, "kbd", String(i + 1));
    const dot = add(b, "i");
    dot.style.background =
      "linear-gradient(130deg," + quickColors[i].join(",") + ")";
    add(b, "span", p?.name || name);
    b.onclick = () => openSlot(i);
  });
}
function openSlot(i) {
  if (drag || testing) return;
  if (!profiles[slots[i]]) {
    const next = factory(i);
    slots[i] = profiles.length;
    profiles.push(next);
  }
  if (current !== slots[i]) switchProfile(slots[i]);
}
function bindMenu() {
  $("bindRows").replaceChildren();
  quickNames.forEach((name, i) => {
    const btn = add($("bindRows"), "button");
    add(btn, "kbd", "Alt + " + (i + 1));
    add(btn, "span", profiles[slots[i]]?.name || name);
    add(btn, "strong", slots[i] === current ? "Назначен" : "Назначить");
    btn.onclick = () => {
      slots = slots.map((n) => (n === current ? null : n));
      slots[i] = current;
      showSlots();
      store();
      $("bindings").close();
    };
  });
  $("bindings").showModal();
}
function updatePlay() {
  $("play").classList.toggle("active", playMode);
  $("play").setAttribute("aria-pressed", playMode);
  $("playInfo").hidden = !playMode;
  $("play").lastChild.nodeValue = playMode ? "Выйти из теста" : "Тест клавиш";
  $("keyTotal").textContent = seen.size + " / " + board.keys.length;
  $("heldTotal").textContent = "Зажато · " + pressed.size;
  $("board").classList.toggle("checking", playMode);
}
function release(code) {
  const event = pressed.get(code);
  if (!event) return;
  event.up = clock;
  pressed.delete(code);
  for (const i of event.ids) leds[i]?.classList.remove("pressed");
  if (playMode) updatePlay();
}
function clearPressed() {
  for (const code of [...pressed.keys()]) release(code);
}
function press(k, code) {
  if (!k || pressed.has(code)) return;
  const event = hit(k.ids, true);
  pressed.set(code, event);
  for (const i of k.ids) {
    leds[i].classList.add("pressed");
    if (playMode) leds[i].classList.add("checked");
  }
  if (playMode) {
    seen.add(k.code);
    updatePlay();
  }
}
function testMode(value) {
  playMode = value;
  clearPressed();
  seen.clear();
  for (const led of leds || []) led.classList.remove("checked");
  updatePlay();
}
function toggleFocus(value) {
  document.body.classList.toggle("focus", value);
  $("focusMode").setAttribute("aria-pressed", value);
  $("focusMode").classList.toggle("active", value);
  $("focusMode").lastChild.nodeValue = value ? "Редактор" : "Фокус";
  if (value) window.scrollTo(0, 0);
}
function centerMode(value) {
  choosingCenter = value;
  $("origin").classList.toggle("active", value);
  $("board").classList.toggle("aiming", value);
  if (value)
    $("hint").textContent =
      "Нажмите на LED, чтобы перенести центр эффекта. Esc — выход.";
}
function livePointer(e) {
  if (testing || e.button !== 0) return false;
  const i = Number(e.target.dataset.id);
  if (choosingCenter) {
    if (board.lamps[i]) {
      const { x, y } = board.lamps[i];
      centerMode(false);
      edit({ center: [x, y] });
    }
    return true;
  }
  if (playMode) {
    const k = board.keys.find((k) => k.ids.includes(i));
    if (k) {
      e.preventDefault();
      $("board").setPointerCapture(e.pointerId);
      press(k, "pointer" + e.pointerId);
    }
    return true;
  }
  return false;
}
function reactChange(s, react) {
  const change = react ? { react } : { react, only: false };
  if (react === 32 && s.react !== react) change.angle = 0;
  if (s.fx === 10 || s.fx === 11) return { ...change, fx: 9, only: !!react };
  return change;
}
function endPreview() {
  clearTimeout(previewTimer);
  preview = null;
  $("audition").classList.remove("trying");
  $("tryName").textContent = "Вывод";
}
function tryMode(b, id, isReaction) {
  b.onpointerenter = (e) => {
    if (e.pointerType === "touch" || drag || testing || paused) return;
    endPreview();
    previewTimer = setTimeout(() => {
      const mask = brushTools.includes(tool) ? all : [...selected];
      const cfg = [];
      for (const i of mask) {
        const s = brushTools.includes(tool) ? brush : source(i);
        const change = isReaction ? reactChange(s, id) : motionChange(id);
        cfg[i] = $("ontoLayer").checked
          ? previewLayer(id, isReaction, i)
          : brushTools.includes(tool)
            ? prepare({ ...s, ...change })
            : composeAt(i, applyEdit(i, change), tool === "base");
      }
      const origin =
        mask.length === all.length
          ? board.keys.find((k) => k.code === "KeyG").ids[0]
          : mask[0];
      const { x, y } = board.lamps[origin];
      preview = {
        cfg,
        origin,
        partner:
          isReaction && pairedEffect(id) ? demoPartner(origin, mask) : null,
        x,
        y,
        mask: mask.length === all.length ? null : mask,
        start: clock,
        example: isReaction || id === 10 || id === 11,
        hold: isReaction && id >= 31,
      };
      $("tryName").textContent =
        "Проба · " + (isReaction ? reactions[id] : fxName(id));
      $("audition").classList.add("trying");
    }, 170);
  };
  b.onpointerleave = endPreview;
  b.onpointerdown = endPreview;
}
function updateStrip(now) {
  if (now - lastStrip < 75) return;
  lastStrip = now;
  const row = board.keys.filter(
    (k) => k.y === board.keys.find((k) => k.code === "KeyG").y,
  );
  const cells = $("trace").children;
  for (let j = 0; j < cells.length; j++) {
    const i =
      preview?.mask?.[Math.floor((j * preview.mask.length) / cells.length)] ??
      row[Math.floor((j * row.length) / cells.length)].ids[0];
    cells[j].style.background = leds[i].rgb;
  }
}
function tab(value) {
  if (reactTab !== value) resetShelf();
  endPreview();
  reactTab = value;
  $("motionTab").classList.toggle("active", !value);
  $("reactionTab").classList.toggle("active", value);
  $("reactGrid").hidden = $("reactTools").hidden = !value;
  $("effects").hidden = value;
  sync();
}
function syncLive() {
  const s = config();
  $("responseLayer").disabled = profile().stack.length >= limitLayers;
  $("decay").value = s.decay ?? 100;
  $("decayVal").value = (s.decay ?? 100) + "%";
  $("trigger").value = s.trigger || "press";
  $("demo").title =
    s.react >= 31
      ? "Зажмите клавиши в окне редактора для непрерывного движения"
      : "Проверить отклик";
  $("centerReset").hidden = !s.center;
  $("origin").textContent = s.center ? "◎ Свой центр" : "◎ Центр";
  const reaction = [10, 11].includes(s.fx) ? s.fx - 9 : s.react;
  for (const [i, el] of [...$("reactGrid").children].entries())
    el.classList.toggle("active", i + 1 === reaction);
  if (reactTab) $("effectName").textContent = reactions[reaction];
}
function responseLayer() {
  if (profile().stack.length >= limitLayers) return;
  const s = config();
  const react = (s.fx === 10 || s.fx === 11 ? s.fx - 9 : s.react) || 10;
  const layer = emptyLayer(all.length, reactions[react]);
  const colors = s.colors.slice();
  const style = {
    ...s,
    fx: 9,
    react,
    only: true,
    colors,
    blend: "screen",
    level: 85,
    opacity: 100,
    power: s.power || 100,
  };
  for (const i of selected) layer.pixels[i] = style;
  checkpoint();
  profile().stack.push(layer);
  activate(profile().stack.length - 1);
  $("demo").click();
}
function setupLive() {
  $("responseLayer").onclick = responseLayer;
  $("pin").onclick = bindMenu;
  $("resetPins").onclick = () => {
    slots = [0, null, null, null, null];
    store();
    showSlots();
    $("bindings").close();
  };
  $("renameProfile").onclick = () => {
    askName("Имя профиля", profile().name, 50, (name) => {
      profile().name = name;
      for (const s of [...historyStack, ...redoStack]) s.state.name = name;
      $("profile").options[current].textContent = name;
      showSlots();
      store();
    });
  };
  $("focusMode").onclick = () =>
    toggleFocus(!document.body.classList.contains("focus"));
  $("play").onclick = () => {
    if (testing) $("cal").click();
    centerMode(false);
    testMode(!playMode);
    sync();
  };
  $("restart").onclick = () => testMode(true);
  $("origin").onclick = () => {
    if (testing) $("cal").click();
    if (playMode) testMode(false);
    const next = !choosingCenter;
    sync();
    centerMode(next);
  };
  $("centerReset").onclick = () => {
    centerMode(false);
    edit({ center: null });
  };
  $("motionTab").onclick = () => tab(false);
  $("reactionTab").onclick = () => tab(true);
  $("trigger").onchange = (e) => edit({ trigger: e.target.value });
  let adjusting = false;
  $("decay").oninput = (e) => {
    edit({ decay: +e.target.value }, !adjusting);
    adjusting = true;
  };
  $("decay").onchange = () => (adjusting = false);
  for (let i = 0; i < 32; i++) add($("trace"), "i");
  for (const [i, b] of [...$("effects").children].entries())
    tryMode(b, motionIds[i], false);
  for (let i = 1; i < reactions.length; i++) {
    const btn = add($("reactGrid"), "button");
    effectTile(btn, i, reactions[i], true);
    tryMode(btn, i, true);
    btn.onclick = (event) => {
      if (wantsLayer(event)) addEffectLayer(i, true);
      else {
        edit(reactChange(config(), i));
        $("demo").click();
      }
    };
  }
  window.addEventListener("keyup", (e) => release(e.code));
  for (const type of ["pointerup", "pointercancel"])
    window.addEventListener(type, (e) => release("pointer" + e.pointerId));
  window.addEventListener("blur", () => {
    endPreview();
    clearPressed();
  });
}
