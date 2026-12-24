"use strict";

// Profiles keep physical key codes. LED indexes vary between the two Space layouts.
const knownCodes = new Set(
  ["68", "79"].flatMap((m) => layout(m).keys.map((k) => k.code)),
);
function validCodes(codes) {
  return (
    codes === undefined ||
    (Array.isArray(codes) &&
      codes.length > 0 &&
      codes.length <= knownCodes.size &&
      new Set(codes).size === codes.length &&
      codes.every((code) => knownCodes.has(code)))
  );
}
function zoneSpec(part) {
  const spec = {};
  for (const field of ["keys", "sourceKeys"]) {
    if (!validCodes(part[field])) throw Error("Некорректная группа клавиш");
    if (part[field]) spec[field] = [...part[field]].sort();
  }
  if (
    part.trigger !== undefined &&
    !["hold", "press", "release"].includes(part.trigger)
  )
    throw Error("Некорректный запуск");
  if (part.trigger && part.trigger !== "press") spec.trigger = part.trigger;
  return spec;
}
function targetIds(spec) {
  if (!spec?.keys) return null;
  return new Set(
    board.keys.filter((k) => spec.keys.includes(k.code)).flatMap((k) => k.ids),
  );
}
const gateCache = new WeakMap();
function gateEvents(codes, events) {
  if (!codes || !events.length) return events;
  if (!Array.isArray(codes)) return [];
  let frame = gateCache.get(events);
  if (!frame || frame.board !== board || frame.count !== events.length) {
    frame = { board, count: events.length, groups: new Map() };
    gateCache.set(events, frame);
  }
  if (!frame.groups.has(codes)) {
    const allowed = new Set(
      board.keys.filter((k) => codes.includes(k.code)).flatMap((k) => k.ids),
    );
    frame.groups.set(
      codes,
      events.filter((h) => h.ids.some((i) => allowed.has(i))),
    );
  }
  return frame.groups.get(codes);
}
function demoCodes(part) {
  const available = board.keys.filter(
    (k) => !part.sourceKeys || part.sourceKeys.includes(k.code),
  );
  const preferred = part.sourceKeys
    ? available
    : available.filter((k) => !part.keys || part.keys.includes(k.code));
  const pick = (code) => preferred.find((k) => k.code === code);
  if (!preferred.length) return [];
  if (pairedEffect(part.react))
    return [
      ...new Set([
        pick("KeyA") || preferred[0],
        pick("KeyL") || preferred.at(-1),
      ]),
    ];
  return [pick("KeyG") || preferred[Math.floor(preferred.length / 2)]];
}
function keyNames(codes) {
  if (!codes) return "все";
  return codes
    .map((c) => board.keys.find((k) => k.code === c)?.label || c)
    .join(" · ");
}
function syncLayerGate(layer) {
  const from = layer.sourceKeys;
  $("gateTitle").textContent =
    "Запуск · " + (from ? "клавиш " + from.length : "любая клавиша");
  $("gateTitle").title = keyNames(from);
  $("gateReset").disabled = !!layer.locked || !from;
  $("gateSelection").disabled =
    !!layer.locked ||
    !board.keys.some((k) => k.ids.some((i) => selected.has(i)));
}
function setLayerGate(codes) {
  if (locked() || !profile().stack.length) return;
  checkpoint();
  if (codes && codes.length < board.keys.length)
    activeLayer().sourceKeys = codes;
  else delete activeLayer().sourceKeys;
  refresh();
}
function trialSpec() {
  if (trial.mixing) return currentPart();
  return isTrialReactive() ? trial.pressZone : trial.motionZone;
}
function zoneReactive() {
  return trial.mixing ? currentPart()?.motion == null : isTrialReactive();
}
function syncZones() {
  const part = trialSpec();
  const btn = $("zoneOpen");
  btn.hidden = !part || !trial.cfg;
  if (!part) return;
  const n = part.keys
    ? board.keys.filter((k) => part.keys.includes(k.code)).length
    : null;
  const custom = !!(part.keys || part.sourceKeys || part.trigger);
  btn.classList.toggle("custom", custom);
  btn.querySelector("span").textContent =
    n == null ? "Клавиши" : "Клавиши · " + n;
  btn.title =
    "Подсветка · " +
    keyNames(part.keys) +
    (zoneReactive() ? "\nЗапуск · " + keyNames(part.sourceKeys) : "");
  if (
    n === 0 ||
    (part.sourceKeys &&
      !board.keys.some((k) => part.sourceKeys.includes(k.code)))
  )
    $("trialHint").textContent =
      "На этой модели нет выбранных клавиш. Измените группу.";
}
function syncDraft() {
  const d = trial.draft,
    src = d.field === "sourceKeys",
    codes = d[d.field];
  const visible = board.keys.filter((k) => codes.has(k.code));
  for (const [code, b] of trial.keys) {
    const marked = codes.has(code);
    b.classList.toggle("assigned", marked);
    b.setAttribute("aria-pressed", marked);
  }
  $("trialBoard").classList.toggle("settingSource", src);
  $("zoneTarget").setAttribute("aria-pressed", !src);
  $("zoneSource").setAttribute("aria-pressed", src);
  $("zoneCount").textContent = visible.length + " / " + board.keys.length;
  $("zoneSummary").textContent =
    visible.length === board.keys.length
      ? "Вся клавиатура"
      : visible.length
        ? visible.map((k) => k.label).join(" · ")
        : "Ничего не выбрано";
  $("zoneHint").textContent = src
    ? "Какие клавиши запускают отклик? Выберите их мышью или нажатием."
    : "Выберите клавиши мышью или нажатием. Проведите по нескольким сразу.";
  const empty = ["keys", "sourceKeys"].find(
    (f) => !board.keys.some((k) => d[f].has(k.code)),
  );
  $("zoneDone").disabled = !!empty;
  if (empty)
    $("zoneHint").textContent =
      empty === "keys"
        ? "Выберите хотя бы одну клавишу для подсветки."
        : "Выберите хотя бы одну клавишу для запуска.";
}
function openZoneEditor() {
  const spec = trialSpec();
  if (!spec) return;
  const codes = board.keys.map((k) => k.code);
  resetTrial();
  trial.draft = {
    field: "keys",
    keys: new Set(spec.keys || codes),
    sourceKeys: new Set(spec.sourceKeys || codes),
  };
  const active = zoneReactive();
  $("zoneSource").hidden = $("zoneTrigger").hidden = !active;
  $("zoneTrigger").value = spec.trigger || "press";
  $("zoneEditor").hidden = false;
  $("trialModel").disabled = true;
  $("trial").classList.add("mapping");
  const root = $("zoneChips");
  root.replaceChildren();
  for (const [name, re] of [
    ["Все", /.*/],
    ["Снять", null],
    ["WASD", /^Key[WASD]$/],
    ["Стрелки", /^Arrow/],
    ["Цифры", /^Digit/],
    ["F1–12", /^F\d/],
    ["Пробел", /^Space$/],
    ["Инверсия", false],
  ]) {
    const ids = re
      ? board.keys.filter((k) => re.test(k.code)).map((k) => k.code)
      : [];
    if (re && !ids.length) continue;
    const b = add(root, "button", name);
    b.onclick = () => {
      const d = trial.draft;
      d[d.field] = new Set(
        re === false ? codes.filter((c) => !d[d.field].has(c)) : ids,
      );
      syncDraft();
    };
  }
  syncDraft();
}
function finishZoneEditor(apply) {
  if (!trial?.draft) return;
  const d = trial.draft;
  if (apply && !$("zoneDone").disabled) {
    const spec = trialSpec();
    for (const f of ["keys", "sourceKeys"]) {
      if (board.keys.every((k) => d[f].has(k.code))) delete spec[f];
      else spec[f] = [...d[f]].sort();
    }
    if ($("zoneTrigger").value === "press") delete spec.trigger;
    else spec.trigger = $("zoneTrigger").value;
  }
  trial.draft = null;
  $("zoneEditor").hidden = true;
  $("trial").classList.remove("mapping");
  $("trialBoard").classList.remove("settingSource");
  for (const b of trial.keys.values()) {
    b.classList.remove("assigned");
    b.removeAttribute("aria-pressed");
  }
  if (apply && trial.mixing) commitMix();
  else showTrialMessage("");
  trialConnection();
  $("zoneOpen").focus({ preventScroll: true });
}
function markCode(code, add) {
  const d = trial.draft;
  const set = d[d.field];
  if (add === undefined && board.keys.every((k) => set.has(k.code)))
    set.clear();
  const on = add ?? !set.has(code);
  if (on) set.add(code);
  else set.delete(code);
  syncDraft();
  return on;
}
function startMark(k, e) {
  const d = trial.draft;
  if (d.stroke) return;
  d.stroke = {
    pointer: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    add: markCode(k.code),
    last: k.code,
  };
}
function moveMark(e) {
  const s = trial?.draft?.stroke;
  if (!s || s.pointer !== e.pointerId) return;
  const dx = e.clientX - s.x,
    dy = e.clientY - s.y;
  const steps = Math.max(
    1,
    Math.ceil(
      Math.hypot(dx, dy) / Math.max(4, $("trialBoard").clientWidth / 50),
    ),
  );
  for (let j = 1; j <= steps; j++) {
    const k = document
      .elementFromPoint(s.x + (dx * j) / steps, s.y + (dy * j) / steps)
      ?.closest(".trialKey");
    if (!k || k.dataset.code === s.last) continue;
    s.last = k.dataset.code;
    markCode(s.last, s.add);
  }
  s.x = e.clientX;
  s.y = e.clientY;
}
function endMark(e) {
  if (trial?.draft?.stroke?.pointer !== e.pointerId || !trial?.draft?.stroke)
    return;
  if (e.type === "pointerup") moveMark(e);
  trial.draft.stroke = null;
}
function editKeys(e) {
  if (trial.draft) {
    if (e.code === "Escape") {
      e.preventDefault();
      finishZoneEditor(false);
      return true;
    }
    if (
      e.code === "Tab" ||
      e.target.matches("select") ||
      (e.code === "Enter" && e.target.matches("button:focus-visible"))
    )
      return true;
    if (trial.keys.has(e.code)) {
      e.preventDefault();
      if (!e.repeat) markCode(e.code);
    }
    return true;
  }
  if (
    !trial.mixing ||
    !(e.ctrlKey || e.metaKey) ||
    e.altKey ||
    !["KeyY", "KeyZ"].includes(e.code)
  )
    return false;
  e.preventDefault();
  $(e.shiftKey || e.code === "KeyY" ? "mixRedo" : "mixUndo").click();
  return true;
}
function setupZones() {
  $("zoneOpen").onclick = openZoneEditor;
  $("zoneTarget").onclick = () => {
    trial.draft.field = "keys";
    syncDraft();
  };
  $("zoneSource").onclick = () => {
    trial.draft.field = "sourceKeys";
    syncDraft();
  };
  $("zoneDone").onclick = () => finishZoneEditor(true);
  $("zoneCancel").onclick = () => finishZoneEditor(false);
  $("gateSelection").onclick = () =>
    setLayerGate(
      board.keys
        .filter((k) => k.ids.some((i) => selected.has(i)))
        .map((k) => k.code),
    );
  $("gateReset").onclick = () => setLayerGate(null);
  $("trialBoard").addEventListener("pointermove", moveMark);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    $("trialBoard").addEventListener(type, endMark);
  $("trial").addEventListener("cancel", (e) => {
    if (trial?.draft) {
      e.preventDefault();
      finishZoneEditor(false);
    }
  });
}
