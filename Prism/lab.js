"use strict";

// Interpolate along the path in the order the LEDs were visited.
function rampPixel(s, t) {
  const rgb =
    t < 0.5
      ? mix(s.rgb[0], s.rgb[1], t * 2)
      : mix(s.rgb[1], s.rgb[2], t * 2 - 1);
  return {
    ...defaults,
    fx: 9,
    react: 0,
    colors: [hexOf(rgb), ...s.colors.slice(1)],
    level: s.level || 100,
  };
}
function paintStroke(stroke) {
  const stops = prepare(brush),
    ids = [...stroke.visited];
  const gradient = new Map();
  ids.forEach((id, j) => {
    const t = j / Math.max(1, ids.length - 1);
    gradient.set(id, rampPixel(stops, brush.reverse ? 1 - t : t));
  });
  for (const [id, pixel] of gradient) {
    const pair = stroke.mirror?.[id];
    for (const target of pair != null && !gradient.has(pair)
      ? [id, pair]
      : [id]) {
      if (mutedKeys.has(target)) setMuted(target, false);
      setPaint(target, pixel);
    }
  }
}

let scanTimer = null,
  scanBoard = null;
function stopScan() {
  clearInterval(scanTimer);
  scanTimer = null;
  $("scan").textContent = "Обход LED";
  for (const id of ["prev", "next", "reset", "probe", "scanZone"])
    $(id).disabled = false;
}
function setupScanZones() {
  scanBoard = board;
  const select = $("scanZone");
  select.replaceChildren(new Option("Все зоны", ""));
  for (const zone of new Set(board.lamps.map((l) => l.zone)))
    select.add(new Option(zone, zone));
}
function startScan() {
  if (!testing || scanTimer) return stopScan();
  const zone = $("scanZone").value;
  const order = all
    .filter((i) => !zone || board.lamps[i].zone === zone)
    .map((i) => profile().map[i])
    .sort((a, b) => a - b);
  if (!order.length) return;
  let index = 0;
  $("scan").textContent = "Стоп";
  for (const id of ["prev", "next", "reset", "probe", "scanZone"])
    $(id).disabled = true;
  $("probe").value = order[0];
  scanTimer = setInterval(() => {
    if (!testing || scanBoard !== board || ++index >= order.length)
      return stopScan();
    $("probe").value = order[index];
  }, 360);
}
function reportUSB() {
  const lines = [];
  for (const l of [link, pairLink]) {
    if (!l?.running) continue;
    const s = l.stats;
    lines.push(
      l.device.productName + " · " + s.confirmed + "/2 подтверждений запуска",
      s.frames +
        " кадров · " +
        s.reports +
        " пакетов · " +
        s.latency +
        " мс на кадр · заменено " +
        s.replaced,
    );
  }
  $("usbStats").textContent =
    lines.join("\n") ||
    (navigator.hid ? "Предпросмотр · USB не подключён" : "WebHID недоступен");
  $("zoneStats").textContent =
    ["Клавиши", ...caseZones]
      .map((z) => z + " · " + board.lamps.filter((l) => l.zone === z).length)
      .join("   /   ") +
    (model !== "68" && !housing ? "  ·  Для корпуса нужна карта Hive" : "");
}

let fadeFrom = null,
  lastColors = [],
  fadeStart = 0,
  fadeDuration = 0;
let idleScale = 1,
  idleTarget = 1,
  lastInput = performance.now(),
  lastCheck = 0,
  readingIdle = false;
