"use strict";
let soloLayer = null,
  sequenceRGB = null,
  clipIndex = 0,
  scrub = false,
  clipStart = 0;
const solo = () => (profile().stack.includes(soloLayer) ? soloLayer : null);
const showsLayer = (layer, id) =>
  (solo() ? layer === soloLayer : layer.enabled) &&
  (!layer.mask || layer.mask.includes(id));
function locked(any = false) {
  if (any ? profile().stack.some((l) => l.locked) : activeLayer().locked) {
    notifyUser(
      any
        ? "Сначала разблокируйте слои в их свойствах"
        : "Слой заблокирован · свойства слоя",
    );
    return true;
  }
  return false;
}
function validLayer(l, n) {
  return (
    validCodes(l.sourceKeys) &&
    (l.group === undefined ||
      (typeof l.group === "string" && l.group.length <= 24)) &&
    ["locked", "rev"].every(
      (k) => l[k] === undefined || typeof l[k] === "boolean",
    ) &&
    [
      ["rotation", 360],
      ["delayMs", 2000],
      ["durationMs", 5000],
      ["rate", 200],
    ].every(
      ([k, max]) =>
        l[k] === undefined ||
        (Number.isInteger(l[k]) && l[k] >= 0 && l[k] <= max),
    ) &&
    (l.mask === undefined ||
      (Array.isArray(l.mask) &&
        l.mask.length <= n &&
        new Set(l.mask).size === l.mask.length &&
        l.mask.every((i) => Number.isInteger(i) && i >= 0 && i < n)))
  );
}
function fxPalette(id) {
  return (
    [
      ["#ffb070", "#ae53ff", "#5c81ff"],
      ["#00ffe1", "#5328ff", "#ff4999"],
      ["#131542", "#817cff", "#e0ffff"],
      ["#05ffac", "#9242ff", "#eafffc"],
      ["#0c1828", "#8eacc8", "#fff6de"],
      ["#142088", "#00ffc5", "#be4aff"],
      ["#ffffff", "#ffd344", "#fb2456"],
      ["#020839", "#0358a7", "#51fff7"],
      fullRGB,
      ["#0823ff", "#007bff", "#00fffb"],
      ["#00eaea", "#ff00ea", "#3524ff"],
      fullRGB,
      fullRGB,
      ["#59ffec", "#b59dff", "#ff64d1"],
      ["#00ffc4", "#388cff", "#cd55ff"],
      ["#121823", "#8392ac", "#fffcf2"],
      ["#a6ffe0", "#14db9e", "#7057ff"],
      ["#080e20","#539ae6","#fff8e6"],
      ["#00ffde","#347aff","#ff32a0"],
    ][id - 42] || fullRGB
  );
}
function readNames(key) {
  try {
    const names = JSON.parse(localStorage.getItem("prism." + key));
    if (Array.isArray(names)) return names.filter((x) => typeof x === "string");
  } catch {}
  return [];
}
function saveLocal(key, value) {
  try {
    localStorage.setItem("prism." + key, JSON.stringify(value));
  } catch {
    notifyUser("Не удалось сохранить настройки");
  }
}
function rememberPreset(name) {
  saveLocal(
    "history",
    [name, ...readNames("history").filter((n) => n !== name)].slice(0, 12),
  );
}
function toggleStar(name) {
  const list = readNames("stars");
  saveLocal(
    "stars",
    list.includes(name) ? list.filter((n) => n !== name) : [name, ...list],
  );
}
function boxDrag(e) {
  const left = Math.min(drag.x, e.clientX),
    top = Math.min(drag.y, e.clientY),
    right = Math.max(drag.x, e.clientX),
    bottom = Math.max(drag.y, e.clientY);
  const box = $("marquee");
  box.hidden = false;
  Object.assign(box.style, {
    left: left + "px",
    top: top + "px",
    width: right - left + "px",
    height: bottom - top + "px",
  });
  const ids = new Set(drag.set);
  leds.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    if (
      r.right >= left &&
      r.left <= right &&
      r.bottom >= top &&
      r.top <= bottom
    )
      drag.remove ? ids.delete(i) : ids.add(i);
  });
  select([...ids]);
}
function proToggle(id, on) {
  $(id).classList.toggle("active", !!on);
  $(id).setAttribute("aria-pressed", !!on);
}
function syncPro() {
  const l = activeLayer(),
    p = profile(),
    lock = !!l.locked;
  for (const id of ["rename", "deleteLayer", "raise", "lower"])
    $(id).disabled ||= lock;
  for (const id of ["layerBlend", "layerOpacity"]) $(id).disabled = lock;
  syncLayerGate(l);
  $("layerTitle").textContent = l.name;
  $("lock").textContent = lock ? "Разблокировать" : "Заблокировать";
  proToggle("lock", lock);
  proToggle("solo", solo() === l);
  proToggle("revLayer", l.rev);
  proToggle("layerOptions", lock || l.mask || solo() || l.group);
  for (const id of [
    "revLayer",
    "rate",
    "rotation",
    "delayMs",
    "durationMs",
    "mask",
    "maskAdd",
    "maskCut",
    "maskFlip",
    "joinGroup",
    "groupName",
  ])
    $(id).disabled = lock;
  $("unmask").disabled = lock || !l.mask;
  $("maskTitle").textContent =
    "Маска · " + (l.mask ? l.mask.length + " LED" : "нет");
  for (const [id, value, suffix] of [
    ["rate", l.rate ?? 100, "%"],
    ["rotation", l.rotation ?? 0, "°"],
    ["delayMs", l.delayMs ?? 0, " мс"],
    ["durationMs", l.durationMs ?? 0, " мс"],
  ]) {
    $(id).value = value;
    $(id + "Val").textContent =
      id === "durationMs" && !value ? "Авто" : value + suffix;
    tintRange($(id));
  }
  $("toggleGroup").disabled = !l.group;
  $("toggleGroup").textContent =
    l.group && p.stack.some((x) => x.group === l.group && x.enabled)
      ? "Скрыть"
      : "Показать";
  $("syncCase").checked = !!p.syncCase;
  syncClip();
}
function setupPro() {
  document
    .querySelectorAll("[data-close]")
    .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
  $("layerOptions").onclick = () => {
    $("groupName").value = activeLayer().group || "";
    $("groupsList").replaceChildren(
      ...Array.from(
        new Set(
          profile()
            .stack.map((l) => l.group)
            .filter(Boolean),
        ),
        (v) => new Option(v, v),
      ),
    );
    $("layerDialog").showModal();
  };
  $("reflect").onclick = () =>
    proToggle("reflect", !$("reflect").classList.contains("active"));
  $("solo").onclick = () => {
    soloLayer = solo() ? null : activeLayer();
    scrub = false;
    refresh();
  };
  for (const [id, change] of Object.entries({
    lock: (l) => (l.locked = !l.locked),
    revLayer: (l) => (l.rev = !l.rev),
    mask: (l) => (l.mask = [...selected]),
    maskAdd: (l) => (l.mask = [...new Set([...(l.mask ?? []), ...selected])]),
    maskCut: (l) => (l.mask = (l.mask ?? all).filter((i) => !selected.has(i))),
    maskFlip: (l) => (l.mask = all.filter((i) => !(l.mask ?? all).includes(i))),
    unmask: (l) => delete l.mask,
    joinGroup: (l) => (l.group = $("groupName").value.trim()),
    toggleGroup: (l) => {
      const group = profile().stack.filter((x) => x.group === l.group);
      const on = !group.some((x) => x.enabled);
      for (const x of group) x.enabled = on;
    },
  }))
    $(id).onclick = () => {
      checkpoint();
      change(activeLayer());
      refresh();
    };
  for (const id of ["rate", "rotation", "delayMs", "durationMs"]) {
    let changing = false;
    $(id).oninput = (e) => {
      if (!changing) checkpoint();
      changing = true;
      activeLayer()[id] = +e.target.value;
      refresh();
    };
    $(id).onchange = () => (changing = false);
  }
  const themes = Array.from($("themes").children);
  function theme(name) {
    document.body.dataset.finish = name;
    themes.forEach((b) =>
      b.classList.toggle("active", b.dataset.theme === name),
    );
  }
  for (const b of themes)
    b.onclick = () => {
      theme(b.dataset.theme);
      saveLocal("finish", b.dataset.theme);
    };
  try {
    theme(JSON.parse(localStorage.getItem("prism.finish")) || "graphite");
  } catch {
    theme("graphite");
  }
  setupTimeline();
  setupSources();
}
function validClip(c, n) {
  return (
    c === undefined ||
    (!!c &&
      typeof c.playing === "boolean" &&
      typeof c.fade === "boolean" &&
      Array.isArray(c.frames) &&
      c.frames.length >= 1 &&
      c.frames.length <= 64 &&
      c.frames.every(
        (f) =>
          f &&
          Number.isInteger(f.ms) &&
          f.ms >= 32 &&
          f.ms <= 30000 &&
          typeof f.rgb === "string" &&
          f.rgb.length === n * 6 &&
          /^[a-f0-9]+$/i.test(f.rgb),
      ))
  );
}
function resetSequence() {
  delete profile().clip;
  clipIndex = 0;
  scrub = false;
  soloLayer = null;
  stopSource();
}
const encodeRGB = (arr) => arr.map((rgb) => hexOf(rgb).slice(1)).join("");
const decoded = new WeakMap();
function decodeFrame(f) {
  if (!decoded.has(f))
    decoded.set(
      f,
      Array.from(f.rgb.matchAll(/.{6}/g), ([s]) =>
        [0, 2, 4].map((n) => parseInt(s.slice(n, n + 2), 16)),
      ),
    );
  return decoded.get(f);
}
function samplePixels(ctx, source) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  return board.lamps.map((l) => {
    const x = Math.round(clamp(l.x / 16) * (w - 1)),
      y = Math.round(clamp(l.y / (model === "68" ? 5 : 6)) * (h - 1));
    const j = 4 * (y * w + x);
    return [0, 1, 2].map((c) => Math.round((data[j + c] * data[j + 3]) / 255));
  });
}
function sampler() {
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 18;
  return canvas.getContext("2d", { willReadFrequently: true });
}
async function importGif(file) {
  if (!file) return;
  if (!window.ImageDecoder)
    return notifyUser("Импорт GIF требует обновлённого Chromium");
  if (file.size > 8388608) return notifyUser("GIF должен быть до 8 МБ");
  const p = profile(),
    layoutRef = board;
  let decoder;
  try {
    const data = await file.arrayBuffer(),
      header = new DataView(data);
    if (header.getUint16(6, true) * header.getUint16(8, true) > 2073600)
      throw Error();
    decoder = new ImageDecoder({ data, type: "image/gif" });
    await decoder.tracks.ready;
    const count = decoder.tracks.selectedTrack.frameCount;
    if (!count || count > 64) return notifyUser("Выберите GIF до 64 кадров");
    const frames = [],
      ctx = sampler();
    for (let i = 0; i < count; i++) {
      const { image } = await decoder.decode({ frameIndex: i });
      try {
        if (board !== layoutRef || profile() !== p) return;
        frames.push({
          ms: Math.min(
            30000,
            Math.max(32, Math.round((image.duration || 100000) / 1000)),
          ),
          rgb: encodeRGB(samplePixels(ctx, image)),
        });
      } finally {
        image.close();
      }
    }
    if (p.clip && !confirm("Заменить кадры таймлайна?")) return;
    checkpoint();
    p.clip = { frames, playing: true, fade: false };
    clipStart = clock;
    clipIndex = 0;
    scrub = false;
    soloLayer = null;
    stopSource();
    refresh();
  } catch {
    notifyUser("Не удалось прочитать GIF · до 2 Мп и 64 кадров");
  } finally {
    decoder?.close();
  }
}
function syncClip() {
  const c = profile().clip,
    list = c?.frames || [],
    root = $("frames");
  clipIndex = Math.min(clipIndex, Math.max(0, list.length - 1));
  $("duration").value = list[clipIndex]?.ms || 500;
  for (const id of [
    "replaceFrame",
    "earlier",
    "later",
    "delFrame",
    "cloneFrame",
    "duration",
    "capture",
  ])
    $(id).disabled = !!c?.playing;
  $("fadeFrames").checked = c?.fade ?? true;
  for (const id of [
    "replaceFrame",
    "earlier",
    "later",
    "delFrame",
    "cloneFrame",
    "clipPlay",
    "clipStop",
    "fadeFrames",
    "duration",
  ])
    $(id).disabled =
      !list.length ||
      (!!c?.playing && !["clipPlay", "clipStop", "fadeFrames"].includes(id));
  $("earlier").disabled ||= clipIndex === 0;
  $("later").disabled ||= clipIndex >= list.length - 1;
  $("capture").disabled = !!c?.playing || list.length >= 64;
  $("cloneFrame").disabled ||= list.length >= 64;
  $("clipPlay").textContent = c?.playing ? "Пауза" : "Пуск";
  $("clipInfo").textContent =
    list.length +
    "/64 · " +
    (list.reduce((s, f) => s + f.ms, 0) / 1000).toFixed(2) +
    " с";
  $("timeOpen").classList.toggle("running", !!c?.playing || scrub);
  if ($("timeline").hidden) return;
  const sig = JSON.stringify(list);
  if (root.sig !== sig) {
    root.sig = sig;
    root.replaceChildren();
    if (!list.length)
      add(root, "small", "Добавьте первый кадр из редактора или загрузите GIF");
    list.forEach((f, i) => {
      const b = add(root, "button"),
        canvas = add(b, "canvas"),
        ctx = canvas.getContext("2d");
      canvas.width = 128;
      canvas.height = 48;
      const colors = decodeFrame(f);
      for (const k of board.keys) {
        ctx.fillStyle = hexOf(colors[k.ids[0]]);
        ctx.fillRect(k.x * 8, k.y * 7, k.w * 8 - 1, 6);
      }
      add(b, "small", i + 1 + " · " + f.ms + " мс");
      b.onclick = () => {
        clipIndex = i;
        profile().clip.playing = false;
        scrub = true;
        soloLayer = null;
        stopSource();
        refresh();
      };
    });
  }
  Array.from(root.children).forEach((el, i) =>
    el.classList.toggle("active", i === clipIndex),
  );
}
function setupTimeline() {
  function toggle(on) {
    $("timeline").hidden = !on;
    proToggle("timeOpen", on);
    if (on) {
      $("catalogClose").click();
      endPreview();
      syncClip();
    } else if (scrub) {
      scrub = false;
      syncClip();
    }
  }
  $("timeOpen").onclick = () => toggle($("timeline").hidden);
  for (const id of ["catalogOpen", "reactionTab", "motionTab"])
    $(id).addEventListener("click", () => toggle(false));
  $("gifOpen").onclick = () => $("gif").click();
  $("gif").onchange = (e) => {
    importGif(e.target.files[0]);
    e.target.value = "";
  };
  function change(fn) {
    checkpoint();
    const p = profile(),
      c = (p.clip ??= { frames: [], playing: false, fade: true });
    fn(c.frames, c);
    if (!c.frames.length) {
      delete p.clip;
      scrub = false;
    }
    clipStart = clock;
    refresh();
    $("frames")
      .querySelector("button.active")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  const capture = () => encodeRGB(all.map((i) => renderPixel(compiled[i], i)));
  $("capture").onclick = () =>
    change((list) => {
      list.push({ ms: 500, rgb: capture() });
      clipIndex = list.length - 1;
      scrub = false;
    });
  $("replaceFrame").onclick = () =>
    change(
      (list) => (list[clipIndex] = { ...list[clipIndex], rgb: capture() }),
    );
  $("cloneFrame").onclick = () =>
    change((list) => {
      list.splice(clipIndex, 0, { ...list[clipIndex] });
      clipIndex++;
    });
  $("delFrame").onclick = () => change((list) => list.splice(clipIndex, 1));
  for (const [id, d] of [
    ["earlier", -1],
    ["later", 1],
  ])
    $(id).onclick = () =>
      change((list) => {
        const [f] = list.splice(clipIndex, 1);
        clipIndex += d;
        list.splice(clipIndex, 0, f);
      });
  $("duration").onchange = (e) =>
    change(
      (list) =>
        (list[clipIndex].ms = Math.min(
          30000,
          Math.max(32, Math.round(+e.target.value || 500)),
        )),
    );
  $("fadeFrames").onchange = (e) =>
    change((list, c) => (c.fade = e.target.checked));
  $("clipPlay").onclick = () => {
    const c = profile().clip;
    c.playing = !c.playing;
    scrub = !c.playing;
    soloLayer = null;
    stopSource();
    if (c.playing) {
      clipStart =
        clock -
        c.frames.slice(0, clipIndex).reduce((sum, f) => sum + f.ms, 0) / 1000;
      if (paused) $("pause").click();
    }
    refresh();
  };
  $("clipStop").onclick = () => {
    profile().clip.playing = false;
    scrub = false;
    clipIndex = 0;
    refresh();
  };
}
function updateSequence(now) {
  sequenceRGB = null;
  if (solo()) return;
  if (liveSource) {
    if (liveSource.cache?.length !== all.length) liveSource.cache = null;
    sequenceRGB = sourceColors(now);
    return;
  }
  const c = profile().clip;
  if (!c || (!c.playing && !scrub)) return;
  const list = c.frames;
  if (!c.playing) {
    sequenceRGB = decodeFrame(list[clipIndex]);
    return;
  }
  let t =
      Math.max(0, (clock - clipStart) * 1000) %
      list.reduce((s, f) => s + f.ms, 0),
    i = 0;
  while (i + 1 < list.length && t >= list[i].ms) {
    t -= list[i].ms;
    i++;
  }
  if (i !== clipIndex) {
    clipIndex = i;
    if (!$("timeline").hidden) {
      $("frames").querySelector(".active")?.classList.remove("active");
      $("frames").children[i]?.classList.add("active");
      $("duration").value = list[i].ms;
      $("earlier").disabled = i === 0;
      $("later").disabled = i === list.length - 1;
    }
  }
  const a = decodeFrame(list[i]);
  if (c.fade && list.length > 1) {
    const b = decodeFrame(list[(i + 1) % list.length]),
      ratio = t / list[i].ms;
    sequenceRGB = a.map((rgb, j) => mix(rgb, b[j], ratio).map(Math.round));
  } else sequenceRGB = a;
}
let liveSource = null,
  requestNumber = 0;
function stopSource() {
  requestNumber++;
  const src = liveSource;
  liveSource = null;
  if (src) {
    src.stream.getTracks().forEach((t) => t.stop());
    if (src.video) {
      src.video.pause();
      src.video.srcObject = null;
    }
    src.audio?.close().catch(() => {});
  }
  $("stopLive").hidden = true;
  $("endLive").disabled = true;
  proToggle("audioInput", false);
  proToggle("screenInput", false);
  $("liveInfo").textContent =
    "Анализ на этом ПК без записи. Для музыки разрешите передачу системного звука.";
}
async function startSource(audio) {
  stopSource();
  const token = requestNumber;
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: audio ? true : { frameRate: { ideal: 12, max: 20 } },
      audio,
    });
    if (token !== requestNumber) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const src = (liveSource = { stream, last: -Infinity });
    const track = audio
      ? stream.getAudioTracks()[0]
      : stream.getVideoTracks()[0];
    if (!track) throw Error();
    track.onended = () => {
      if (src === liveSource) stopSource();
    };
    if (audio) {
      stream.getVideoTracks().forEach((t) => t.stop());
      src.audio = new AudioContext();
      src.analyser = src.audio.createAnalyser();
      src.analyser.fftSize = 2048;
      src.analyser.smoothingTimeConstant = 0.78;
      src.bins = new Uint8Array(src.analyser.frequencyBinCount);
      src.audio.createMediaStreamSource(stream).connect(src.analyser);
      await src.audio.resume();
    } else {
      src.video = document.createElement("video");
      src.video.muted = true;
      src.video.srcObject = stream;
      src.ctx = sampler();
      await src.video.play();
    }
    if (token !== requestNumber) return;
    soloLayer = null;
    refresh();
    $("endLive").disabled = false;
    $("stopLive").hidden = false;
    proToggle(audio ? "audioInput" : "screenInput", true);
    $("liveInfo").textContent = audio
      ? "Активен анализ системного звука · слева басы, справа высокие частоты"
      : "Ambilight активен · цвета считываются с выбранного экрана";
  } catch {
    if (token === requestNumber) {
      stopSource();
      $("liveInfo").textContent = audio
        ? "Звук недоступен. Выберите экран и включите системное аудио."
        : "Не удалось получить доступ к экрану.";
    }
  }
}
function sourceColors(now) {
  const s = liveSource;
  if (paused && s.cache) return s.cache;
  if (s.analyser) {
    s.analyser.getByteFrequencyData(s.bins);
    return (s.cache = board.lamps.map((l) => {
      const x = clamp(l.x / 16),
        freq = 55 * 220 ** x,
        j = Math.round((freq * 2048) / s.audio.sampleRate);
      const power =
        Math.max(
          ...s.bins.subarray(
            Math.max(0, j - 1),
            Math.min(s.bins.length, j + 3),
          ),
        ) / 255;
      const v = clamp((power - (1 - clamp(l.y / 6)) * 0.8) * 4);
      return spectrum(0.57 + x * 0.42).map((c) => Math.round(c * v));
    }));
  }
  if (s.video?.readyState >= 2 && now - s.last > 70) {
    s.last = now;
    try {
      s.cache = samplePixels(s.ctx, s.video);
    } catch {
      stopSource();
    }
  }
  return s.cache;
}
function setupSources() {
  const pc = window.prismPC;
  $("studioOpen").onclick = () => {
    if (pc) drawRules();
    $("studioDialog").showModal();
  };
  $("audioInput").onclick = () => startSource(true);
  $("screenInput").onclick = () => startSource(false);
  $("syncCase").onchange = (e) => {
    checkpoint();
    profile().syncCase = e.target.checked;
    refresh();
  };
  $("endLive").onclick = $("stopLive").onclick = stopSource;
  stopSource();
  if (!pc) return;
  $("tray").hidden = $("gamePanel").hidden = false;
  $("tray").onclick = () => {
    $("studioDialog").close();
    pc.tray();
  };
  pc.onStop(stopSource);
  pc.onExit(async () => {
    auto = false;
    stopSource();
    restoreOriginal();
    await disconnect();
  });
  setInterval(() => {
    if (document.hidden) frame(performance.now(), true);
  }, 16);
  let rules = {},
    auto = false,
    busy = false,
    original = null,
    applied = null,
    previousEdits = null;
  try {
    const data = JSON.parse(localStorage.getItem("prism.games"));
    if (data?.rules && typeof data.rules === "object") {
      rules = data.rules;
      auto = data.enabled === true;
    }
  } catch {}
  const save = () => saveLocal("games", { rules, enabled: auto });
  function drawRules() {
    $("autoGames").checked = auto;
    const root = $("rules");
    root.replaceChildren();
    const list = rules[key()] || [];
    for (const item of list) {
      const row = add(root, "div", "", "line");
      add(row, "span", item.exe + " → " + item.name);
      add(row, "button", "Удалить").onclick = () => {
        if (item.exe === gameNameActive) gameActivity("");
        list.splice(list.indexOf(item), 1);
        save();
        drawRules();
      };
    }
  }
  function restoreOriginal() {
    if (profile() === applied && profiles.includes(original)) {
      switchProfile(profiles.indexOf(original));
      if (previousEdits) {
        [historyStack, redoStack, tool, selected] = previousEdits;
        select([...selected]);
      }
    }
    original = applied = previousEdits = null;
  }
  $("autoGames").onchange = (e) => {
    auto = e.target.checked;
    save();
    if (!auto) {
      gameActivity("");
      restoreOriginal();
    }
  };
  $("bindGame").onclick = () => {
    const exe = $("gameName").value.trim().toLowerCase();
    if (!/^[\p{L}\p{N} ._()+-]+\.exe$/u.test(exe) || exe === "prism.exe") {
      $("gameInfo").textContent = "Введите имя файла игры, например cs2.exe";
      return;
    }
    const list = (rules[key()] ??= []);
    const item = { exe, name: profile().name, index: current };
    const i = list.findIndex((r) => r.exe === exe);
    if (i >= 0) list[i] = item;
    else list.push(item);
    $("gameName").value = "";
    $("gameInfo").textContent = "Правило сохранено для этой раскладки";
    save();
    drawRules();
  };
  setInterval(async () => {
    if (
      !auto ||
      busy ||
      testing ||
      drag ||
      playMode ||
      document.querySelector("dialog[open]")
    )
      return;
    const layout = board,
      list = rules[key()] || [];
    if (!list.length) {
      gameActivity("");
      restoreOriginal();
      return;
    }
    busy = true;
    try {
      const exe = (await pc.foreground()).toLowerCase();
      if (!exe) gameActivity("");
      if (
        !auto ||
        layout !== board ||
        !exe ||
        testing ||
        drag ||
        playMode ||
        document.querySelector("dialog[open]")
      )
        return;
      const rule = list.find((r) => r.exe === exe);
      const i = rule
        ? profiles[rule.index]?.name === rule.name
          ? rule.index
          : profiles.findIndex((p) => p.name === rule.name)
        : -1;
      gameActivity(i < 0 ? "" : exe);
      if (i < 0) {
        restoreOriginal();
        return;
      }
      if (i === current) return;
      if (profile() !== applied) {
        original = profile();
        previousEdits = [historyStack, redoStack, tool, selected];
      }
      applied = profiles[i];
      switchProfile(i);
    } catch {
    } finally {
      busy = false;
    }
  }, 1200);
}
