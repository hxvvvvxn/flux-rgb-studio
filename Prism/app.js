"use strict";
const $ = (id) => document.getElementById(id);
const add = (root, tag, txt = "", cls = "") => {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = txt;
  root.append(el);
  return el;
};
const sliders = {
  level: "Яркость",
  speed: "Скорость",
  size: "Масштаб",
  angle: "Угол",
};
const validHex = (v) => typeof v === "string" && /^#[a-f0-9]{6}$/i.test(v);
let model,
  board,
  profiles,
  current,
  selected,
  leds,
  historyStack,
  compiled,
  drag,
  link,
  testing = false,
  paused = false,
  clock = 0,
  hits = [],
  last = 0;
const profile = () => profiles[current];
const config = () => profile().settings[[...selected][0]];
let housing = null;
const key = () =>
  "prism.v1." + model + (housing ? "." + housing.lamps.length : "");
$("hive").onclick = () => {
  if (housing) {
    localStorage.removeItem("prism.hive." + model);
    load();
  } else $("cache").click();
};
$("cache").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file || link) return;
  try {
    if (file.size > 1500000) throw Error("Карта слишком большая");
    const raw = JSON.parse(await file.text()),
      map = shellMap(raw);
    if (link) return;
    const lamps = (raw.lamps ?? raw.data.lamps).map(
      ({ lamp_id, lamp_purposes, x, y }) => ({ lamp_id, lamp_purposes, x, y }),
    );
    localStorage.setItem("prism.hive." + map.model, JSON.stringify({ lamps }));
    $("model").value = map.model;
    load();
  } catch (err) {
    message(err.message);
  }
  e.target.value = "";
};
const fresh = () => ({
  name: "Основной",
  settings: board.lamps.map(() => structuredClone(defaults)),
  map: board.lamps.map((_, i) => i),
});
function validate(p) {
  const n = board.lamps.length;
  if (
    !p ||
    (p.piece !== undefined &&
      ![...pictures, ...scenes].some((item) => item.name === p.piece)) ||
    typeof p.name !== "string" ||
    !p.name.trim() ||
    p.name.length > 50 ||
    !Array.isArray(p.map) ||
    new Set(p.map).size !== n ||
    p.map.length !== n ||
    !p.map.every((i) => Number.isInteger(i) && i >= 0 && i < n) ||
    !Array.isArray(p.settings) ||
    p.settings.length !== n
  )
    throw Error("Проверьте профиль и раскладку");
  for (const s of p.settings) {
    const limits = {
      speed: 100,
      level: 100,
      size: 100,
      angle: 360,
      react: 5,
      fx: effects.length - 1,
    };
    if (
      !s ||
      !Array.isArray(s.colors) ||
      s.colors.length !== 3 ||
      !s.colors.every(validHex) ||
      !Object.entries(limits).every(
        ([k, max]) => Number.isInteger(s[k]) && s[k] >= 0 && s[k] <= max,
      )
    )
      throw Error("Некорректные параметры");
  }
  return p;
}
function message(t) {
  $("msg").hidden = !t;
  $("msg").textContent = t;
}
function store() {
  try {
    localStorage.setItem(key(), JSON.stringify({ profiles, current }));
    localStorage.setItem("prism.model", model);
  } catch {
    $("storage").textContent = "Нет доступа к памяти · сохраните JSON";
  }
}
function load() {
  previousProfile = null;
  model = $("model").value;
  board = layout(model);
  hits = [];
  testing = false;
  housing = null;
  if (model !== "68")
    try {
      const raw = localStorage.getItem("prism.hive." + model);
      if (raw) {
        const parsed = shellMap(JSON.parse(raw));
        if (parsed.model === model) {
          housing = parsed;
          board.lamps.push(...housing.lamps);
        }
      }
    } catch {}
  $("hive").hidden = model === "68";
  $("hive").textContent = housing ? "Убрать карту Hive" : "Карта Hive";
  $("tune").hidden = true;
  $("cal").classList.remove("active");
  message(
    model === "68"
      ? ""
      : "Экспериментальная поддержка Centauri80 · проверьте раскладку и порядок LED через калибровку.",
  );
  profiles = [fresh()];
  current = 0;
  try {
    const obj = JSON.parse(localStorage.getItem(key()));
    if (obj && Number.isInteger(obj.current) && obj.profiles[obj.current]) {
      profiles = obj.profiles.map(validate);
      current = obj.current;
    }
  } catch {
    message("Не удалось прочитать локальные настройки. Открыт новый профиль.");
  }
  renderBoard();
  switchProfile(current);
  displayCards(galleryList, galleryPage);
}
function switchProfile(i) {
  current = i;
  historyStack = [];
  $("undo").disabled = true;
  $("profile").replaceChildren(
    ...profiles.map((p, j) => new Option(p.name, j)),
  );
  $("profile").value = i;
  compiled = profile().settings.map(prepare);
  const mask = parts("ink");
  select(mask.length ? mask : all);
  store();
}
function checkpoint() {
  historyStack.push(structuredClone(profile()));
  if (historyStack.length > 40) historyStack.shift();
  $("undo").disabled = false;
}
$("undo").onclick = () => {
  profiles[current] = historyStack.pop();
  $("undo").disabled = !historyStack.length;
  compiled = profile().settings.map(prepare);
  select([...selected]);
  store();
};
function edit(changes, record = true) {
  if (record) checkpoint();
  for (const i of selected) {
    const s = profile().settings[i];
    Object.assign(s, changes);
    compiled[i] = prepare(s);
  }
  sync();
  store();
}
let all, groups;
function select(ids) {
  if (!ids.length) return;
  selected = new Set(ids);
  leds.forEach((el, i) =>
    el.classList.toggle(
      "chosen",
      selected.size !== leds.length && selected.has(i),
    ),
  );
  $("selected").textContent =
    selected.size === 1
      ? board.lamps[ids[0]].name + " · LED " + profile().map[ids[0]]
      : selected.size + " / " + leds.length + " LED";
  for (const [el, list] of groups)
    el.classList.toggle(
      "active",
      list.length === selected.size && list.every((i) => selected.has(i)),
    );
  sync();
}
function renderBoard() {
  const root = $("board");
  root.replaceChildren();
  leds = [];
  groups = [];
  const made = model === "68",
    width = 17.35,
    height = made ? 6.75 : housing ? 7.94 : 7.02,
    offset = made ? 1.38 : housing ? 1.3 : 0.32;
  root.style.aspectRatio = width + "/" + height;
  function position(el, x, y, w, h) {
    Object.assign(el.style, {
      left: ((x + 0.675) * 100) / width + "%",
      top: ((y + offset) * 100) / height + "%",
      width: (w * 100) / width + "%",
      height: (h * 100) / height + "%",
    });
  }
  function led(parent, i) {
    const el = add(parent, "div", "", "led");
    el.dataset.id = i;
    leds[i] = el;
    return el;
  }
  for (const k of board.keys) {
    const el = add(root, "div", "", k.label.length > 1 ? "key wide" : "key");
    position(el, k.x + 0.044, k.y + 0.045, k.w - 0.088, 0.88);
    k.ids.forEach((id, j) => {
      const part = led(el, id);
      part.style.left = (j * 100) / k.ids.length + "%";
      part.style.width = 100 / k.ids.length + "%";
    });
    k.caption = add(el, "span", k.label);
  }
  board.lamps.forEach((l, i) => {
    if (leds[i]) return;
    const el = led(root, i);
    const w = l.zone === "Панель" ? 0.241 : 0.159,
      h = l.zone === "Панель" ? 0.21 : 0.35;
    position(
      el,
      l.x - (l.w || w) / 2,
      l.y - (l.h || h) / 2,
      l.w || w,
      l.h || h,
    );
  });
  all = leds.map((_, i) => i);
  $("groups").replaceChildren();
  function group(title, list) {
    if (!list.length) return;
    const b = add($("groups"), "button", title);
    groups.push([b, list]);
    b.onclick = () => select(list);
  }
  group("Всё", all);
  if (made || housing)
    group("Клавиши", all.slice(0, made ? 70 : Number(model)));
  for (const [name, re] of [
    ["WASD", /^Key[WASD]$/],
    ["Стрелки", /^Arrow/],
    ["Пробел", /^Space$/],
    ["F1–12", /^F\d/],
  ]) {
    group(
      name,
      board.keys.filter((k) => re.test(k.code)).flatMap((k) => k.ids),
    );
  }
  for (const z of ["Панель", "Слева", "Справа"])
    group(
      z,
      all.filter((i) => board.lamps[i].zone === z),
    );
  $("count").textContent =
    board.keys.length + " КЛАВИШ · " + all.length + " LED";
  $("probe").max = all.length - 1;
  $("probe").value = 0;
}
function hit(ids) {
  const l = board.lamps[ids[Math.floor(ids.length / 2)]];
  hits.push({ x: l.x, y: l.y, time: clock, ids });
  if (hits.length > 20) hits.shift();
}
function point(e) {
  const id = document.elementFromPoint(e.clientX, e.clientY)?.dataset.id;
  if (id === undefined) return;
  const i = +id;
  $("where").textContent = board.lamps[i].name + " · LED " + profile().map[i];
  if (!drag || drag.last === i) return;
  drag.last = i;
  if (testing) {
    checkpoint();
    const map = profile().map,
      j = map.indexOf(probe());
    [map[i], map[j]] = [map[j], map[i]];
    select([i]);
    store();
    step(1);
    drag = null;
    return;
  }
  if (drag.remove) drag.set.delete(i);
  else drag.set.add(i);
  select([...drag.set]);
  hit([i]);
}
$("board").onpointerdown = (e) => {
  if (e.button) return;
  drag = {
    remove: e.altKey,
    set: new Set(e.shiftKey || e.altKey || e.ctrlKey ? selected : []),
  };
  $("board").setPointerCapture(e.pointerId);
  point(e);
};
$("board").onpointermove = point;
window.onpointerup = window.onpointercancel = () => (drag = null);
window.onkeydown = (e) => {
  if (e.repeat || $("menu").open || e.target.matches("input")) return;
  const key = board.keys.find((k) => k.code === e.code);
  if (key) hit(key.ids);
};
$("demo").onclick = () => hit(board.keys.find((k) => k.code === "KeyG").ids);
const probe = () =>
  Math.min(all.length - 1, Math.max(0, Math.floor(+$("probe").value) || 0));
