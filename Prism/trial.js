"use strict";

// Only the frame output is shared with the editor. The trial owns its clock,
// key events and settings so a click never changes the open profile or history.
let trial;
function trialTime() {
  return (performance.now() - trial.start) / 1000;
}
function resetTrial() {
  trial.events = [];
  trial.held.clear();
  trial.start = performance.now();
  for (const key of trial.keys.values()) key.classList.remove("down");
}
function trialDown(key, token, demo = false) {
  if (!key || !trial.cfg || trial.held.has(token)) return;
  const lamp = board.lamps[key.ids[Math.floor(key.ids.length / 2)]];
  const time = trialTime();
  const event = {
    x: lamp.x,
    y: lamp.y,
    ids: key.ids,
    time,
    up: demo ? time + 0.68 : null,
    code: key.code,
  };
  trial.events.push(event);
  if (!demo) {
    trial.held.set(token, event);
    trial.keys.get(key.code).classList.add("down");
  }
  if (trial.events.length > 40) {
    const old = trial.events.findIndex((h) => h.up != null && h.up < time);
    if (old >= 0) trial.events.splice(old, 1);
  }
}
function trialUp(token) {
  const event = trial.held.get(token);
  if (!event) return;
  event.up = trialTime();
  trial.held.delete(token);
  if (!Array.from(trial.held.values()).some((h) => h.code === event.code))
    trial.keys.get(event.code).classList.remove("down");
}
function isTrialReactive() {
  return trial.reaction || trial.id === 10 || trial.id === 11;
}
function trialName() {
  return trial.reaction ? reactions[trial.id] : fxName(trial.id);
}
function configureTrial() {
  const level = +$("trialBrightness").value,
    speed = +$("trialSpeed").value;
  for (const el of [$("trialBrightness"), $("trialSpeed")]) {
    el.nextElementSibling.value = el.value + "%";
    tintRange(el);
  }
  const reactive = isTrialReactive();
  if (trial.id == null) {
    trial.style = trial.cfg = null;
  } else {
    trial.style = {
      ...defaults,
      level,
      speed,
      angle: 0,
      fx: trial.reaction ? 9 : trial.id,
      react: trial.reaction ? trial.id : 0,
      only: reactive,
      colors:
        !trial.reaction && trial.id >= reelStart
          ? fxPalette(trial.id)
          : defaults.colors,
    };
    trial.cfg = prepare(trial.style);
  }
  $("trialSave").disabled = !trial.cfg || storageBlocked;
  $("trialDemo").hidden = !reactive;
  $("trialDemo").disabled = !trial.cfg;
  $("trialBlack").disabled = !trial.cfg;
  $("trialSpeed").disabled = !trial.reaction && [8, 9].includes(trial.id);
  const p = profile();
  $("trialHint").textContent =
    p.blackout || !p.master || p.disabled.includes("Клавиши")
      ? "Подсветка выключена в профиле. Включите её для проверки."
      : !trial.cfg
        ? "Свет выключен. Выберите карточку ниже."
        : !level
          ? "Яркость на нуле. Сдвиньте ползунок вправо."
          : !reactive
            ? trialName() + " · Выберите другой эффект для сравнения"
            : trial.id === 35
              ? "Электродуга · Зажмите две клавиши одновременно"
              : trialName() + " · Нажмите клавишу на клавиатуре или на макете";
  for (const button of $("trialChoices").children) {
    const on = trial.id === Number(button.dataset.mode);
    button.classList.toggle("active", on);
    button.setAttribute("aria-pressed", on);
  }
}
function chooseTrial(id) {
  resetTrial();
  trial.id = id;
  configureTrial();
}
function trialTab(reaction) {
  trial.reaction = reaction;
  $("trialReactions").setAttribute("aria-pressed", reaction);
  $("trialMotions").setAttribute("aria-pressed", !reaction);
  const root = $("trialChoices");
  root.replaceChildren();
  root.scrollTop = 0;
  hoveredTile = null;
  for (const id of reaction
    ? reactions.slice(1).map((_, i) => i + 1)
    : motionIds) {
    const button = add(root, "button");
    const name = reaction ? reactions[id] : fxName(id);
    effectTile(button, id, name, reaction);
    button.title = name;
    button.dataset.mode = id;
    button.onclick = () => chooseTrial(id);
  }
  chooseTrial(reaction ? 1 : 0);
}
function trialBoard() {
  const root = $("trialBoard");
  root.replaceChildren();
  const height = model === "68" ? 5 : 6.28;
  root.style.aspectRatio = "16 / " + height;
  for (const k of board.keys) {
    const b = add(root, "button", "", "trialKey");
    b.ariaLabel = k.label;
    b.dataset.code = k.code;
    b.classList.toggle("wide", k.label.length > 2);
    Object.assign(b.style, {
      left: (100 * k.x) / 16 + "%",
      top: (100 * k.y) / height + "%",
      width: (100 * k.w) / 16 + "%",
      height: 100 / height + "%",
    });
    for (const id of k.ids) trial.lamps[id] = add(b, "i");
    add(b, "span", k.label);
    trial.keys.set(k.code, b);
    b.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      trialDown(k, e.pointerId);
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => trialUp(e.pointerId);
    b.onclick = (e) => {
      if (!e.detail) trialDown(k, "sample", true);
    };
  }
}
function renderTrial(now) {
  const time = trialTime(),
    p = profile(),
    frame = [];
  trial.events = trial.events.filter((h) => h.up == null || time - h.up < 9);
  const disabled = p.blackout || p.disabled.includes("Клавиши") || !p.master;
  const scale = (p.master * idleScale) / 100;
  for (const i of all) {
    const node = trial.lamps[i];
    // No ambient or case lighting during a test. Keep calibration and hard mutes.
    const rgb =
      !node || !trial.cfg || disabled || mutedKeys.has(i)
        ? darkPixel
        : color(trial.cfg, board.lamps[i], i, time, trial.events).map((c) =>
            Math.round(c * scale),
          );
    frame[p.map[i]] = rgb;
    if (!node) continue;
    const css = rgb.some(Boolean) ? "rgb(" + rgb.join(",") + ")" : "";
    if (css !== node.rgb) {
      node.rgb = css;
      node.style.setProperty("--light", css);
      node.classList.toggle("lit", !!css);
    }
  }
  const state = link?.running
    ? "USB · " + (pairLink?.running ? "2 клавиатуры" : "подключено")
    : "Предпросмотр";
  if ($("trialDevice").textContent !== state)
    $("trialDevice").textContent = state;
  if (hoveredTile && now - swatchTime > 80) {
    hoveredTile.render(((now - hoveredTile.start) / 1000) % 1.65);
    swatchTime = now;
  }
  link?.draw(frame);
  drawPair(frame, p.map);
}
function saveTrial() {
  if (!trial.cfg || storageBlocked) return;
  const p = fresh(),
    previous = profile(),
    name = trialName();
  p.name = name;
  for (let n = 2; profiles.some((other) => other.name === p.name); n++)
    p.name = name + " " + n;
  p.map = previous.map.slice();
  p.master = previous.master;
  p.offKeys = [...mutedKeys];
  p.disabled = previous.disabled.slice();
  p.blackout = !!previous.blackout;
  p.background = false;
  p.stack[0].name = name;
  for (const key of board.keys)
    for (const i of key.ids)
      p.stack[0].pixels[i] = structuredClone(trial.style);
  const reaction = trial.reaction;
  $("trial").close();
  profiles.push(p);
  stopSource();
  switchProfile(profiles.length - 1);
  fadeFrom = null;
  if (paused) $("pause").click();
  if (!$("catalog").hidden) $("catalogClose").click();
  tab(reaction);
  notifyUser("Новый профиль · " + p.name);
}
function setupTrial() {
  const dialog = $("trial");
  $("trialOpen").onclick = () => {
    if (testing) $("cal").click();
    if (playMode) testMode(false);
    endPreview();
    clearPressed();
    hits = [];
    demoBrush = null;
    fadeFrom = null;
    trial = { keys: new Map(), held: new Map(), lamps: [] };
    trialBoard();
    trialTab(true);
    dialog.showModal();
    renderTrial(performance.now());
  };
  $("trialReactions").onclick = () => trialTab(true);
  $("trialMotions").onclick = () => trialTab(false);
  $("trialBlack").onclick = () => chooseTrial(null);
  $("trialExit").onclick = () => dialog.close();
  $("trialSave").onclick = saveTrial;
  $("trialBrightness").oninput = $("trialSpeed").oninput = configureTrial;
  $("trialDemo").onclick = () => {
    resetTrial();
    for (const code of trial.id === 35 ? ["KeyA", "KeyL"] : ["KeyG"])
      trialDown(
        board.keys.find((k) => k.code === code),
        code,
        true,
      );
  };
  window.addEventListener("keydown", (e) => {
    if (!dialog.open) return;
    if (
      e.code === "Escape" ||
      e.code === "Tab" ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    if (e.target.matches("input") && e.code.startsWith("Arrow")) return;
    if (e.code === "Enter" && e.target.matches("button:focus-visible")) return;
    const k = board.keys.find((k) => k.code === e.code);
    if (k) {
      e.preventDefault();
      if (!e.repeat) trialDown(k, e.code);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (dialog.open) trialUp(e.code);
  });
  window.addEventListener("blur", () => {
    if (dialog.open) resetTrial();
  });
  dialog.onclose = () => {
    if (dialog.open) return;
    hoveredTile = null;
    trial = null;
    $("trialBoard").replaceChildren();
    $("trialChoices").replaceChildren();
  };
}
