"use strict";
let pairLink = null,
  pairMap = [],
  pairBusy = false;
function pairOptions() {
  const root = $("targetModel");
  if (root.dataset.main !== model) {
    root.dataset.main = model;
    root.replaceChildren(
      ...Array.from($("model").options)
        .filter((opt) => (model === "68") !== (opt.value === "68"))
        .map((opt) => new Option(opt.textContent, opt.value)),
    );
  }
  $("pair").disabled = pairBusy || !link?.running;
  root.disabled = pairBusy || !!pairLink;
  $("pair").textContent = pairLink ? "Отключить" : "Подключить";
  $("status").classList.toggle("duo", !!pairLink?.running);
}
function makePairMap(target) {
  const other = layout(target);
  let mapped = false;
  if (target !== "68") {
    const raw = localStorage.getItem("prism.hive." + target);
    if (raw) {
      const shell = shellMap(JSON.parse(raw));
      if (shell.model !== target)
        throw Error("Карта Hive не совпадает с моделью");
      mapped = true;
      other.lamps.push(...shell.lamps);
    }
  }
  const bankId =
    "prism.v1." +
    target +
    (mapped ? "." + (other.lamps.length - Number(target)) : "");
  const bank = readBank(bankId);
  const state = bank ? checkBank(bankId, JSON.parse(bank)) : null;
  const p = state?.profiles[state.current];
  const indexes = [];
  const sourceKeys = new Map(board.keys.map((k) => [k.code, k]));
  const targetKeys = new Map();
  for (const k of other.keys)
    k.ids.forEach((id, j) => {
      const from = sourceKeys.get(k.code)?.ids;
      if (from)
        targetKeys.set(
          id,
          from[
            Math.min(
              from.length - 1,
              Math.floor(((j + 0.5) * from.length) / k.ids.length),
            )
          ],
        );
    });
  other.lamps.forEach((lamp, i) => {
    let src = targetKeys.get(i);
    if (src === undefined) {
      let best = Infinity;
      board.lamps.forEach((l, j) => {
        if (l.zone !== lamp.zone) return;
        const d = Math.hypot(l.x - lamp.x, l.y - lamp.y);
        if (d < best) {
          best = d;
          src = j;
        }
      });
    }
    // Preserve the second device's calibration and explicit exclusions.
    const off =
      p?.blackout ||
      p?.offKeys?.includes(i) ||
      p?.disabled.includes(lamp.zone) ||
      p?.shell?.[caseZones.indexOf(lamp.zone)]?.mode === "off";
    indexes[p?.map[i] ?? i] = off ? -1 : (src ?? -1);
  });
  return { indexes, mapped };
}
async function stopPair(reason) {
  const old = pairLink;
  pairLink = null;
  pairMap = [];
  if (old) {
    pairBusy = true;
    pairOptions();
    try {
      await old.stop();
    } catch {
      reason = "Переподключите вторую клавиатуру по USB";
    }
    pairBusy = false;
  }
  $("pairState").textContent =
    reason ||
    (link
      ? "Выберите вторую клавиатуру."
      : "Сначала подключите основную клавиатуру по USB.");
  pairOptions();
}
async function connectPair() {
  if (pairBusy || !link?.running) return;
  if (pairLink) return stopPair();
  const primary = link,
    target = $("targetModel").value;
  pairBusy = true;
  pairOptions();
  try {
    const { indexes, mapped } = makePairMap(target);
    const devices = await navigator.hid.requestDevice({
      filters: [0x3854, 0x306f].map((vendorId) => ({
        vendorId,
        usagePage: 0xff60,
        usage: 97,
      })),
    });
    if (link !== primary || !devices.length) return;
    const device = devices.find(
      (d) => d !== primary.device && compatible(d, target),
    );
    if (!device)
      throw Error("Выберите другую модель с подходящим USB-интерфейсом");
    if (
      target !== "68" &&
      !confirm(
        "Centauri80 · экспериментальный RGB. Проверьте раскладку и число LED под пробелом. Подключить?",
      )
    )
      return;
    const peer = (pairLink = new RGBLink(device, target, (err) => {
      if (pairLink === peer) stopPair(err.message);
    }));
    pairMap = indexes;
    await peer.start(mapped);
    if (pairLink !== peer || link !== primary) return;
    $("pairState").textContent =
      "Синхронизация · " +
      indexes.filter((n) => n >= 0).length +
      " из " +
      indexes.length +
      " LED. Общие клавиши связаны по расположению и имени.";
  } catch (e) {
    await stopPair(e.message);
  } finally {
    pairBusy = false;
    pairOptions();
  }
}
const darkPixel = [0, 0, 0];
function drawPair(data, map) {
  if (pairLink?.running)
    pairLink.draw(
      pairMap.map((src) => (testing || src < 0 ? darkPixel : data[map[src]])),
    );
}
function paintRamp() {
  if (locked()) return;
  const s = prepare(config()),
    ids = [...selected];
  const project = (i) => board.lamps[i].x * s.cos + board.lamps[i].y * s.sin;
  const values = ids.map(project),
    lo = Math.min(...values),
    hi = Math.max(...values);
  if (hi - lo < 0.001)
    return notifyUser("Выберите несколько LED или измените угол градиента");
  checkpoint();
  for (const i of ids) {
    let t = (project(i) - lo) / (hi - lo);
    if (s.reverse) t = 1 - t;
    const v =
      t < 0.5
        ? mix(s.rgb[0], s.rgb[1], t * 2)
        : mix(s.rgb[1], s.rgb[2], t * 2 - 1);
    const next = {
      ...defaults,
      fx: 9,
      react: 0,
      colors: [hexOf(v), ...s.colors.slice(1)],
      level: s.level || 100,
    };
    if (tool === "base") profile().settings[i] = next;
    else setPaint(i, next);
  }
  if (tool !== "base") tool = "select";
  refresh();
}
function syncFinish() {
  $("ramp").disabled =
    selected.size < 2 || (tool !== "base" && !!activeLayer().locked);
  $("layerOptions").title =
    "Свойства слоя · " + (activeLayer().group || "без группы");
  $("board").classList.toggle("isolated", !!solo());
}
function setupFinish() {
  $("ramp").onclick = paintRamp;
  $("pair").onclick = connectPair;
  $("studioOpen").addEventListener("click", () => {
    pairOptions();
    if (!pairLink)
      $("pairState").textContent = link?.running
        ? "Выберите вторую модель. Несопоставленные зоны останутся тёмными."
        : "Сначала подключите основную клавиатуру по USB.";
  });
  $("flipRoute").onclick = () => changePath([...route].reverse());
  $("shiftRoute").onclick = () => {
    if (route.length) changePath([...route.slice(1), route[0]]);
  };
  $("reflectRoute").onclick = () => {
    const map = mirrorMap();
    changePath(route.map((i) => map[i]));
  };
  $("showOrder").onchange = (e) =>
    $("pathCanvas").classList.toggle("numbered", e.target.checked);
  setupSystem();
}
function setupSystem() {
  const pc = window.prismPC;
  if (!pc?.system) return;
  $("nativeControls").hidden = false;
  $("pulseLabel").hidden = false;
  $("gamePulse").checked = readFlag("pulse");
  $("gamePulse").onchange = (e) => {
    saveLocal("pulse", e.target.checked);
    if (!e.target.checked) gameActivity("");
  };
  pc.onPulse(() => {
    if (
      !gameNameActive ||
      !$("gamePulse").checked ||
      document.hasFocus() ||
      paused ||
      testing ||
      profile().blackout ||
      liveSource ||
      profile().clip?.playing
    )
      return;
    const keys = board.keys.filter((k) =>
      k.ids.some(
        (id) => compiled[id]?.react || [10, 11].includes(compiled[id]?.fx),
      ),
    );
    if (keys.length) hit(keys[Math.floor(Math.random() * keys.length)].ids);
  });
  const status = $("updateStatus");
  const login = $("launchLogin");
  const loginState = async (value) => {
    login.disabled = true;
    try {
      login.checked = await pc.system("login", value);
      if (value !== undefined && value !== login.checked)
        status.textContent = "Проверьте автозапуск в параметрах Windows";
    } catch {
      status.textContent = "Автозапуск недоступен";
    } finally {
      login.disabled = false;
    }
  };
  loginState();
  login.onchange = () => loginState(login.checked);
  $("autoUpdate").checked = readFlag("updates");
  $("autoUpdate").onchange = (e) => saveLocal("updates", e.target.checked);
  async function check() {
    $("checkUpdate").disabled = true;
    $("openUpdate").hidden = true;
    status.textContent = "Проверка GitHub…";
    try {
      const version = await pc.system("update");
      status.textContent = version
        ? "Доступна версия " + version
        : "PRISM 1.0 · последняя версия";
      $("openUpdate").hidden = !version;
      $("studioOpen").classList.toggle("available", !!version);
    } catch {
      status.textContent =
        "Не удалось проверить версию. Проверьте подключение к GitHub.";
    } finally {
      $("checkUpdate").disabled = false;
    }
  }
  $("checkUpdate").onclick = check;
  if ($("autoUpdate").checked) check();
  $("openUpdate").onclick = async () => {
    $("openUpdate").disabled = true;
    try {
      status.textContent = "Загрузка и проверка архива…";
      status.textContent = (await pc.system("download"))
        ? "Архив проверен. Распакуйте в новую папку."
        : "Загрузка отменена";
    } catch {
      status.textContent = "Не удалось загрузить и проверить архив";
    } finally {
      $("openUpdate").disabled = false;
    }
  };
}
function readFlag(key) {
  try {
    return localStorage.getItem("prism." + key) === "true";
  } catch {
    return false;
  }
}
let gameNameActive = "";
function gameActivity(exe) {
  const next = $("gamePulse").checked ? exe : "";
  if (next || next !== gameNameActive) {
    gameNameActive = next;
    window.prismPC?.pulse?.(next);
  }
}