function step(n) {
  $("probe").value = (probe() + n + all.length) % all.length;
}
$("probe").onchange = () => step(0);
$("prev").onclick = () => step(-1);
$("next").onclick = () => step(1);
$("cal").onclick = () => {
  testing = !testing;
  $("cal").classList.toggle("active", testing);
  $("tune").hidden = !testing;
};
$("reset").onclick = () => {
  checkpoint();
  profile().map = all.slice();
  select(all);
  store();
};
$("pause").onclick = () => {
  paused = !paused;
  $("pause").textContent = paused ? "▶" : "Ⅱ";
  $("pause").ariaLabel = paused ? "Продолжить" : "Пауза";
};
let galleryList = pictures,
  galleryPage = 0,
  previousProfile;
function thumbnail(item) {
  const settings = recipe(board, item);
  const dots = board.lamps.map((lamp, i) => {
    if (lamp.zone !== "Клавиши") return "";
    const rgb = color(prepare(settings[i]), lamp, i, 1.3, []);
    const fill =
      item.rows && settings[i].part === "back"
        ? "#30313d"
        : "rgb(" + rgb.join(",") + ")";
    return (
      '<rect width="8" height="8" rx="1.7" x="' +
      (lamp.x * 10 - 4) +
      '" y="' +
      (lamp.y * 10 - 4) +
      '" fill="' +
      fill +
      '"/>'
    );
  });
  return (
    '<svg aria-hidden="true" viewBox="0 0 160 64">' + dots.join("") + "</svg>"
  );
}
function displayCards(list = galleryList, page = 0) {
  galleryList = list;
  const count = Math.ceil(list.length / 6);
  galleryPage = (page + count) % count;
  $("page").textContent = galleryPage + 1 + " / " + count;
  $("sceneTab").classList.toggle("active", list === scenes);
  $("artTab").classList.toggle("active", list === pictures);
  $("cards").replaceChildren();
  for (const item of list.slice(galleryPage * 6, galleryPage * 6 + 6)) {
    const b = add($("cards"), "button");
    b.innerHTML = thumbnail(item);
    add(b, "span", item.name);
    b.dataset.title = item.name;
    b.onclick = () => applyCard(item);
  }
  syncGallery();
}
function parts(id) {
  return all.filter((i) => profile().settings[i].part === id);
}
function applyCard(item) {
  if (testing) $("cal").click();
  // Keep the user's ordinary profiles intact, including their calibration.
  const entering = !profile().workbench;
  if (entering) {
    previousProfile = profile();
    let slot = profiles.findIndex((p) => p.workbench);
    if (slot < 0) {
      slot = profiles.length;
      profiles.push({
        ...structuredClone(profile()),
        name: "Галерея",
        workbench: true,
      });
    }
    switchProfile(slot);
  }
  checkpoint();
  if (entering) profile().map = previousProfile.map.slice();
  profile().piece = item.name;
  profile().settings = recipe(board, item);
  compiled = profile().settings.map(prepare);
  hits = [];
  select(item.rows ? parts("ink") : all);
  store();
}
function syncGallery() {
  const name = profile().piece;
  $("pickName").textContent = name || "";
  $("tip").textContent = !name
    ? "Выберите рисунок или сцену для всей клавиатуры"
    : profile().workbench
      ? "Сохранить копию через «+ Профиль»"
      : "";
  $("restore").hidden =
    !profile().workbench || !profiles.some((p) => !p.workbench);
  let isMask = false;
  for (const id of ["ink", "back", "edge"]) {
    const ids = parts(id);
    $(id).hidden = !ids.length;
    const active =
      ids.length > 0 &&
      ids.length === selected.size &&
      ids.every((i) => selected.has(i));
    $(id).classList.toggle("active", active);
    if (active) isMask = true;
  }
  $("board").classList.toggle("mask", isMask);
  $("movement").hidden = !name;
  const fx = config().fx;
  $("movement").value = [...selected].every(
    (i) => profile().settings[i].fx === fx,
  )
    ? fx
    : "";
  for (const b of $("cards").children)
    b.classList.toggle("active", name === b.dataset.title);
}
function setupGallery() {
  $("artTab").onclick = () => displayCards(pictures);
  $("sceneTab").onclick = () => displayCards(scenes);
  $("backPage").onclick = () => displayCards(galleryList, galleryPage - 1);
  $("forwardPage").onclick = () => displayCards(galleryList, galleryPage + 1);
  for (const id of ["ink", "back", "edge"])
    $(id).onclick = () => select(parts(id));
  $("movement").add(new Option("Разные эффекты", ""));
  $("movement").options[0].disabled = true;
  effects.forEach((name, i) => $("movement").add(new Option(name, i)));
  $("movement").onchange = (e) => edit({ fx: +e.target.value });
  $("restore").onclick = () => {
    const index = profiles.indexOf(previousProfile);
    switchProfile(index < 0 ? profiles.findIndex((p) => !p.workbench) : index);
  };
}