function resetOutput() {
  stopScan();
  fadeFrom = null;
  lastColors = [];
}
function beginFade() {
  stopScan();
  fadeDuration = +$("fadeTime").value;
  fadeStart = performance.now();
  fadeFrom =
    fadeDuration && lastColors.length === board.lamps.length && !testing
      ? lastColors.slice()
      : null;
}
function wake() {
  lastInput = performance.now();
  idleTarget = 1;
}
async function checkIdle() {
  if (readingIdle) return;
  readingIdle = true;
  try {
    let seconds = Infinity;
    if (window.prismPC?.system) {
      try {
        seconds = await window.prismPC.system("idle");
      } catch {
        seconds = Infinity;
      }
    }
    const limit = +$("idleTime").value;
    const elapsed = Math.min((performance.now() - lastInput) / 1000, seconds);
    idleTarget = limit && elapsed >= limit ? +$("idleLevel").value / 100 : 1;
  } finally {
    readingIdle = false;
  }
}
function updateOutput(now) {
  if (fadeFrom && (testing || now - fadeStart >= fadeDuration)) fadeFrom = null;
  if (now - lastCheck > 500) {
    lastCheck = now;
    if ($("idleTime").value !== "0") checkIdle();
    if ($("studioDialog").open && $("health").open) reportUSB();
  }
  idleScale +=
    clamp(idleTarget - idleScale) * 0.52 -
    clamp(idleScale - idleTarget) * 0.115;
  if (Math.abs(idleScale - idleTarget) < 0.002) idleScale = idleTarget;
  if (testing) {
    const i = profile().map.indexOf(probe());
    const lamp = board.lamps[i];
    const label = lamp
      ? lamp.name + (mutedKeys.has(i) || profile().blackout ? " · выкл" : "")
      : "—";
    if ($("scanInfo").textContent !== label) $("scanInfo").textContent = label;
  }
}
function finalLight(rgb, i, now) {
  // Never bring a disabled LED back, even for one intermediate frame.
  if (fadeFrom) {
    const p = profile(),
      zone = board.lamps[i].zone,
      style = caseStyles[caseZones.indexOf(zone)];
    if (
      !p.blackout &&
      p.master &&
      !mutedKeys.has(i) &&
      !p.disabled.includes(zone) &&
      style?.mode !== "off" &&
      style?.level !== 0 &&
      fadeFrom[i]
    ) {
      const t = clamp((now - fadeStart) / fadeDuration);
      rgb = mix(fadeFrom[i], rgb, t * t * (3 - 2 * t)).map(Math.round);
    } else fadeFrom[i] = null;
  }
  lastColors[i] = rgb;
  return idleScale === 1 ? rgb : rgb.map((c) => Math.round(c * idleScale));
}
function setupOutput() {
  $("scan").onclick = startScan;
  $("health").ontoggle = () => {
    if ($("health").open) reportUSB();
  };
  $("openScan").onclick = () => {
    $("studioDialog").close();
    if (!testing) $("cal").click();
    if (!scanTimer) startScan();
  };
  $("idleHelp").textContent = window.prismPC?.system
    ? "Учитывается активность во всей системе. Нажатия не записываются."
    : "В Lite учитывается только активность в окне редактора.";
  for (const type of ["keydown", "pointerdown", "pointermove", "wheel"])
    window.addEventListener(type, wake, { passive: true });
  for (const id of ["idleTime", "idleLevel", "fadeTime"]) {
    const el = $(id);
    try {
      const raw = localStorage.getItem("prism." + id);
      if (
        raw != null &&
        (el.type === "range" || [...el.options].some((o) => o.value === raw))
      )
        el.value = raw;
    } catch {}
    el.oninput = () => {
      $("idleVal").value = $("idleLevel").value + "%";
      $("idleLevel").disabled = $("idleTime").value === "0";
      saveLocal(id, +el.value);
      wake();
    };
  }
  $("idleLevel").oninput();
}

