"use strict";

// Both sides are ordinary profiles, so exiting comparison never discards edits.
// The bank remembers just two indices. Undo histories stay in RAM.
let comparison = null;
const compareHistory = new Map();
function readComparison(pair) {
  compareHistory.clear();
  comparison =
    Array.isArray(pair) &&
    pair.length === 2 &&
    pair[0] !== pair[1] &&
    pair.includes(current) &&
    pair.every((i) => Number.isInteger(i) && i >= 0 && profiles[i])
      ? pair
      : null;
}
function compareBeforeSwitch(index) {
  if (!comparison) return;
  if (!comparison.includes(index)) {
    readComparison(null);
    return;
  }
  if (current !== index && historyStack)
    compareHistory.set(current, {
      historyStack,
      redoStack,
      area: home.area,
      response: home.selectedResponse,
    });
}
function compareAfterSwitch() {
  const saved = compareHistory.get(current);
  if (!comparison || !saved) return;
  historyStack = saved.historyStack;
  redoStack = saved.redoStack;
  home.area = saved.area;
  home.selectedResponse = saved.response;
  compareHistory.delete(current);
}
function compareExitPage() {
  const page = home.beforeCompare || "light";
  home.beforeCompare = null;
  homePage(page);
}
function compareStart(index) {
  if (home.stroke || index === current) return;
  const duplicate = index == null;
  if (duplicate) {
    const base = profile().name.slice(0, 40) + " · B";
    let name = base;
    for (let n = 2; profiles.some((other) => other.name === name); n++)
      name = base + " " + n;
    profiles.push({ ...structuredClone(profile()), name, workbench: false });
    index = profiles.length - 1;
  }
  readComparison([current, index]);
  if (duplicate) {
    // Refuse to start a new copy if it cannot be saved on this device.
    store();
    if (!lastStoreOK) {
      profiles.pop();
      readComparison(null);
      store();
      homeNote("Недостаточно места для копии. Выберите готовый профиль.");
      return;
    }
  }
  switchProfile(index);
  fadeFrom = null;
  compareExitPage();
}
function compareCard(root, i) {
  const p = profiles[i];
  const b = homeButton(root, "", () => compareStart(i), false, "compareCard");
  add(b, "b", $("profile").options[i].textContent);
  add(
    b,
    "small",
    p.blackout
      ? "Свет выключен"
      : (p.piece || "Слоёв · " + p.stack.length) + "  /  " + p.master + "%",
  );
  const strip = add(b, "span", "", "compareSwatch");

  for (const k of board.keys.filter((k) => /^Key[QWERTYUIOP]$/.test(k.code))) {
    const i = k.ids[0];
    const cfg = composeAt(i, null, false, p);
    const rgb =
      p.blackout ||
      !p.master ||
      p.offKeys?.includes(i) ||
      p.disabled.includes("Клавиши")
        ? darkPixel
        : renderPixel(cfg, i, []).map((v) => Math.round((v * p.master) / 100));
    const chip = add(strip, "i");
    if (rgb.some(Boolean))
      chip.style.backgroundColor = "rgb(" + rgb.join(",") + ")";
  }
}
function comparePanel(root, side) {
  add(root, "strong", "B · Выберите второй вариант", "hNow");
  const list = add(root, "div", "", "hProfiles");
  const copy = homeButton(
    list,
    "",
    () => compareStart(null),
    null,
    "compareCopy",
  );
  add(copy, "b", "+ Копия для правок");
  add(copy, "small", "Сохранить оригинал в A");
  copy.disabled = storageBlocked;
  profiles.forEach((p, i) => {
    if (i !== current) compareCard(list, i);
  });
  add(side, "strong", "A · " + profile().name, "hNow");
  add(
    side,
    "p",
    "Кнопки A и B переключают подсветку на макете и по USB. Правки сохраняются в выбранном профиле. У каждого своя отмена.",
  );
  homeButton(side, "Отмена", compareExitPage);
}
function compareBar() {
  const root = $("hCompare");
  const signature = JSON.stringify([
    comparison,
    current,
    comparison?.map((i) => profiles[i].name),
    home.page === "compare",
  ]);
  if (root.signature === signature) return;
  root.signature = signature;
  root.replaceChildren();
  if (!comparison) {
    const choosing = home.page === "compare";
    homeButton(root, choosing ? "Отмена" : "Сравнить", () => {
      if (choosing) return compareExitPage();
      home.beforeCompare = home.page;
      homePage("compare");
    });
    return;
  }
  comparison.forEach((i, n) => {
    const label = n === 0 ? "A" : "B";
    const b = homeButton(
      root,
      "",
      () => {
        if (home.stroke || current === i) return;
        switchProfile(i);
        fadeFrom = null;
      },
      i === current,
    );
    add(b, "b", label);
    add(b, "span", profiles[i].name);
    b.ariaLabel = label + " · " + profiles[i].name;
    b.dataset.variant = label;
  });
  const finish = homeButton(root, "Готово", () => {
    readComparison(null);
    store();
    homeSync();
    homeNote("Оба профиля сохранены");
    if (!lastStoreOK)
      homeNote("Не удалось сохранить. Экспортируйте профили в JSON.");
  });
  finish.id = "hCompareDone";
}
function endLayerSolo() {
  if (!soloLayer) return;
  soloLayer = null;
  hits = [];
  clearPressed();
  all.forEach(compile);
}
function layerInspector(root, layer) {
  const p = profile();
  add(root, "strong", layer.name, "hNow");
  const actions = add(root, "div", "", "hOptions");
  homeButton(
    actions,
    solo() === layer ? "Все слои" : "Только слой",
    () => {
      if (solo() === layer) endLayerSolo();
      else {
        soloLayer = layer;
        clearPressed();
        hits = [];
        fadeFrom = null;
        all.forEach(compile);
      }
      homeSync();
    },
    solo() === layer,
  ).disabled = !layer.pixels.some(Boolean);
  homeButton(
    actions,
    layer.locked ? "Снять защиту" : "Защитить",
    () => homeEdit(() => (layer.locked = !layer.locked)),
    !!layer.locked,
  );
  if (comparison) {
    const targetLetter = current === comparison[0] ? "B" : "A";
    homeButton(actions, "Копировать в " + targetLetter, () =>
      copyComparedLayer(layer),
    );
  }
  if (layer.locked) {
    add(root, "p", "Слой защищён от изменения.");
    return;
  }
  homeRange(root, "Непрозрачность", layer.opacity ?? 100, (value, first) => {
    homeEdit(
      () => {
        layer.opacity = value;
      },
      first,
      false,
    );
  });
  const row = homeGroup(root, "Наложение");
  for (const option of $("layerBlend").options) {
    homeButton(
      row,
      option.value ? option.textContent : "Авто",
      () =>
        homeEdit(() => {
          if (option.value) layer.blend = option.value;
          else delete layer.blend;
        }),
      (layer.blend ?? "") === option.value,
    );
  }
  homeButton(root, "Дублировать слой", () => {
    if (!homeGuard(null)) return;
    endLayerSolo();
    homeEdit(() => {
      const index = p.stack.indexOf(layer) + 1;
      const copy = structuredClone(layer);
      copy.name = layer.name.slice(0, 30) + " · копия";
      if (copy.role === "paint") copy.role = "zone";
      p.stack.splice(index, 0, copy);
      p.active = index;
      home.inspected = copy;
    });
  }).disabled = p.stack.length >= limitLayers;
}

