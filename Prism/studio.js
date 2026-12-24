"use strict";
const limitLayers = 8;
const emptyLayer = (n, name) => ({
  name,
  enabled: true,
  pixels: Array(n).fill(null),
});
// Empty stacks have no active index. The read-only placeholder is never saved.
const vacant = Object.freeze({
  name: "",
  enabled: true,
  pixels: Object.freeze([]),
});
const activeLayer = () => profile().stack[profile().active] ?? vacant;
function ensureLayer(name = "Слой 1") {
  const p = profile();
  if (!p.stack.length) {
    p.stack.push(emptyLayer(all.length, name));
    p.active = 0;
  }
  return activeLayer();
}
function nextLayerName() {
  const names = profile().stack.map((l) => l.name);
  let n = 1;
  while (names.includes("Слой " + n)) n++;
  return "Слой " + n;
}

function upgrade(p, n) {
  if (p.stack === undefined) {
    if (p.paint === undefined) {
      p.paint = p.settings.map((s) => (s?.part === "ink" ? s : null));
      p.settings = p.settings.map((s) =>
        s?.part === "ink"
          ? { ...s, fx: 9, react: 0, level: 0, part: "back" }
          : s,
      );
      p.background = true;
    }
    p.stack = [{ name: "Слой 1", enabled: true, pixels: p.paint }];
    delete p.paint;
    p.master = 100;
    p.disabled = [];
    p.active = 0;
  }
  if (
    (p.blackout !== undefined && typeof p.blackout !== "boolean") ||
    (p.syncCase !== undefined && typeof p.syncCase !== "boolean") ||
    !validClip(p.clip, n) ||
    !validCase(p.shell) ||
    !Array.isArray(p.stack) ||
    (p.offKeys !== undefined &&
      (!Array.isArray(p.offKeys) ||
        p.offKeys.length > n ||
        new Set(p.offKeys).size !== p.offKeys.length ||
        !p.offKeys.every((id) => Number.isInteger(id) && id >= 0 && id < n))) ||
    p.stack.length > limitLayers ||
    !Number.isInteger(p.active) ||
    (p.stack.length ? !p.stack[p.active] : p.active !== -1) ||
    typeof p.background !== "boolean" ||
    !Number.isInteger(p.master) ||
    p.master < 0 ||
    p.master > 100 ||
    !Array.isArray(p.disabled) ||
    !p.disabled.every((z) =>
      ["Клавиши", "Панель", "Слева", "Справа"].includes(z),
    ) ||
    !p.stack.every(
      (l) =>
        l &&
        typeof l.name === "string" &&
        l.name.length <= 40 &&
        typeof l.enabled === "boolean" &&
        validLayer(l, n) &&
        (l.blend === undefined || blendModes.includes(l.blend)) &&
        (l.opacity === undefined || percent(l.opacity)) &&
        Array.isArray(l.pixels) &&
        l.pixels.length === n,
    )
  )
    throw Error("Некорректные слои");
  return [
    ...p.settings,
    ...p.stack.flatMap((l) => l.pixels.filter((s) => s !== null)),
  ];
}
function visible(i, top = profile().stack.length - 1) {
  const p = profile();
  for (let j = top; j >= 0; j--) {
    const layer = p.stack[j];
    if (
      showsLayer(layer, i) &&
      layer.opacity !== 0 &&
      layer.pixels[i]?.opacity !== 0 &&
      layer.pixels[i]
    )
      return layer.pixels[i];
  }
  return p.background && !solo() ? p.settings[i] : null;
}
function compile(i) {
  compiled[i] = composeAt(i);
}
function composeAt(i, override = null, onBase = false) {
  const p = profile();
  let cfg =
    p.background && !solo()
      ? prepare(onBase && override ? override : p.settings[i])
      : null;
  for (const layer of p.stack) {
    const editing = override && !onBase && layer === p.stack[p.active];
    const s = editing ? override : layer.pixels[i];
    if (!showsLayer(layer, i) || !s || layer.opacity === 0 || s.opacity === 0)
      continue;
    const next = prepare({
      ...s,
      delayMs: layer.delayMs || 0,
      durationMs: layer.durationMs || 0,
      speed: (s.speed * (layer.rate ?? 100)) / 100,
      angle: s.angle + (layer.rotation ?? 0),
      reverse: !!s.reverse !== !!layer.rev,
    });
    next.gate=layer.sourceKeys;
    next.blend = layer.blend ?? s.blend;
    next.opacity = ((layer.opacity ?? 100) * (s.opacity ?? 100)) / 100;
    if (cfg && (next.opacity < 100 || (next.blend && next.blend !== "normal")))
      next.under = cfg;
    cfg = next;
  }
  if (!p.stack.length && override && !onBase) {
    const next = prepare(override);
    next.under = cfg;
    return next;
  }
  return cfg;
}
function renderPixel(cfg, i, events = hits) {
  if (!cfg) return [0, 0, 0];
  // Prepared settings are replaced on edit. Flat swatches can reuse their idle RGB.
  const flat = cfg.fx === 9 && (!events.length || !cfg.react);
  const rgb = flat
    ? (cfg.idle ??= color(cfg, board.lamps[i], i, clock, []))
    : color(cfg, board.lamps[i], i, clock, gateEvents(cfg.gate,events));
  return cfg.under || (cfg.opacity ?? 100) < 100
    ? composite(
        renderPixel(cfg.under, i, events),
        rgb,
        cfg.under ? cfg.blend : "normal",
        cfg.opacity ?? 100,
      )
    : rgb;
}
function activate(index) {
  soloLayer = null;
  profile().active = index;
  tool = "select";
  const own = all.filter((i) => activeLayer().pixels[i]);
  if (own.length) selected = new Set(own);
  refresh();
}
function stackAction(action) {
  const p = profile(),
    i = p.active,
    src = activeLayer();
  if (!["new", "copy"].includes(action) && locked()) return;
  if ((action === "new" || action === "copy") && p.stack.length >= limitLayers)
    return;
  if (action !== "new" && !p.stack.length) return;
  if (
    (action === "raise" && i === p.stack.length - 1) ||
    (action === "lower" && i === 0)
  )
    return;
  if (action === "rename") {
    return askName("Название слоя", src.name, 40, (value) => {
      checkpoint();
      src.name = value;
      refresh();
    });
  }
  checkpoint();
  switch (action) {
    case "new":
      p.stack.push(emptyLayer(all.length, nextLayerName()));
      $("ontoLayer").checked = false;
      activate(p.stack.length - 1);
      break;
    case "copy":
      p.stack.splice(i + 1, 0, {
        ...structuredClone(src),
        locked: false,
        name: (src.name + " · копия").slice(0, 40),
      });
      activate(i + 1);
      break;
    case "delete":
      p.stack.splice(i, 1);
      activate(p.stack.length ? Math.max(0, i - 1) : -1);
      break;
    default: {
      const dest = i + (action === "raise" ? 1 : -1);
      p.stack.splice(i, 1);
      p.stack.splice(dest, 0, src);
      p.active = dest;
      refresh();
    }
  }
}
function setupStudio() {
  for (const [id, action] of Object.entries({
    newLayer: "new",
    copyLayer: "copy",
    rename: "rename",
    deleteLayer: "delete",
    raise: "raise",
    lower: "lower",
  }))
    $(id).onclick = () => stackAction(action);
  let adjusting = false;
  $("master").oninput = (e) => {
    if (!adjusting) checkpoint();
    adjusting = true;
    profile().master = +e.target.value;
    $("masterVal").value = profile().master + "%";
    store();
  };
  $("master").onchange = () => (adjusting = false);
  try {
    if (localStorage.getItem("prism.render") === "outline") {
      $("board").classList.remove("solid");
      $("renderMode").textContent = "Контур";
    }
  } catch {}
  $("renderMode").onclick = () => {
    const full = $("board").classList.toggle("solid");
    $("renderMode").textContent = full ? "Заливка" : "Контур";
    try {
      localStorage.setItem("prism.render", full ? "solid" : "outline");
    } catch {}
  };
  $("reverse").onclick = () => edit({ reverse: !config().reverse });
  for (const [i, symbol] of [..."→↘↓↙←↖↑↗"].entries()) {
    const b = add($("directions"), "button", symbol);
    b.title = i * 45 + "°";
    b.onclick = () => edit({ angle: i * 45 });
  }
  initPicker();
}
function renderRail() {
  renderConsole();
  const p = profile();
  $("master").value = p.master;
  $("masterVal").value = p.master + "%";
  $("newLayer").disabled = $("copyLayer").disabled =
    p.stack.length >= limitLayers;
  $("raise").disabled = p.active === p.stack.length - 1;
  $("lower").disabled = p.active <= 0;
  $("copyLayer").disabled ||= !p.stack.length;
  $("deleteLayer").disabled = $("rename").disabled = !p.stack.length;
  $("emptyStack").hidden = !!p.stack.length;
  $("layerCount").textContent = p.stack.length + " / " + limitLayers;
  $("layerLevel").hidden ||= !p.stack.length;
  $("stack").hidden = !p.stack.length;
  $("layerActions").hidden = !p.stack.length;
  const stack = $("stack");
  const sig = JSON.stringify([
    p.active,
    tool === "base",
    ...p.stack.map((l) => [
      l.name,
      l.enabled,
      l.group,
      l.locked,
      !!l.mask,
      l === solo(),
      l.pixels.filter(Boolean).length,
      l.pixels.find(Boolean)?.colors,
    ]),
  ]);
  if (stack.signature !== sig) {
    const reveal = stack.activeIndex !== p.active;
    stack.activeIndex = p.active;
    stack.signature = sig;
    stack.replaceChildren();
    p.stack.forEach((layer, i) => {
      const r = add(stack, "div", "", "layerRow");
      r.classList.toggle("muted", !layer.enabled);
      r.classList.toggle("picked", tool !== "base" && p.active === i);
      const b = add(r, "button", "", "layerName");
      const sw = add(b, "i");
      sw.style.background = layer.enabled
        ? "linear-gradient(135deg," +
          (layer.pixels.find(Boolean)?.colors || ["#424452", "#232530"]).join(
            ",",
          ) +
          ")"
        : "#272932";
      const name = add(
        b,
        "span",
        (layer === solo() ? "S · " : "") +
          (layer.mask ? "◩ " : "") +
          layer.name,
      );
      if (layer.group) name.dataset.group = layer.group;
      b.title = [layer.group, layer.name, layer.locked ? "Заблокирован" : ""]
        .filter(Boolean)
        .join(" · ");
      add(b, "small", layer.pixels.filter(Boolean).length);
      b.onclick = () => activate(i);
      const lock = add(r, "button", "", "padlock");
      lock.innerHTML =
        '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="' +
        (layer.locked ? "M8 10V7a4 4 0 0 1 8 0v3" : "M8 10V7a4 4 0 0 1 8 0") +
        '"/></svg>';
      lock.title =
        (layer.locked ? "Разблокировать " : "Заблокировать ") + layer.name;
      lock.setAttribute("aria-label", lock.title);
      lock.setAttribute("aria-pressed", !!layer.locked);
      lock.onclick = () => {
        checkpoint();
        layer.locked = !layer.locked;
        refresh();
      };
      const eye = add(r, "button", "", "eye");
      eye.innerHTML =
        '<svg viewBox="0 0 24 24"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>' +
        (layer.enabled ? "" : '<path d="M3 3l18 18"/>') +
        "</svg>";
      eye.title = (layer.enabled ? "Скрыть " : "Показать ") + layer.name;
      eye.setAttribute("aria-label", eye.title);
      eye.title +=
        " · Shift для соло" + (layer.group ? " · Alt для группы" : "");
      eye.onclick = (event) => {
        if (event.shiftKey) {
          soloLayer = solo() === layer ? null : layer;
          refresh();
          return;
        }
        checkpoint();
        soloLayer = null;
        if (layer.group && event.altKey) {
          const on = !layer.enabled;
          for (const other of p.stack)
            if (other.group === layer.group) other.enabled = on;
        } else activeToggle(i);
        refresh();
      };
      bindLayerRow(r, b, i);
      stack.prepend(r);
    });
    if (reveal) {
      const picked = stack.querySelector(".picked");
      if (picked) {
        const y =
          picked.getBoundingClientRect().top -
          stack.getBoundingClientRect().top;
        if (y < 0 || y + picked.offsetHeight > stack.clientHeight)
          stack.scrollTop += y;
      }
    }
  }
  const zones = $("zones");
  const keys = [...new Set(board.lamps.map((l) => l.zone))];
  const key = keys.join() + ":" + p.disabled.join();
  if (zones.signature !== key) {
    zones.signature = key;
    zones.replaceChildren();
    for (const zone of keys) {
      const btn = add(zones, "button", zone);
      btn.setAttribute("role", "switch");
      btn.setAttribute("aria-checked", !p.disabled.includes(zone));
      add(btn, "i");
      btn.onclick = () => {
        checkpoint();
        const state = profile();
        state.disabled = state.disabled.includes(zone)
          ? state.disabled.filter((z) => z !== zone)
          : [...state.disabled, zone];
        sync();
        store();
      };
    }
  }
  const s = config();
  $("reverse").classList.toggle("active", !!s.reverse);
  Array.from($("directions").children).forEach((el, i) =>
    el.classList.toggle("active", s.angle % 360 === 45 * i),
  );
  syncPicker(s);
}
function activeToggle(i) {
  profile().stack[i].enabled = !profile().stack[i].enabled;
}
let stopIndex = 0,
  hue = 175,
  recent = [],
  dragging = false,
  remembered = null;