function setupEditor() {
  effects.forEach((name, i) => {
    const b = add($("effects"), "button");
    let lines = "";
    for (let j = 0; j < 15; j++) {
      const h = [
        12 + 9 * Math.sin(j * 0.52),
        13 + 10 * Math.cos(j * 0.8),
        18,
        4 + 20 * Math.abs(Math.sin(j * 0.5)),
        23 - Math.abs(j - 7) * 2,
        3 + 20 * (j / 15) ** 3,
        4 + 19 * frac(Math.sin(j) * 123),
        10,
        16,
        16,
        4 + 19 * Math.abs(Math.cos(j * 0.65)),
        j === 7 ? 24 : 5,
        5 + 19 * Math.abs(Math.sin(j * 0.6)) ** 6,
        13 + 9 * Math.sin(j + Math.sin(j * 0.7)),
        4 + 20 * Math.exp(-Math.abs(j - 8) * 0.55),
        5 + 18 * Math.abs(Math.sin(j * 2.9)),
        14 + 10 * Math.cos((j - 7) * 0.9),
        6 + 18 * frac(Math.sin(j * 6) * 123),
        7 + 17 * wave(j / 9) ** 5,
        5 + 19 * wave(j / 6),
      ][i];
      const hue = [
        168 + j * 8,
        254 + j * 5,
        j * 23,
        200 + j * 6,
        315 + j * 3,
        20 + j * 2,
        234 + j * 4,
        160 + j * 2,
        26 + j * 16,
        178,
        180 + j * 4,
        320,
        350,
        189 + j * 8,
        112 + j * 3,
        15 + j * 2,
        273 + j * 4,
        170 + j * 9,
        205,
        248 - j * 4,
      ][i];
      const y = i === 7 ? (j * 7) % 18 : 14 - h / 2;
      lines +=
        '<rect x="' +
        j * 4 +
        '" y="' +
        y +
        '" width="3" height="' +
        h +
        '" rx="1.5" fill="hsl(' +
        hue +
        ',90%,68%)"/>';
    }
    b.innerHTML = '<svg viewBox="0 0 60 28">' + lines + "</svg>" + name;
    b.onclick = () => edit({ fx: i });
  });
  $("scheme").add(new Option("Своя палитра", ""));
  $("scheme").options[0].disabled = true;
  for (const name in presets) $("scheme").add(new Option(name, name));
  $("scheme").onchange = (e) => edit({ colors: presets[e.target.value] });
  $("react").onchange = (e) => edit({ react: +e.target.value });
  for (let i = 0; i < 3; i++) {
    const root = add($("colors"), "label"),
      picker = add(root, "input"),
      hex = add(root, "input");
    picker.type = "color";
    hex.type = "text";
    hex.maxLength = 7;
    picker.ariaLabel = "Цвет " + (i + 1);
    hex.ariaLabel = "HEX " + (i + 1);
    function set(value, record) {
      if (!validHex(value)) {
        sync();
        return;
      }
      const colors = config().colors.slice();
      colors[i] = value.toLowerCase();
      edit({ colors }, record);
    }
    picker.onclick = checkpoint;
    picker.oninput = () => set(picker.value, false);
    hex.onchange = () =>
      set(hex.value.startsWith("#") ? hex.value : "#" + hex.value, true);
    hex.onkeydown = (e) => {
      if (e.key === "Enter") hex.blur();
    };
  }
  for (const [k, name] of Object.entries(sliders)) {
    const label = add($("sliders"), "label", name),
      input = add(label, "input");
    input.type = "range";
    input.max = k === "angle" ? 360 : 100;
    input.id = k;
    add(label, "output");
    let changing = false;
    input.oninput = () => {
      edit({ [k]: +input.value }, !changing);
      changing = true;
    };
    input.onchange = () => (changing = false);
  }
}
function sync() {
  syncGallery();
  const s = config();
  const mixed = [...selected].some((i) => profile().settings[i].fx !== s.fx);
  $("effectName").textContent = mixed ? "Несколько эффектов" : effects[s.fx];
  Array.from($("effects").children).forEach((el, i) =>
    el.classList.toggle("active", !mixed && i === s.fx),
  );
  $("react").disabled = s.fx === 10 || s.fx === 11;
  $("react").value = s.fx === 10 || s.fx === 11 ? s.fx - 9 : s.react;
  $("scheme").value =
    Object.keys(presets).find((k) => String(presets[k]) === String(s.colors)) ||
    "";
  $("gradient").style.background =
    "linear-gradient(90deg," + s.colors.join(",") + ")";
  Array.from($("colors").children).forEach((el, i) => {
    el.children[0].value = s.colors[i];
    el.children[1].value = s.colors[i].toUpperCase();
  });
  for (const k in sliders) {
    $(k).value = s[k];
    $(k).nextElementSibling.value = s[k] + (k === "angle" ? "°" : "%");
  }
}
$("model").onchange = load;
$("profile").onchange = (e) => switchProfile(+e.target.value);
$("save").onclick = () => {
  const name = prompt(
    "Имя копии текущего профиля",
    "Профиль " + (profiles.length + 1),
  )?.trim();
  if (!name) return;
  profiles.push({
    ...structuredClone(profile()),
    workbench: false,
    name: name.slice(0, 50),
  });
  switchProfile(profiles.length - 1);
};
$("files").onclick = () => {
  $("del").disabled = profiles.length === 1;
  $("menu").showModal();
};
$("del").onclick = () => {
  if (profiles.length > 1 && confirm("Удалить «" + profile().name + "»?")) {
    profiles.splice(current, 1);
    switchProfile(0);
    $("menu").close();
  }
};
$("exp").onclick = () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ model, profile: profile() })], {
      type: "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Prism-" + model + "-" + profile().name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
$("imp").onclick = () => $("upload").click();
$("upload").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 500000) throw Error("Файл слишком большой");
    const data = JSON.parse(await file.text());
    if (data.model !== model) throw Error("Выберите соответствующую раскладку");
    profiles.push({ ...validate(data.profile), workbench: false });
    switchProfile(profiles.length - 1);
    $("menu").close();
  } catch (err) {
    alert(err.message);
  }
  e.target.value = "";
};
async function disconnect(error) {
  if (!link) return;
  const old = link;
  link = null;
  $("connect").disabled = true;
  try {
    await old.stop();
  } catch {
    error = Error("Не удалось вернуть штатный режим. Переподключите USB.");
  }
  $("status").classList.remove("live");
  $("status").textContent = "Предпросмотр";
  $("connect").textContent = "Подключить USB";
  $("hive").disabled = $("model").disabled = $("connect").disabled = false;
  if (error) message(error.message);
}
$("connect").onclick = async () => {
  if (link) return disconnect();
  if (!navigator.hid)
    return message("Откройте файл в настольном Chrome или Edge с WebHID.");
  $("hive").disabled = $("model").disabled = $("connect").disabled = true;
  try {
    const devices = await navigator.hid.requestDevice({
      filters: [0x3854, 0x306f].map((vendorId) => ({
        vendorId,
        usagePage: 0xff60,
        usage: 97,
      })),
    });
    if (!devices.length) return;
    const device = devices.find((d) => compatible(d, model)) || devices[0];
    const desc =
      device.productName +
      " · " +
      [device.vendorId, device.productId]
        .map((n) => n.toString(16).padStart(4, "0"))
        .join(":");
    $("info").textContent = desc;
    if (!compatible(device, model))
      throw Error(
        desc + " · Не совпадает модель или формат HID. Запись отключена.",
      );
    if (
      model !== "68" &&
      !confirm(
        "Экспериментальный USB-режим Centauri80. Порядок LED может отличаться. Начать проверку режима RGB?",
      )
    )
      return;
    link = new RGBLink(device, model, disconnect);
    await link.start(!!housing);
    $("status").classList.add("live");
    $("status").textContent = desc;
    $("connect").textContent = "Отключить";
    message("");
  } catch (e) {
    if (link) await disconnect(e);
    else message(e.message);
  } finally {
    $("hive").disabled = $("model").disabled = !!link;
    $("connect").disabled = false;
  }
};
navigator.hid?.addEventListener("disconnect", (e) => {
  if (link?.device === e.device) disconnect(Error("Клавиатура отключена"));
});
window.addEventListener("pagehide", () => disconnect());
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 32) return;
  if (!paused) clock += Math.min(0.1, (now - last) / 1000);
  last = now;
  hits = hits.filter((h) => clock - h.time < 4.5);
  const data = [],
    map = profile().map,
    id = probe();
  for (let i = 0; i < leds.length; i++) {
    const rgb = testing
      ? map[i] === id
        ? [200, 200, 200]
        : [0, 0, 0]
      : color(compiled[i], board.lamps[i], i, clock, hits);
    data[map[i]] = rgb;
    const css = "rgb(" + rgb.join(",") + ")";
    if (leds[i].rgb !== css) {
      leds[i].style.setProperty("--rgb", css);
      leds[i].rgb = css;
    }
  }
  for (const k of board.keys)
    k.caption.style.setProperty(
      "--rgb",
      leds[k.ids[Math.floor(k.ids.length / 2)]].rgb,
    );
  link?.draw(data);
}
document.addEventListener("click", (e) => {
  if (e.detail && e.target.closest("button")) document.activeElement?.blur();
});
setupGallery();
setupEditor();
try {
  const m = localStorage.getItem("prism.model");
  if (["68", "79", "81"].includes(m)) $("model").value = m;
} catch {}
load();
requestAnimationFrame(frame);