// Copy through the destination's normal history. Never replace its existing
// paint or change its USB map, power, muted keys, or the source profile.
function copyComparedLayer(layer) {
  if (!comparison || !profile().stack.includes(layer) || home.stroke) return;
  const destination = comparison.find((i) => i !== current);
  const target = profiles[destination];
  if (target.stack.length >= limitLayers)
    return homeNote("В другом профиле заняты все восемь слоёв.");
  const copy = structuredClone(layer);
  const exists = (name) => target.stack.some((l) => l.name === name);
  for (let n = 2; exists(copy.name); n++)
    copy.name = layer.name.slice(0, 34) + " · " + n;
  if (copy.role === "paint" && target.stack.some((l) => l.role === "paint"))
    copy.role = "zone";
  const source = comparison[0] === current ? "A" : "B";
  switchProfile(destination);
  homeEdit((p) => {
    const firstResponse = p.stack.findIndex(homePure);
    const at =
      homePure(copy) || firstResponse === -1 ? p.stack.length : firstResponse;
    p.stack.splice(at, 0, copy);
    p.active = at;
    home.inspected = copy;
    if (homePure(copy)) home.selectedResponse = copy;
    else if (isArea(copy)) home.area = copy;
  });
  $("hLibrary")
    .querySelector(".inspected")
    ?.scrollIntoView({ block: "nearest" });
  homeNote(
    lastStoreOK
      ? "Слой из " + source + " добавлен · Ctrl+Z отменяет"
      : "Недостаточно места. Сохраните профиль в JSON.",
  );
}