function hsv(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((s) => parseInt(s, 16) / 255);
  const max = Math.max(r, g, b),
    d = max - Math.min(r, g, b);
  return [
    !d
      ? hue
      : ((max === r
          ? (g - b) / d
          : max === g
            ? 2 + (b - r) / d
            : 4 + (r - g) / d) *
          60 +
          360) %
        360,
    max ? d / max : 0,
    max,
  ];
}
function hexOf(rgb) {
  return (
    "#" +
    rgb
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function fromHSV(h, s, v) {
  return hexOf(
    [5, 3, 1].map((n) => {
      const k = (n + h / 60) % 6;
      return 255 * v * (1 - s * Math.max(0, Math.min(1, k, 4 - k)));
    }),
  );
}
function saveRecent(hex) {
  if (!validHex(hex)) return;
  recent = [hex, ...recent.filter((c) => c !== hex)].slice(0, 9);
  try {
    localStorage.setItem("prism.recent", JSON.stringify(recent));
  } catch {}
  drawRecent();
}
function drawRecent() {
  $("recent").replaceChildren();
  for (const hex of recent) {
    const b = add($("recent"), "button");
    b.style.background = hex;
    b.title = hex;
    b.onclick = () => paintColor(hex, true);
  }
  if (!recent.length)
    add($("recent"), "span", "Здесь появятся выбранные цвета");
}
function paintColor(hex, record) {
  const colors = config().colors.slice();
  colors[stopIndex] = hex;
  edit({ colors }, record);
}
function initPicker() {
  try {
    const values = JSON.parse(localStorage.getItem("prism.recent"));
    if (Array.isArray(values)) recent = values.filter(validHex).slice(0, 9);
  } catch {}
  drawRecent();
  Array.from($("colors").children).forEach((el, i) => {
    const [picker, field] = el.children;
    const activateStop = () => {
      stopIndex = i;
      syncPicker(config());
    };
    el.onpointerdown = activateStop;
    field.onfocus = activateStop;
    picker.onchange = () => saveRecent(picker.value);
    field.addEventListener("change", () => saveRecent(config().colors[i]));
  });
  for (const [i, name] of [..."RGB"].entries()) {
    const label = add($("channels"), "label", name);
    const input = add(label, "input");
    input.type = "number";
    input.min = 0;
    input.max = 255;
    input.ariaLabel = name;
    input.onchange = () => {
      const rgb = config()
        .colors[stopIndex].slice(1)
        .match(/../g)
        .map((h) => parseInt(h, 16));
      rgb[i] = +input.value;
      const hex = hexOf(rgb);
      paintColor(hex, true);
      saveRecent(hex);
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter") input.blur();
    };
  }
  const area = $("sv");
  function move(e, record) {
    const box = area.getBoundingClientRect();
    const s = clamp((e.clientX - box.x) / box.width),
      v = clamp(1 - (e.clientY - box.y) / box.height);
    remembered = [s, v];
    paintColor(fromHSV(hue, s, v), record);
  }
  area.onpointerdown = (e) => {
    if (e.button) return;
    dragging = true;
    area.setPointerCapture(e.pointerId);
    move(e, true);
  };
  area.onpointermove = (e) => {
    if (dragging) move(e, false);
  };
  area.onlostpointercapture = () => {
    dragging = false;
    saveRecent(config().colors[stopIndex]);
  };
  area.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    e.stopPropagation();
    const [, s, v] = hsv(config().colors[stopIndex]);
    const step = e.shiftKey ? 0.1 : 0.01;
    paintColor(
      fromHSV(
        hue,
        clamp(
          s +
            (e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0),
        ),
        clamp(
          v + (e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0),
        ),
      ),
      true,
    );
  };
  let moving = false;
  $("hue").oninput = (e) => {
    const [, s, v] = hsv(config().colors[stopIndex]);
    hue = +e.target.value;
    dragging = true;
    remembered = [s, v];
    paintColor(fromHSV(hue, s, v), !moving);
    dragging = false;
    moving = true;
  };
  $("hue").onchange = () => {
    moving = false;
    saveRecent(config().colors[stopIndex]);
  };
}
function syncPicker(s) {
  const hex = s.colors[stopIndex];
  const [h, sat, val] = hsv(hex);
  if (!dragging) hue = h;
  $("hue").value = Math.round(hue);
  $("sv").style.setProperty("--h", hue);
  const marker = $("sv").firstElementChild;
  marker.style.left = 100 * (dragging ? remembered[0] : sat) + "%";
  marker.style.top = 100 * (1 - (dragging ? remembered[1] : val)) + "%";
  marker.style.background = hex;
  Array.from($("colors").children).forEach((l, i) =>
    l.classList.toggle("active", i === stopIndex),
  );
  Array.from($("channels").querySelectorAll("input")).forEach(
    (el, i) => (el.value = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)),
  );
}