// The designer has a private clock and hit buffer. No preview goes to USB.
function setupLab() {
  setupOutput();
  const dlg = $("lab"),
    canvas = $("labPreview"),
    ctx = canvas.getContext("2d");
  const controls = {},
    stops = [];
  let style,
    sample,
    started = 0,
    raf,
    previewBoard,
    points,
    shapes;
  for (const id of motionIds)
    if (![10, 11].includes(id)) $("labFX").add(new Option(fxName(id), id));
  reactions.forEach((name, id) => $("labReact").add(new Option(name, id)));
  for (const option of $("blend").options)
    $("labBlend").add(option.cloneNode(true));
  for (let n = 0; n < 3; n++) {
    const c = add($("labStops"), "input");
    c.type = "color";
    c.ariaLabel = "Цвет " + (n + 1);
    stops.push(c);
  }
  for (const [id, title] of Object.entries({
    ...sliders,
    opacity: "Непрозрачность",
  })) {
    const label = add($("labParams"), "label", title);
    const input = add(label, "input");
    input.type = "range";
    input.max = id === "angle" ? 360 : 100;
    input.min = 0;
    input.id = "lab-" + id;
    controls[id] = input;
    add(label, "output");
  }
  function update() {
    const react = +$("labReact").value;
    $("labOnly").disabled = !react;
    if (!react) $("labOnly").checked = false;
    $("labHit").disabled = !react;
    style = {
      fx: +$("labFX").value,
      react,
      only: $("labOnly").checked,
      blend: $("labBlend").value,
      colors: stops.map((el) => el.value),
    };
    for (const [id, input] of Object.entries(controls)) {
      style[id] = +input.value;
      input.nextElementSibling.value =
        input.value + (id === "angle" ? "°" : "%");
      tintRange(input);
    }
    sample = prepare(style);
    $("labApply").disabled = profile().stack.length >= limitLayers;
    $("labStatus").textContent = $("labApply").disabled
      ? "Уже 8 слоёв. Удалите один, чтобы добавить новый."
      : "Предпросмотр слоя на выделении. На USB изменения уйдут после добавления.";
  }
  function draw(now) {
    if (!dlg.open) return;
    const t = Math.max(0, (now - started) / 1000);
    const events = points.map((id, j) => ({
      ...board.lamps[id],
      ids: [id],
      time: t - (t % 2.6) + j * 0.16,
      up: t - (t % 2.6) + 1.2,
    }));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const [id, x, y, w, h, r] of shapes) {
      const under = renderPixel(compiled[id], id, []);
      const top = selected.has(id)
        ? color(sample, board.lamps[id], id, t, events)
        : null;
      const rgb = top
        ? composite(
            under,
            top,
            compiled[id] ? style.blend : "normal",
            style.opacity,
          )
        : under;
      ctx.fillStyle =
        mutedKeys.has(id) || !rgb.some(Boolean)
          ? "#282b30"
          : "rgb(" + rgb.join(",") + ")";
      ctx.globalAlpha = top ? 1 : 0.27;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(draw);
  }
  dlg.onclose = () => cancelAnimationFrame(raf);
  dlg.oninput = update;
  $("labFX").oninput = () => {
    const fx = +$("labFX").value;
    if (fx >= reelStart)
      stops.forEach((el, i) => (el.value = fxPalette(fx)[i]));
  };
  $("labHit").onclick = () => (started = performance.now());
  $("openLab").onclick = () => {
    if ($("studioDialog").open) $("studioDialog").close();
    endPreview();
    previewBoard = board;
    const s = config();
    $("labFX").value =
      motionIds.includes(s.fx) && ![10, 11].includes(s.fx) ? s.fx : 9;
    $("labReact").value = [10, 11].includes(s.fx) ? s.fx - 9 : s.react;
    $("labBlend").value = s.blend ?? "normal";
    $("labOnly").checked = !!s.only || [10, 11].includes(s.fx);
    $("labName").value = "";
    for (const [id, input] of Object.entries(controls))
      input.value = s[id] ?? 100;
    stops.forEach((el, i) => (el.value = s.colors[i]));
    shapes = [];
    const rowHeight = model === "68" ? 60 : 53;
    for (const k of board.keys)
      k.ids.forEach((id, j) => {
        const w = (k.w * 56) / k.ids.length;
        shapes.push([
          id,
          32 + k.x * 56 + j * w,
          44 + k.y * rowHeight,
          w - 4,
          rowHeight - 5,
          7,
        ]);
      });
    for (const [idx, zone] of caseZones.entries()) {
      const ids = all.filter((i) => board.lamps[i].zone === zone);
      ids.forEach((id) => {
        const l = board.lamps[id];
        if (idx === 1)
          shapes.push([
            id,
            30 + clamp(l.x / 16) * 888,
            7 + clamp(l.y + 1) * 32,
            10,
            5,
            2,
          ]);
        else
          shapes.push([
            id,
            idx ? 939 : 10,
            44 + clamp(l.y / (model === "68" ? 5 : 6.28)) * 318,
            9,
            13,
            3,
          ]);
      });
    }
    const keys = board.keys
      .flatMap((k) => k.ids)
      .filter((id) => selected.has(id));
    const pool = keys.length ? keys : [...selected];
    points = [
      ...new Set([0.4, 0.62].map((f) => pool[Math.floor(pool.length * f)])),
    ];
    $("labCount").textContent =
      selected.size + " LED · " + $("model").selectedOptions[0].textContent;
    update();
    dlg.showModal();
    started = performance.now();
    raf = requestAnimationFrame(draw);
  };
  $("labApply").onclick = () => {
    if (board !== previewBoard || profile().stack.length >= limitLayers) return;
    const layer = emptyLayer(
      all.length,
      $("labName").value.trim() ||
        (style.only ? reactions[style.react] : fxName(style.fx)),
    );
    for (const i of selected) layer.pixels[i] = structuredClone(style);
    if (testing) $("cal").click();
    checkpoint();
    profile().stack.push(layer);
    activate(profile().stack.length - 1);
    dlg.close();
    if (style.react) $("demo").click();
  };
}
