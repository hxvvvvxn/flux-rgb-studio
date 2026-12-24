"use strict";

// The two work copies are independent of saved profiles and of the favourites list.
const mixPart = (react, color, speed, delayMs, durationMs) => ({
  react,
  color,
  speed,
  delayMs,
  durationMs,
  enabled: true,
});
const startingMix = () => [
  mixPart(2, "#fffaf5", 74, 0, 250),
  mixPart(1, "#965cff", 48, 60, 1300),
  mixPart(13, "#60dfff", 35, 210, 1750),
];
const mixTracks = () => trial.banks[trial.bank];
const currentPart = () => mixTracks()[trial.part];
function readMix(raw) {
  if (!Array.isArray(raw) || raw.length > 4) throw Error();
  return raw.map((item) => {
    const range = (key, min, max) =>
      Number.isInteger(item[key]) && item[key] >= min && item[key] <= max;
    if (
      !item ||
      !validHex(item.color) ||
      typeof item.enabled !== "boolean" ||
      !range("react", 1, reactions.length - 1) ||
      !range("speed", 0, 100) ||
      !range("delayMs", 0, 2000) ||
      !range("durationMs", 100, 5000)
    )
      throw Error();
    const { react, color, speed, delayMs, durationMs, enabled } = item;
    return { react, color, speed, delayMs, durationMs, enabled };
  });
}
function readLocalMix(key, fallback, parse) {
  try {
    const stored = JSON.parse(localStorage.getItem("prism." + key));
    return stored === null ? fallback : parse(stored);
  } catch {
    return fallback;
  }
}
function recipeStyle(part, level) {
  return {
    ...defaults,
    fx: 9,
    react: part.react,
    only: true,
    angle: 0,
    colors: defaults.colors,
    accent: part.color,
    speed: part.speed,
    level,
    blend: "screen",
  };
}
function mixLights(parts, level) {
  return parts
    .filter((p) => p.enabled)
    .map((p) =>
      prepare({
        ...recipeStyle(p, level),
        delayMs: p.delayMs,
        durationMs: p.durationMs,
      }),
    );
}
function mixPixel(lights, i, t, events) {
  let rgb = darkPixel;
  if (events.length)
    for (const step of lights)
      rgb = composite(
        rgb,
        color(step, board.lamps[i], i, t, events),
        "screen",
        100,
      );
  return rgb;
}
function makeMixLayers() {
  return mixTracks().map((part) => {
    const layer = emptyLayer(all.length, reactions[part.react]);
    layer.enabled = part.enabled;
    layer.delayMs = part.delayMs;
    layer.durationMs = part.durationMs;
    const style = recipeStyle(part, +$("trialBrightness").value);
    for (const k of board.keys)
      for (const i of k.ids) layer.pixels[i] = structuredClone(style);
    return layer;
  });
}
function mixLabel(parts) {
  const names = parts.filter((p) => p.enabled).map((p) => reactions[p.react]);
  return (names.join(" + ") || "Без света").slice(0, 42);
}
function setMixUI(on) {
  trial.mixing = on;
  trial.mixOff = false;
  $("mixTab").setAttribute("aria-pressed", on);
  for (const id of ["mixPanel", "mixBanks", "mixLibrary"]) $(id).hidden = !on;
  for (const id of ["trialAll", "trialChoices", "trialSettings"])
    $(id).hidden = on;
  $("trialSearch").hidden = true;
  $("trialBlack").disabled = false;
  $("trialBlack").lastChild.nodeValue = "Погасить";
  if (!on) return;
  $("trialReactions").setAttribute("aria-pressed", "false");
  $("trialMotions").setAttribute("aria-pressed", "false");
  trialSettings(false);
  trial.expanded = false;
  hoveredTile = null;
  trial.reaction = true;
  trial.id = null;
  trial.back = trial.under = null;
  if (!trial.banks) {
    trial.banks = readLocalMix("mixDesk", [startingMix(), []], (b) => [
      readMix(b[0]),
      readMix(b[1]),
    ]);
    trial.bank = 0;
    trial.part = 0;
  }
  resetTrial();
  drawMix();
}
function updateMix() {
  const level = +$("trialBrightness").value,
    parts = mixTracks();
  const on = parts.some((p) => p.enabled);
  const bank = trial.bank ? "B" : "A";
  trial.style = { parts, level };
  trial.cfg = trial.mixOff ? [] : mixLights(parts, level);
  trial.back = trial.under = null;
  $("trialTitle").textContent = "Микс " + bank + "  /  " + mixLabel(parts);
  $("trialBrightness").nextElementSibling.value = level + "%";
  tintRange($("trialBrightness"));
  const same =
    trial.saved === JSON.stringify([trial.style, null, model, current]);
  $("trialSave").disabled = storageBlocked || !parts.length || same;
  $("trialSave").textContent = same ? "✓ Сохранено" : "Сохранить как профиль";
  $("trialDemo").hidden = !on || trial.mixOff;
  $("trialBlack").disabled = !on && !trial.mixOff;
  $("trialBlack").lastChild.nodeValue = trial.mixOff ? "Включить" : "Погасить";
  $("trialHint").textContent =
    trial.message ||
    (trial.mixOff
      ? "Проба выключена. Нажмите «Включить», чтобы продолжить."
      : profile().blackout ||
          !profile().master ||
          profile().disabled.includes("Клавиши")
        ? "Включите подсветку в редакторе для проверки."
        : !level
          ? "Увеличьте яркость"
          : on
            ? "Нажмите клавишу или запустите пробу"
            : "Свет выключен");
  const favorite = findMix(parts, level) >= 0;
  $("mixStar").disabled = !parts.length;
  $("mixStar").textContent = favorite ? "★" : "☆";
  $("mixStar").setAttribute("aria-pressed", favorite);
  $("mixStar").title = $("mixStar").ariaLabel = favorite
    ? "Убрать из избранного"
    : "Сохранить в избранное";
}
function drawMix() {
  const list = mixTracks();
  trial.message = "";
  trial.part = Math.max(0, Math.min(list.length - 1, trial.part));
  $("mixA").setAttribute("aria-pressed", !trial.bank);
  $("mixB").setAttribute("aria-pressed", !!trial.bank);
  $("mixCopy").textContent = trial.bank ? "B → A" : "A → B";
  $("mixCopy").disabled = !list.length;
  $("mixTools").hidden = !list.length;
  $("mixEmpty").hidden = !!list.length;
  $("mixAdd").hidden = list.length === 4;
  $("mixTracks").replaceChildren();
  list.forEach((p, j) => {
    const b = add($("mixTracks"), "button");
    b.setAttribute("aria-pressed", j === trial.part);
    b.classList.toggle("bypassed", !p.enabled);
    add(b, "i").style.background = p.color;
    add(b, "span", reactions[p.react]);
    b.title =
      reactions[p.react] + " · " + p.delayMs + " мс + " + p.durationMs + " мс";
    b.onclick = () => {
      trial.part = j;
      drawMix();
    };
  });
  const part = currentPart();
  if (part) {
    $("mixEffect").value = part.react;
    $("mixColor").value = part.color;
    $("mixEnable").setAttribute("aria-pressed", part.enabled);
    $("mixEnable").textContent = part.enabled ? "Вкл" : "Выкл";
    for (const [id, key] of [
      ["mixDelay", "delayMs"],
      ["mixSpeed", "speed"],
      ["mixDuration", "durationMs"],
    ]) {
      const el = $(id);
      el.value = part[key];
      el.previousElementSibling.value =
        part[key] + (key === "speed" ? "%" : " мс");
      tintRange(el);
    }
  }
  updateMix();
}
function commitMix(clear = true) {
  if (clear) resetTrial();
  saveLocal("mixDesk", trial.banks);
  drawMix();
}
function startMixDemo() {
  resetTrial();
  const double = mixTracks().some((p) => p.enabled && pairedEffect(p.react));
  for (const code of double ? ["KeyA", "KeyL"] : ["KeyG"])
    trialDown(
      board.keys.find((k) => k.code === code),
      code,
      true,
    );
}
function mixPreset(parts, level) {
  if (!parts.length || !percent(level)) throw Error();
  return { parts: readMix(parts), level };
}
let favorites = [];
function findMix(parts, level) {
  if (!parts.length) return -1;
  const signature = JSON.stringify(mixPreset(parts, level));
  return favorites.findIndex((p) => JSON.stringify(p) === signature);
}
function saveMixList(next) {
  try {
    localStorage.setItem("prism.mixes", JSON.stringify(next));
    favorites = next;
    return true;
  } catch {
    return false;
  }
}
function starMix() {
  const parts = mixTracks(),
    level = +$("trialBrightness").value,
    index = findMix(parts, level);
  const next = favorites.slice();
  if (index >= 0) next.splice(index, 1);
  else if (next.length >= 32)
    return showTrialMessage(
      "В избранном 32 микса. Удалите один, чтобы сохранить новый.",
    );
  else next.unshift(mixPreset(parts, level));
  const saved = saveMixList(next);
  showTrialMessage(
    !saved
      ? "Не удалось записать избранное"
      : index >= 0
        ? "Микс удалён из избранного"
        : "Добавлено в «Мои миксы»",
  );
}
function loadMixPreset(preset) {
  trial.banks[trial.bank] = structuredClone(preset.parts);
  trial.part = 0;
  $("trialBrightness").value = preset.level;
  $("mixDialog").close();
  commitMix();
}
function openMixList() {
  const root = $("mixGrid");
  root.replaceChildren();
  $("mixExport").disabled = !mixTracks().length;
  $("mixNotice").textContent = favorites.length
    ? "Выберите микс, чтобы загрузить его в текущий вариант."
    : "Сохраните микс кнопкой ☆ или импортируйте JSON.";
  const entries = favorites.map(({ parts, level }, i) => {
    const b = add(root, "button");
    const canvas = add(b, "canvas");
    canvas.width = 272;
    canvas.height = 98;
    add(b, "span", mixLabel(parts));
    b.onclick = () => loadMixPreset(favorites[i]);
    const lights = mixLights(parts, level);
    return {
      b,
      canvas,
      lights,
      end: Math.max(...parts.map((p) => (p.delayMs + p.durationMs) / 1000)),
    };
  });
  $("mixDialog").showModal();
  const taps = ["KeyG", "KeyL"].map((code) => {
    const { ids } = board.keys.find((k) => k.code === code);
    return { ...board.lamps[ids[0]], ids, time: 0, up: 0.64 };
  });
  let last = -Infinity;
  const start = performance.now();
  function paint(now) {
    if (!$("mixDialog").open || root.firstChild !== entries[0]?.b) return;
    if (!reduceMotion.matches) requestAnimationFrame(paint);
    if (now - last < 90) return;
    last = now;
    const visible = root.getBoundingClientRect();
    for (const { b, canvas, lights, end } of entries) {
      const rect = b.getBoundingClientRect();
      if (
        !reduceMotion.matches &&
        (rect.bottom < visible.top || rect.top > visible.bottom)
      )
        continue;
      const ctx = canvas.getContext("2d");
      const t = reduceMotion.matches
        ? (lights[0]?.delayMs || 0) / 1000 + 0.06
        : ((now - start) / 1000) % (end + 0.24);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const k of board.keys) {
        const rgb = mixPixel(lights, k.ids[0], t, taps);
        ctx.fillStyle = rgb.some(Boolean)
          ? "rgb(" + rgb.join(",") + ")"
          : "#383c43";
        ctx.beginPath();
        ctx.roundRect(keyPosition(k) * 16, k.y * 15, k.w * 16 - 2, 12, 2);
        ctx.fill();
      }
    }
  }
  paint(start);
}
function setupMix() {
  favorites = readLocalMix("mixes", [], (list) =>
    list.slice(0, 32).map((p) => mixPreset(p.parts, p.level)),
  );
  $("mixTab").onclick = () => {
    if (!trial.mixing) setMixUI(true);
  };
  $("mixA").onclick = $("mixB").onclick = (e) => {
    trial.bank = Number(e.currentTarget.id === "mixB");
    trial.part = 0;
    drawMix();
  };
  $("mixCopy").onclick = () => {
    const dest = 1 - trial.bank;
    if (
      trial.banks[dest].length &&
      !confirm("Заменить вариант " + (dest ? "B" : "A") + " копией текущего?")
    )
      return;
    trial.banks[dest] = structuredClone(mixTracks());
    trial.bank = dest;
    commitMix(false);
  };
  for (let i = 1; i < reactions.length; i++)
    $("mixEffect").add(new Option(reactions[i], i));
  $("mixAdd").onclick = () => {
    const parts = mixTracks();
    if (parts.length === 4) return;
    trial.part = parts.length;
    parts.push(
      startingMix()[trial.part] || mixPart(40, "#ff7b5c", 60, 300, 1400),
    );
    commitMix();
  };
  $("mixRemove").onclick = () => {
    mixTracks().splice(trial.part, 1);
    commitMix();
  };
  $("mixEnable").onclick = () => {
    currentPart().enabled = !currentPart().enabled;
    commitMix();
  };
  for (const [id, key] of [
    ["mixEffect", "react"],
    ["mixColor", "color"],
    ["mixSpeed", "speed"],
    ["mixDelay", "delayMs"],
    ["mixDuration", "durationMs"],
  ]) {
    $(id).oninput = (e) => {
      currentPart()[key] = key === "color" ? e.target.value : +e.target.value;
      commitMix(false);
    };
  }
  $("mixStar").onclick = starMix;
  $("mixBrowse").onclick = openMixList;
  $("mixImport").onclick = () => $("mixFile").click();
  $("mixExport").onclick = () => {
    const item = mixPreset(mixTracks(), +$("trialBrightness").value);
    const file = new Blob(
      [JSON.stringify({ format: "PrismMix", version: 1, ...item }, null, 2)],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "PRISM-Mix-" + (trial.bank ? "B" : "A") + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  };
  $("mixFile").onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 32768) throw Error();
      const data = JSON.parse(await file.text());
      if (data?.format !== "PrismMix" || data.version !== 1) throw Error();
      if ($("mixDialog").open) loadMixPreset(mixPreset(data.parts, data.level));
    } catch {
      $("mixNotice").textContent =
        "Не удалось открыть файл. Выберите JSON микса PRISM.";
    }
  };
}

