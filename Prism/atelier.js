"use strict";

// Geometry only. Keep the firmware's lamp indexes and logical coordinates intact.
function keyPosition(k) {
  if (model === "68") return k.x;
  if (k.code.startsWith("Arrow") || ["Insert", "Delete"].includes(k.code))
    return k.x + 1;
  if (k.y === 0 && k.x > 0)
    return k.x + (k.x >= 10 ? 0.75 : k.x >= 5.75 ? 0.5 : 0.25);
  return k.x;
}
function casePosition(x, zone, made) {
  return made
    ? x
    : zone === "Справа"
      ? x + 1
      : zone === "Панель"
        ? (x * 17) / 16
        : x;
}
const pairedEffect = (id) => [35, 38, 39, 42].includes(id);
function demoPartner(origin, mask) {
  const first = board.lamps[origin];
  let partner = null,
    max = 0;
  for (const key of board.keys) {
    const id = key.ids.find(
      (i) => !mask || (mask.has ? mask.has(i) : mask.includes(i)),
    );
    if (id == null) continue;
    const lamp = board.lamps[id];
    const distance = Math.hypot(first.x - lamp.x, first.y - lamp.y);
    if (distance > max) {
      partner = id;
      max = distance;
    }
  }
  return partner;
}
const zoneLabels = ["Слева", "Сзади", "Справа"];
let focusedZone = null;
function setZoneFocus(index) {
  focusedZone = index;
  for (const [j, card] of [...$("caseRows").children].entries())
    card.hidden = index !== null && index !== j;
  for (const b of document.querySelectorAll("[data-case-tab]"))
    b.setAttribute("aria-pressed", (index ?? -1) === +b.dataset.caseTab);
  for (const lamp of $("board").querySelectorAll(".focusStrip"))
    lamp.classList.remove("focusStrip");
  if (index == null) return;
  for (const { dot, l } of caseDots)
    if (l.zone === caseZones[index]) dot.classList.add("focusStrip");
  for (const i of all)
    if (board.lamps[i].zone === caseZones[index])
      leds[i].classList.add("focusStrip");
}
function closeZoneFocus() {
  if (focusedZone !== null) $("caseClose").click();
}
function focusZone(index) {
  if ($("casePanel").hidden) $("caseOpen").click();
  setZoneFocus(index);
  document.querySelector(".panels").scrollTop = 0;
  if (index === null) return;
  const ids = all.filter((i) => board.lamps[i].zone === caseZones[index]);
  if (ids.length) {
    changeTool("select");
    select(ids);
  }
  if (matchMedia("(max-width:980px)").matches)
    $("casePanel").scrollIntoView({ block: "nearest" });
}
function mountZoneShortcuts() {
  zoneLabels.forEach((name, j) => {
    const b = add($("groups"), "button", name);
    b.dataset.caseTab = j;
    b.title = "Настроить подсветку корпуса · " + caseZones[j];
    b.onclick = () => focusZone(j);
  });
}
function syncSelectionBar() {
  const show =
    !testing &&
    !playMode &&
    ["select", "box"].includes(tool) &&
    selected.size < all.length;
  $("selectionBar").hidden = !show;
  if ($("inkMenu").matches(":popover-open")) $("inkMenu").hidePopover();
  if (!show) return;
  const src = activeLayer(),
    ink = [...selected].some((i) => src.pixels[i]);
  $("splitInk").disabled =
    !ink || !!src.locked || profile().stack.length >= limitLayers;
  $("eraseInk").disabled = !ink || !!src.locked;
  $("pickSelection").disabled = !!src.locked;
  const btn = $("pickSelection");
  const color = config().colors[0];
  btn.querySelector("i").style.background = color;
  btn.querySelector("span").textContent = selected.size;
  btn.title = $("selected").textContent + " · Залить цветом";
  btn.ariaLabel = btn.title;
  $("customInk").value = color;
}
function splitSelection() {
  const p = profile(),
    src = activeLayer();
  if (
    locked() ||
    p.stack.length >= limitLayers ||
    ![...selected].some((i) => src.pixels[i])
  )
    return;
  checkpoint();
  // Split adjacent to the source, preserving the blend, mask and animation rate.
  const next = structuredClone(src);
  next.name = nextLayerName();
  for (const i of all) {
    if (selected.has(i)) src.pixels[i] = null;
    else next.pixels[i] = null;
  }
  p.stack.splice(p.active + 1, 0, next);
  activate(p.active + 1);
}
function ink(hex, asBrush = false) {
  $("inkMenu").hidePopover();
  if (locked()) return;
  const style = {
    ...defaults,
    fx: 9,
    react: 0,
    colors: [hex, hex, hex],
    level: 100,
  };
  if (asBrush) {
    brush = style;
    changeTool("brush");
  } else paintSelection(style, true);
  saveRecent(hex);
}
function setupInk() {
  $("eraseInk").onclick = () => paintSelection(null);
  $("splitInk").onclick = splitSelection;
  for (const hex of [
    "#fffaf1",
    "#ff6447",
    "#ffb14f",
    "#ffe779",
    "#7cf880",
    "#24eac7",
    "#53ceff",
    "#4270ff",
    "#a484ff",
    "#ff6db6",
  ]) {
    const b = add($("inks"), "button");
    b.style.background = hex;
    b.title = b.ariaLabel = "Залить " + hex;
    b.onclick = () => ink(hex);
  }
  $("applyInk").onclick = () => ink($("customInk").value);
  $("copyToBrush").onclick = () => ink($("customInk").value, true);
  $("inkMenu").onbeforetoggle = (e) => {
    if (e.newState !== "open") return;
    const r = $("pickSelection").getBoundingClientRect();
    const menu = $("inkMenu");
    menu.style.left =
      Math.max(8, Math.min(innerWidth - 228, r.right - 194)) + "px";
    menu.style.top =
      Math.max(
        8,
        Math.min(innerHeight - 220, r.top > 224 ? r.top - 214 : r.bottom + 6),
      ) + "px";
  };
  window.addEventListener("resize", () => {
    if ($("inkMenu").matches(":popover-open")) $("inkMenu").hidePopover();
  });
}
function filterShelf() {
  endPreview();
  const match = (s) => s.toLowerCase().replaceAll("ё", "е").trim();
  const text = match($("filterFX").value);
  for (const grid of [$("effects"), $("reactGrid")]) {
    for (const btn of grid.children)
      btn.hidden = !!text && !match(btn.textContent).includes(text);
    if (!grid.hidden)
      $("noFX").hidden = !!grid.querySelector("button:not([hidden])");
  }
  $("shelf").scrollTop = 0;
}
function resetShelf() {
  $("filterFX").value = "";
  filterShelf();
}
let draggedFX = null;
function clearDrop() {
  for (const el of $("board").querySelectorAll(".dropLED"))
    el.classList.remove("dropLED");
  $("board").classList.remove("dropField");
  $("newLayer").classList.remove("dropTarget");
}
function endFXDrag() {
  if (!draggedFX) return;
  draggedFX = null;
  clearDrop();
  $("hint").textContent = oldHint;
}
let oldHint = "";
function dropIds(e) {
  const led = e.target.closest(".led");
  if (!led) return [...selected];
  const i = +led.dataset.id;
  return selected.has(i) && selected.size < all.length ? [...selected] : [i];
}
function acceptFX(e, asLayer = false) {
  if (!draggedFX) return;
  e.preventDefault();
  const { id, reaction } = draggedFX;
  const ids = asLayer ? [...selected] : dropIds(e);
  endFXDrag();
  const layer = asLayer || wantsLayer(e);
  if (!layer && locked()) return;
  if (layer && profile().stack.length >= limitLayers)
    return notifyUser("Достигнут предел в 8 слоёв");
  changeTool("select");
  select(ids);
  if (layer) addEffectLayer(id, reaction);
  else {
    if (reaction) edit(reactChange(config(), id));
    else edit(motionChange(id));
    if (reaction || [10, 11].includes(id)) $("demo").click();
  }
}
function setupDrop() {
  for (const [grid, reaction] of [
    [$("effects"), false],
    [$("reactGrid"), true],
  ]) {
    [...grid.children].forEach((btn, i) => {
      const id = reaction ? i + 1 : motionIds[i];
      btn.draggable = true;
      btn.dataset.effect = id;
      btn.title += " · Перетащите на клавишу или выделение";
      if ((reaction && id >= 37) || (!reaction && id >= 57))
        btn.classList.add("latest");
      btn.ondragstart = (e) => {
        if (testing || playMode || drag) return e.preventDefault();
        endPreview();
        oldHint = $("hint").textContent;
        draggedFX = { id, reaction };
        e.dataTransfer.effectAllowed = "copy";
        e.dataTransfer.setData("text/plain", btn.textContent);
        $("hint").textContent =
          "На клавишу или выделение · На ＋ для нового слоя";
        if (!$("newLayer").disabled) $("newLayer").classList.add("dropTarget");
      };
      btn.ondragend = endFXDrag;
    });
  }
  const boardEl = $("board");
  boardEl.ondragover = (e) => {
    if (!draggedFX) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    const ids = dropIds(e);
    boardEl.classList.toggle("dropField", ids.length === all.length);
    const target = new Set(ids.length === all.length ? [] : ids);
    for (const i of all) leds[i].classList.toggle("dropLED", target.has(i));
  };
  boardEl.ondragleave = (e) => {
    if (!boardEl.contains(e.relatedTarget)) {
      boardEl.classList.remove("dropField");
      for (const el of boardEl.querySelectorAll(".dropLED"))
        el.classList.remove("dropLED");
    }
  };
  boardEl.ondrop = (e) => acceptFX(e);
  $("newLayer").ondragover = (e) => {
    if (draggedFX) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    }
  };
  $("newLayer").ondrop = (e) => acceptFX(e, true);
  window.addEventListener("blur", endFXDrag);
}
function setupAtelier() {
  setupInk();
  setupDrop();
  $("filterFX").oninput = filterShelf;
  $("clearFX").onclick = resetShelf;
  ["Все", ...zoneLabels].forEach((label, i) => {
    const b = add($("zoneTabs"), "button", label);
    b.dataset.caseTab = i - 1;
    b.onclick = () => focusZone(i ? i - 1 : null);
  });
}
