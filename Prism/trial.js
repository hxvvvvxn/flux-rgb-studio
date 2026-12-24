"use strict";

// Only the frame output is shared with the editor. The trial owns its clock,
// key events and settings so a click never changes the open profile or history.
let trial;
function trialTime() {
  return (performance.now() - trial.start) / 1000;
}
function resetTrial() {
  flowFrames = [];
  endTrialHover();
  trial.events = [];
  trial.held.clear();
  trial.start = performance.now();
  for (const key of trial.keys.values()) key.classList.remove("down");
}
function trialDown(key, token, demo = false) {
  endTrialHover();
  if (
    !key ||
    !trial.cfg ||
    trial.held.has(token) ||
    (trial.mixing && !trial.cfg.length)
  )
    return;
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
function isTrialReactive(id = trial.id) {
  return trial.reaction || id === 10 || id === 11;
}
function trialName() {
  return trial.reaction ? reactions[trial.id] : fxName(trial.id);
}
const trialLists = {
  reaction: [1, 37, 38, 39, 40, 2],
  motion: [0, 57, 58, 54, 36, 9],
};
function openPreferredView() {
  // Don't cover profile automation or a recovery warning with a modal.
  try {
    if (
      storageBlocked ||
      (window.prismPC &&
        JSON.parse(localStorage.getItem("prism.games"))?.enabled)
    )
      return;
    const view=JSON.parse(localStorage.getItem("prism.workspace"));
    if(view!=="pro")return homeShow();
    if(localStorage.getItem("prism.editor")!=="true")$("trialOpen").click();
  } catch {}
}
function trialSettings(show) {
  $("trialSettings").setAttribute("aria-expanded", show);
  $("trialOptions").hidden = !show;
}
function showTrialMessage(message) {
  if (!trial) return;
  trial.message = message;
  configureTrial();
}
function trialColor(id, hex) {
  if (!hex) return id >= reelStart ? fxPalette(id) : defaults.colors;
  const source = hex
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
  return [
    hex,
    hexOf(source.map((c) => c * 0.29)),
    hexOf(source.map((c) => c * 0.78 + 56)),
  ];
}
function trialBaseStyle() {
  if (!trial.reaction || !trial.cfg || !$("trialBase").value) return null;
  const fx = +$("trialBase").value;
  return {
    ...defaults,
    fx,
    level: Math.round(trial.style.level * 0.28),
    speed: trial.style.speed,
    angle: 0,
    react: 0,
    colors: trialColor(fx, null),
  };
}
function trialStyle(id) {
  const reactive = isTrialReactive(id),
    hex = trial.tint,
    level = +$("trialBrightness").value,
    speed = +$("trialSpeed").value;
  // Spectrum has a fixed rainbow. Its editable counterpart is the RGB prism.
  return {
    ...defaults,
    level,
    speed,
    angle: 0,
    fx: trial.reaction ? 9 : id === 2 && hex ? 36 : id,
    react: trial.reaction ? id : 0,
    only: reactive,
    trigger: reactive ? trial.pressZone.trigger : undefined,
    colors: reactive ? defaults.colors : trialColor(id, hex),
    accent: reactive ? hex : null,
  };
}
// Hovering a tile has its own sample hits. The USB frame is always made from the selection.
function endTrialHover() {
  if (!trial) return;
  clearTimeout(trial.hoverTimer);
  if (trial.hover) $("trialTitle").textContent = trial.hover.title;
  trial.hover = null;
}
function previewTrial(button, id, name) {
  button.onpointerenter = (e) => {
    endTrialHover();
    if (
      e.pointerType === "touch" ||
      id === trial.id ||
      trial.held.size ||
      reduceMotion.matches
    )
      return;
    trial.hoverTimer = setTimeout(() => {
      if (!trial || !button.matches(":hover") || !$("trial").open) return;
      const keys = demoCodes({ ...trialSpec(), react: id }).map((k) => k.code);
      const taps = keys.map((code) => {
        const { ids } = board.keys.find((k) => k.code === code);
        return { ...board.lamps[ids[0]], ids, time: 0, up: 0.72 };
      });
      trial.hover = {
        start: trialTime(),
        cfg: { ...prepare(trialStyle(id)), gate: trialSpec().sourceKeys },
        taps,
        title: $("trialTitle").textContent,
      };
      $("trialTitle").textContent = "Проба · " + name;
    }, 300);
  };
  button.onpointerleave = endTrialHover;
}
function configureTrial() {
  if (trial.mixing) return updateMix();
  endTrialHover();
  const level = +$("trialBrightness").value;
  for (const el of [$("trialBrightness"), $("trialSpeed")]) {
    el.nextElementSibling.value = el.value + "%";
    tintRange(el);
  }
  const reactive = isTrialReactive(),
    hex = trial.tint;
  if (trial.id == null) {
    trial.style = trial.cfg = null;
  } else {
    trial.style = trialStyle(trial.id);
    trial.cfg = prepare(trial.style);
    trial.cfg.gate = trialSpec().sourceKeys;
  }
  trial.back = trialBaseStyle();
  trial.under = trial.back && prepare(trial.back);
  if (trial.back) trial.style.blend = "screen";
  const spec = trialSpec();
  trial.targets = targetIds(spec);
  const same = trial.saved === trialSignature();
  $("trialSave").disabled = !trial.cfg || storageBlocked || same;
  $("trialSave").textContent = same ? "✓ Сохранено" : "Сохранить как профиль";
  $("trialDemo").hidden = !reactive || !trial.cfg;
  $("trialBlack").disabled = !trial.cfg;
  $("trialSpeed").disabled = !trial.reaction && [8, 9].includes(trial.id);
  $("trialBase").hidden = !trial.reaction;
  $("trialAuto").setAttribute("aria-pressed", !hex);
  for (const b of $("trialSwatches").querySelectorAll("[data-hex]"))
    b.setAttribute("aria-pressed", b.dataset.hex === hex);
  if (hex) $("trialPicker").value = hex;
  const p = profile();
  $("trialTitle").textContent = trial.cfg
    ? trialName() + (trial.back ? "  +  " + fxName(trial.back.fx) : "")
    : "Свет выключен";
  $("trialHint").textContent =
    trial.message ||
    (p.blackout || !p.master || p.disabled.includes("Клавиши")
      ? "Включите подсветку в редакторе для проверки."
      : !trial.cfg
        ? "Выберите режим ниже"
        : !level
          ? "Увеличьте яркость для проверки"
          : !reactive
            ? "Выберите другой эффект или настройте этот"
            : trial.id === 35
              ? "Зажмите две клавиши одновременно"
              : trial.id === 38 || trial.id === 39
                ? "Нажмите две клавиши подряд — например, A и L"
                : "Нажмите клавишу на клавиатуре или на макете");
  syncZones();
  for (const b of $("trialChoices").querySelectorAll("[data-mode]")) {
    const on = trial.id === Number(b.dataset.mode);
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", on);
  }
}
function chooseTrial(id) {
  resetTrial();
  trial.id = id;
  trial.message = "";
  trial[trial.reaction ? "lastReaction" : "lastMotion"] = id;
  if (id == null) $("trialBase").value = "";
  configureTrial();
}
function trialModes() {
  return trial.reaction ? reactions.slice(1).map((_, i) => i + 1) : motionIds;
}
function trialFavorites() {
  const type = trial.reaction ? "reaction" : "motion";
  const key = "trial." + type;
  const modes = trialModes();
  let pins = [];
  try {
    const stored = JSON.parse(localStorage.getItem("prism." + key));
    if (Array.isArray(stored))
      pins = [...new Set(stored.filter((id) => modes.includes(id)))];
  } catch {}
  return { key, pins, type, modes };
}
function drawTrialChoices() {
  const root = $("trialChoices");
  const { key, pins, type, modes } = trialFavorites();
  const shown = !!trial.expanded;
  const normalize = (s) => s.toLowerCase().replaceAll("ё", "е").trim();
  const query = shown ? normalize($("trialSearch").value) : "";
  $("trialAll").textContent = shown ? "Свернуть" : "Все · " + modes.length;
  $("trialAll").setAttribute("aria-expanded", shown);
  $("trialSearch").hidden = !shown;
  root.classList.toggle("expanded", shown);
  const oldScroll = root.scrollTop;
  root.replaceChildren();
  hoveredTile = null;
  const ids = [...new Set([...pins, ...trialLists[type], ...modes])];
  const visible = shown ? ids : ids.slice(0, 6);
  if (!shown && trial.id != null && !visible.includes(trial.id))
    visible[5] = trial.id;
  for (const id of visible) {
    const name = trial.reaction ? reactions[id] : fxName(id);
    if (!normalize(name).includes(query)) continue;
    const slot = add(root, "div", "", "trialSlot");
    const button = add(slot, "button");
    effectTile(button, id, name, trial.reaction);
    button.title = name;
    button.dataset.mode = id;
    previewTrial(button, id, name);
    button.onclick = () => chooseTrial(id);
    const star = add(
      slot,
      "button",
      pins.includes(id) ? "★" : "☆",
      "trialStar",
    );
    star.title = pins.includes(id) ? "Убрать из избранного" : "В избранное";
    star.ariaLabel = star.title + " · " + name;
    star.setAttribute("aria-pressed", pins.includes(id));
    star.onclick = () => {
      saveLocal(
        key,
        pins.includes(id) ? pins.filter((v) => v !== id) : [id, ...pins],
      );
      drawTrialChoices();
    };
  }
  if (!root.childElementCount)
    add(root, "p", "Нет совпадений. Попробуйте другое название.");
  root.scrollTop = oldScroll;
  configureTrial();
}
function trialTab(reaction) {
  if (trial.mixing || (!trial.cfg && trial.id === undefined)) setMixUI(false);
  trial.reaction = reaction;
  $("trialReactions").setAttribute("aria-pressed", reaction);
  $("trialMotions").setAttribute("aria-pressed", !reaction);
  $("trialSearch").value = "";
  $("trialChoices").scrollTop = 0;
  trial.tint = trial[reaction ? "reactTint" : "fxTint"] ?? null;
  chooseTrial(reaction ? (trial.lastReaction ?? 1) : (trial.lastMotion ?? 0));
  drawTrialChoices();
}
function trialSetupControls() {
  $("trialModel").replaceChildren(
    ...Array.from($("model").options, (o) => o.cloneNode(true)),
  );
  $("trialModel").onchange = () => {
    $("trialModel").blur();
    if ($("model").disabled) return;
    $("model").value = $("trialModel").value;
    load();
    resetTrial();
    trial.saved = null;
    trial.keys.clear();
    trial.lamps = [];
    trialBoard();
    showTrialMessage(
      storageBlocked ? "Откройте редактор для восстановления профиля." : "",
    );
  };
  $("trialUSB").onclick = async () => {
    if ($("connect").disabled) return;
    showTrialMessage("");
    $("trialModel").disabled = $("trialUSB").disabled = true;
    await $("connect").onclick();
    if ($("trial").open) trialConnection();
  };
  $("trialAll").onclick = () => {
    trial.expanded = !trial.expanded;
    $("trialSearch").value = "";
    drawTrialChoices();
    $("trialChoices").scrollTop = 0;
    if (trial.expanded) trialSettings(false);
  };
  $("trialSearch").oninput = () => {
    drawTrialChoices();
    $("trialChoices").scrollTop = 0;
  };
  $("trialSettings").onclick = () => {
    if (trial.expanded) $("trialAll").click();
    trialSettings($("trialOptions").hidden);
  };
  $("trialBase").onchange = () => {
    showTrialMessage("");
    $("trialBase").blur();
  };
  for (const id of motionIds)
    if (![10, 11].includes(id))
      $("trialBase").add(new Option("Фон · " + fxName(id), id));
  function paint(value) {
    trial[trial.reaction ? "reactTint" : "fxTint"] = trial.tint = value;
    showTrialMessage("");
  }
  for (const [hex, label] of [
    ["#ff6549", "Коралл"],
    ["#ffc656", "Янтарь"],
    ["#33f1ac", "Мята"],
    ["#43bcff", "Лёд"],
    ["#a780ff", "Сирень"],
    ["#ff57a8", "Розовый"],
  ]) {
    const b = document.createElement("button");
    b.dataset.hex = hex;
    b.style.setProperty("--chip", hex);
    b.title = b.ariaLabel = label;
    b.onclick = () => paint(hex);
    $("trialPicker").before(b);
  }
  $("trialAuto").onclick = () => paint(null);
  $("trialPicker").oninput = (e) => paint(e.target.value);
}
function trialConnection() {
  const button = $("trialUSB");
  button.disabled = $("connect").disabled;
  $("trialModel").disabled = !!trial.draft || $("model").disabled;
  const label = link?.running ? "Отключить" : "Подключить USB";
  if (button.textContent !== label) button.textContent = label;
  const state = link?.running
    ? pairLink?.running
      ? "USB · 2 клавиатуры"
      : "USB"
    : "Предпросмотр";
  if ($("trialDevice").textContent !== state) {
    $("trialDevice").textContent = state;
    $("trialDevice").classList.toggle("connected", !!link?.running);
  }
}

function trialBoard() {
  const root = $("trialBoard");
  root.replaceChildren();
  const centauri = model !== "68";
  const height = centauri ? 6.28 : 5,
    width = centauri ? 17 : 16;
  root.style.aspectRatio = width + " / " + height;
  const place = (node, x, y, w, h) =>
    Object.assign(node.style, {
      left: (x * 100) / width + "%",
      top: (y * 100) / height + "%",
      width: (w * 100) / width + "%",
      height: (h * 100) / height + "%",
    });
  dressBoard(root, place);
  for (const k of board.keys) {
    const b = add(root, "button", "", "trialKey");
    b.ariaLabel = k.label;
    b.dataset.code = k.code;
    b.classList.toggle("wide", k.label.length > 2);
    place(b, keyPosition(k), k.y, k.w, 1);
    for (const id of k.ids) trial.lamps[id] = add(b, "i");
    add(b, "span", k.label);
    trial.keys.set(k.code, b);
    b.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      if (trial.draft) startMark(k, e);
      else trialDown(k, e.pointerId);
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => trialUp(e.pointerId);
    b.onclick = (e) => {
      if (!e.detail) {
        if (trial.draft) markCode(k.code);
        else trialDown(k, "sample", true);
      }
    };
  }
}
function trialPixel(cfg, i, t, events, scale, underTime) {
  let rgb = trial.mixing
    ? mixPixel(cfg, i, t, events)
    : trial.targets && !trial.targets.has(i)
      ? darkPixel
      : color(cfg, board.lamps[i], i, t, gateEvents(cfg.gate, events));
  if (trial.under)
    rgb = composite(
      color(trial.under, board.lamps[i], i, underTime, []),
      rgb,
      "screen",
      100,
    );
  return corrected(scale === 1 ? rgb : rgb.map((c) => Math.round(c * scale)));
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
    const enabled = node && !disabled && !mutedKeys.has(i);
    const rgbOut =
      enabled && trial.cfg
        ? trialPixel(trial.cfg, i, time, trial.events, scale, time)
        : darkPixel;
    frame[p.map[i]] = rgbOut;
    if (!node) continue;
    const hover = trial.hover;
    const rgb =
      hover && enabled
        ? trialPixel(
            hover.cfg,
            i,
            (time - hover.start) % 2,
            hover.taps,
            scale,
            time,
          )
        : rgbOut;
    const css = rgb.some(Boolean) ? "rgb(" + rgb.join(",") + ")" : "";
    if (css !== node.rgb) {
      node.rgb = css;
      node.style.setProperty("--light", css);
      node.classList.toggle("lit", !!css);
    }
  }
  trialConnection();
  if (hoveredTile && now - swatchTime > 80) {
    hoveredTile.render(((now - hoveredTile.start) / 1000) % 1.65);
    swatchTime = now;
  }
  link?.draw(frame);
  drawPair(frame, p.map);
}
function trialSignature() {
  return JSON.stringify([
    trial.style,
    trial.back,
    model,
    current,
    trial.mixing ? null : trialSpec(),
  ]);
}
function saveTrial() {
  if (!trial.cfg || storageBlocked) return;
  const p = fresh(),
    previous = profile(),
    name = trial.mixing ? "Микс · " + mixLabel(mixTracks()) : trialName();
  p.name = name;
  for (let n = 2; profiles.some((other) => other.name === p.name); n++)
    p.name = name.slice(0, 44) + " " + n;
  p.map = previous.map.slice();
  p.master = previous.master;
  p.offKeys = [...mutedKeys];
  p.disabled = previous.disabled.slice();
  p.blackout = !!previous.blackout;
  p.background = false;
  if (trial.mixing) {
    p.stack = makeMixLayers();
    p.active = p.stack.length - 1;
  } else {
    p.stack[0].name = name;
    if (trialSpec().sourceKeys)
      p.stack[0].sourceKeys = trialSpec().sourceKeys.slice();
    for (const key of board.keys)
      for (const i of key.ids)
        if (!trial.targets || trial.targets.has(i))
          p.stack[0].pixels[i] = structuredClone(trial.style);
    if (trial.back) {
      const background = emptyLayer(all.length, fxName(trial.back.fx));
      for (const k of board.keys)
        for (const id of k.ids)
          background.pixels[id] = structuredClone(trial.back);
      p.stack.unshift(background);
      p.active = 1;
    }
  }
  const reaction = trial.reaction;
  profiles.push(p);
  stopSource();
  switchProfile(profiles.length - 1);
  fadeFrom = null;
  if (paused) $("pause").click();
  if (!$("catalog").hidden) $("catalogClose").click();
  tab(reaction);
  if (lastStoreOK) {
    trial.saved = trialSignature();
    showTrialMessage("Сохранён профиль «" + p.name + "»");
  } else
    showTrialMessage(
      "Не хватает места. Откройте редактор и экспортируйте профиль.",
    );
}
function setupTrial() {
  const dialog = $("trial");
  trialSetupControls();
  $("trialOpen").onclick = () => {
    if (testing) $("cal").click();
    if (playMode) testMode(false);
    endPreview();
    clearPressed();
    hits = [];
    demoBrush = null;
    fadeFrom = null;
    trial = {
      pressZone: {},
      motionZone: {},
      keys: new Map(),
      held: new Map(),
      lamps: [],
      expanded: false,
    };
    $("trialModel").value = model;
    $("trialBase").value = "";
    trialSettings(false);
    trialBoard();
    trialTab(true);
    saveLocal("editor", false);
    dialog.showModal();
    $("trialTitle").focus({ preventScroll: true });
    renderTrial(performance.now());
  };
  $("trialReactions").onclick = () => trialTab(true);
  $("trialMotions").onclick = () => trialTab(false);
  $("trialBlack").onclick = () => {
    if (trial.mixing) {
      resetTrial();
      trial.mixOff = !trial.mixOff;
      showTrialMessage("");
    } else chooseTrial(null);
  };
  $("trialExit").onclick = () => {
    saveLocal("editor", true);
    dialog.close();
  };
  $("trialSave").onclick = saveTrial;
  $("trialBrightness").oninput = $("trialSpeed").oninput = () =>
    showTrialMessage("");
  $("trialDemo").onclick = () => {
    if (trial.mixing) {
      showTrialMessage("");
      return startMixDemo();
    }
    showTrialMessage("");
    resetTrial();
    for (const k of demoCodes({ ...trialSpec(), react: trial.id }))
      trialDown(k, k.code, true);
  };
  window.addEventListener("keydown", (e) => {
    if (!dialog.open || $("mixDialog").open || $("outputDialog").open) return;
    if (editKeys(e)) return;
    if (e.target.matches("input[type=search]")) {
      if (e.code === "Escape") {
        e.preventDefault();
        $("trialSearch").value = "";
        drawTrialChoices();
        $("trialSearch").blur();
      }
      return;
    }
    if (
      e.target.matches("select") &&
      ["ArrowUp", "ArrowDown", "Enter", "Space"].includes(e.code)
    )
      return;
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
    if (dialog.open && trial) {
      if (trial.draft) trial.draft.stroke = null;
      resetTrial();
    }
  });
  dialog.onclose = () => {
    if (dialog.open) return;
    if (trial?.draft) finishZoneEditor(false);
    endTrialHover();
    hoveredTile = null;
    saveLocal("editor", true);
    flowFrames = [];
    trial = null;
    $("trialBoard").replaceChildren();
    $("trialChoices").replaceChildren();
  };
}