// Output preferences are per installation and do not bake corrections into saved colours.
const quality = { refreshRate: 30, saturation: 100, gamma: 100, pairFlow: 0 };
let gammaCurve = [],
  flowFrames = [],
  nextFrame = 0;
function corrected(rgb) {
  if (quality.gamma === 100 && quality.saturation === 100) return rgb;
  const grey = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  return rgb.map(
    (c) =>
      gammaCurve[
        Math.min(
          255,
          Math.max(
            0,
            Math.round(grey + ((c - grey) * quality.saturation) / 100),
          ),
        )
      ],
  );
}
function updateQuality() {
  for (const key of Object.keys(quality)) {
    const el = $(key);
    quality[key] = Number(el.value);
    if (el.type === "range") {
      tintRange(el);
      el.nextElementSibling.value =
        key === "saturation"
          ? el.value + "%"
          : (quality.gamma / 100).toFixed(2);
    }
  }
  gammaCurve = Array.from({ length: 256 }, (_, i) =>
    Math.round(255 * (i / 255) ** (quality.gamma / 100)),
  );
  flowFrames = [];
  nextFrame = 0;
  saveLocal("quality", quality);
}
function setupQuality() {
  const stored = readLocalMix("quality", {}, (v) => v);
  for (const key of Object.keys(quality)) {
    const el = $(key);
    if (Number.isFinite(stored[key])) el.value = stored[key];
    if (!el.value) el.value = quality[key];
    el.oninput = updateQuality;
  }
  updateQuality();
  $("qualityReset").onclick = () => {
    $("gamma").value = $("saturation").value = 100;
    $("pairFlow").value = 0;
    $("refreshRate").value = 30;
    updateQuality();
  };
  const choices = [...$("themes").children];
  choices.forEach((source) => {
    const button = add($("finishes"), "button", source.textContent);
    button.onclick = () => {
      source.click();
      syncTheme();
    };
  });
  function syncTheme() {
    choices.forEach((source, i) =>
      $("finishes").children[i].setAttribute(
        "aria-pressed",
        source.classList.contains("active"),
      ),
    );
  }
  $("outputSettings").onclick = $("trialQuality").onclick = () => {
    syncTheme();
    $("outputDialog").showModal();
  };
}
function flowPair(data, map, now) {
  const p = profile(),
    ms = quality.pairFlow;
  if (!ms || testing || p.blackout || !p.master || !idleScale) {
    flowFrames = [];
    return pairMap.map((i) =>
      testing || i < 0 || p.blackout || !p.master || !idleScale
        ? darkPixel
        : data[map[i]],
    );
  }
  flowFrames.push({ time: now, data });
  while (flowFrames.length > 2 && flowFrames[1].time < now - ms)
    flowFrames.shift();
  return pairMap.map((i) => {
    if (i < 0 || mutedKeys.has(i)) return darkPixel;
    const lamp = board.lamps[i],
      zone = caseStyles[caseZones.indexOf(lamp.zone)];
    if (
      p.disabled.includes(lamp.zone) ||
      zone?.mode === "off" ||
      zone?.level === 0
    )
      return darkPixel;
    const t = now - ms * (0.28 + 0.72 * clamp(lamp.x / 16));
    if (t < flowFrames[0].time) return darkPixel;
    let a = 0,
      b = flowFrames.length - 1;
    while (b - a > 1) {
      const j = (a + b) >> 1;
      if (flowFrames[j].time > t) b = j;
      else a = j;
    }
    const lo = flowFrames[a],
      hi = flowFrames[b],
      id = map[i];
    return hi.time === lo.time
      ? lo.data[id]
      : mix(
          lo.data[id],
          hi.data[id],
          clamp((t - lo.time) / (hi.time - lo.time)),
        ).map(Math.round);
  });
}
