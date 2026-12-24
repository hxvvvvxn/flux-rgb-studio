"use strict";

// Temporary previews are consumed only after the actual USB pixel is written.
const benchTools = { fade: 250, page: "main", drag: null, sample: null };
function cancelAudition() {
  clearTimeout(benchTools.timer);
  if (benchTools.sample) $("hState").textContent = benchTools.sample.label;
  benchTools.sample = null;
}
function auditionTile(btn, id, response) {
  if (
    !home.open ||
    home.cinema ||
    benchTools.drag ||
    !btn.matches(":hover") ||
    pressed.size
  )
    return;
  const target = home.picking ? null : response ? homeTarget() : currentArea();
  const mask = home.picking?.keys.size
    ? [...home.picking.keys]
    : target
      ? areaKeys(target)
      : board.keys;
  const selected = new Set(mask.flatMap((k) => k.ids));
  const style =
    target?.pixels.find(Boolean) ||
    (!response && profile().background ? profile().settings[0] : null);
  const cfg = prepare(
    response
      ? { ...defaults, ...style, react: id, only: true, fx: 9, level: 100 }
      : {
          ...areaStyle(id),
          speed: style?.speed ?? 45,
          angle:
            id === 60 && style?.fx !== 60
              ? 90
              : (style?.angle ?? defaults.angle),
          size: style?.size ?? defaults.size,
          trail: style?.trail,
          level: style?.level || defaults.level,
          reverse: style?.reverse,
          colors:
            id >= reelStart ? fxPalette(id) : style?.colors || defaults.colors,
        },
  );
  const origins = demoCodes({
    react: id,
    keys: mask.map((k) => k.code),
    sourceKeys: target?.sourceKeys,
  });

  const events = origins.map((k, n) => ({
    ...board.lamps[k.ids[0]],
    ids: k.ids,
    time: n * 0.11,
    up: 0.68 + n * 0.1,
  }));
  if (response) cfg.gate = target?.sourceKeys;
  benchTools.sample = {
    cfg,
    events,
    selected,
    start: clock,
    response,
    label: $("hState").textContent,
  };
  $("hState").textContent = "На макете · " + btn.textContent;
}
function auditionPixel(i, rgb) {
  const sample = benchTools.sample;
  if (
    !sample?.selected.has(i) ||
    mutedKeys.has(i) ||
    profile().disabled.includes("Клавиши")
  )
    return rgb;
  const t = (clock - sample.start) % 2.4;
  const next = color(sample.cfg, board.lamps[i], i, t, sample.events).map((v) =>
    Math.round((v * profile().master * idleScale) / 100),
  );
  return corrected(next);
}
function clearTileDrag() {
  benchTools.drag = null;
  $("board")
    .querySelectorAll(".dropLED")
    .forEach((l) => l.classList.remove("dropLED"));
}
function connectTile(btn, id, response) {
  btn.draggable = true;
  btn.onpointerenter = (e) => {
    cancelAudition();
    if (e.pointerType !== "touch" && !reduceMotion.matches)
      benchTools.timer = setTimeout(() => auditionTile(btn, id, response), 280);
  };
  btn.onpointerdown = btn.onpointerleave = cancelAudition;
  btn.ondragstart = (e) => {
    cancelAudition();
    benchTools.drag = { id, response };
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData("text/plain", btn.textContent);
  };
  btn.ondragend = clearTileDrag;
}
function dragTarget(e) {
  const key = board.keys.find(
    (k) => k.caption.parentElement === e.target.closest(".key"),
  );
  if (!key) return null;
  return home.picking?.keys.has(key) ? home.picking.keys : new Set([key]);
}
function benchDrop() {
  const root = $("board");
  root.addEventListener("dragover", (e) => {
    if (!benchTools.drag) return;
    const keys = dragTarget(e);
    const ids = new Set(keys ? [...keys].flatMap((k) => k.ids) : []);
    for (const i of all) leds[i].classList.toggle("dropLED", ids.has(i));
    if (!keys) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  });
  root.addEventListener("drop", (e) => {
    if (!benchTools.drag || !home.open) return;
    e.preventDefault();
    const keys = dragTarget(e),
      { id, response } = benchTools.drag;
    clearTileDrag();
    if (!keys || !homeGuard(null)) return;
    if (
      profile().background &&
      profile().settings.some(homeReact) &&
      profile().stack.length + 2 > limitLayers
    )
      return homeNote(
        "Для зоны и встроенного отклика нужны два свободных слоя.",
      );
    home.picking = { keys, layer: null, reaction: response };
    areaCommit(id);
  });
  window.addEventListener("blur", () => {
    clearTileDrag();
    cancelAudition();
  });
}
function lightTransition(fn) {
  const before = lastColors.slice();
  fn();
  if (
    !reduceMotion.matches &&
    benchTools.fade &&
    before.length === all.length &&
    !profile().blackout
  ) {
    fadeFrom = before;
    fadeStart = performance.now();
    fadeDuration = benchTools.fade;
  }
}
function benchSettings(root, s, response, set) {
  const tabs = add(root, "div", "", "hOptions benchTabs");
  for (const [code, label] of [
    ["main", "Основное"],
    ["motion", "Движение"],
    ["saved", "Мои"],
  ])
    homeButton(
      tabs,
      label,
      () => {
        benchTools.page = code;
        homeSync();
        $("hDetails").scrollTop = 0;
      },
      benchTools.page === code,
    );
  if (benchTools.page === "main") return false;
  if (benchTools.page === "saved") {
    savedPanel(root, s, response, set);
    return true;
  }
  if (!s) {
    add(root, "p", "Сначала выберите эффект.");
    return true;
  }
  const moving = response || ![8, 9].includes(s.fx);
  function range(label, field, value) {
    homeRange(root, label, value, (n, f) => {
      set({ [field]: n }, f, false);
      if (response) homeDemo();
    });
  }
  if (moving) range("Скорость", "speed", s.speed);
  if (response) range("Интенсивность", "power", s.power ?? 100);
  // Only surface parameters that actually affect the chosen renderer.
  const mode = homeReact(s);
  const scale = response
    ? [1, 3, 4, 12, 14, 17, 22, 24, 29, 30].includes(mode) || mode >= 31
    : ![4, 9, 28].includes(s.fx);
  const rotate = response
    ? [14, 30, 32, 33, 40, 41, 42, 44].includes(mode)
    : ![4, 6, 9, 12, 27, 28, 37].includes(s.fx);
  const reverse = response
    ? [30, 31, 32, 33, 34, 37, 40, 41, 42, 44].includes(mode)
    : ![8, 9, 14].includes(s.fx);
  if (scale) range(response ? "Радиус" : "Масштаб", "size", s.size);
  if (response || s.fx === 60) range("Длина следа", "trail", s.trail ?? 48);
  if (rotate || reverse) {
    const angles = homeGroup(root, "Направление");
    if (rotate)
      for (const [angle, label] of [
        [0, "→"],
        [90, "↓"],
        [180, "←"],
        [270, "↑"],
      ])
        homeButton(
          angles,
          label,
          () => {
            set({ angle });
            if (response) homeDemo();
          },
          angle === s.angle,
        ).ariaLabel = "Угол " + angle;
    if (reverse)
      homeButton(
        angles,
        "Реверс",
        () => {
          set({ reverse: !s.reverse });
          if (response) homeDemo();
        },
        !!s.reverse,
      );
  }
  if (!response) {
    const row = homeGroup(root, "Переход между эффектами");
    for (const [ms, label] of [
      [0, "Сразу"],
      [250, "0,25 с"],
      [600, "0,6 с"],
    ])
      homeButton(
        row,
        label,
        () => {
          benchTools.fade = ms;
          saveLocal("effectFade", ms);
          homeSync();
        },
        ms === benchTools.fade,
      );
  }
  return true;
}
function readEffects() {
  try {
    const list = JSON.parse(localStorage.getItem("prism.customEffects"));
    if (Array.isArray(list))
      return list
        .filter(
          (it) =>
            it &&
            typeof it.name === "string" &&
            typeof it.response === "boolean" &&
            it.style &&
            typeof it.style === "object",
        )
        .slice(0, 40);
  } catch {}
  return [];
}
function effectValues(s, response) {
  s = {
    ...(response
      ? { trigger: "press", decay: 100, power: 100, accent: null }
      : {}),
    ...s,
  };
  const fields = response
    ? ["react", "power", "decay", "trigger", "accent", "colors"]
    : ["fx", "colors"];
  const values = {};
  if (response) s.react = homeReact(s);
  for (const k of [
    ...fields,
    "speed",
    "level",
    "angle",
    "reverse",
    "size",
    "trail",
  ])
    if (s[k] !== undefined) values[k] = structuredClone(s[k]);
  values.reverse = !!s.reverse;
  values.trail = s.trail ?? 48;
  return values;
}
function savedPanel(root, s, response, set) {
  const list = readEffects();
  if (s && (response || !isRoute(s.fx))) {
    const row = homeGroup(root, "Сохранить параметры");
    const name = add(row, "input");
    name.type = "text";
    name.maxLength = 35;
    name.ariaLabel = "Имя эффекта";
    name.value = response ? reactions[homeReact(s)] : fxName(s.fx);
    homeButton(row, "★ Сохранить", () => {
      if (!name.value.trim()) return name.focus();
      if (list.length >= 40)
        return homeNote("В избранном 40 эффектов. Уберите один.");
      list.unshift({
        response,
        name: name.value.trim(),
        style: effectValues(s, response),
      });
      saveLocal("customEffects", list);
      homeSync();
    });
  }
  const rows = add(root, "div", "", "benchSaved");
  list.forEach((v, i) => {
    if (v.response !== response) return;
    const row = add(rows, "div", "", "hOptions");
    homeButton(row, v.name, () => {
      const style = effectValues(v.style, response);
      try {
        if (
          response
            ? !Number.isInteger(style.react) || style.react < 1
            : !motionIds.includes(style.fx) || [10, 11].includes(style.fx)
        )
          throw Error();
        const p = fresh();
        p.settings[0] = { ...defaults, ...style };
        validate(p);
        if (response) {
          set(style);
          homeDemo();
        } else lightTransition(() => set(style));
      } catch {
        homeNote("Параметры недоступны для этой версии.");
      }
    });
    homeButton(row, "×", () => {
      list.splice(i, 1);
      saveLocal("customEffects", list);
      homeSync();
    }).ariaLabel = "Убрать " + v.name;
  });
  if (!rows.children.length)
    add(
      root,
      "p",
      "Здесь будут ваши настройки " + (response ? "откликов." : "подсветки."),
    );
}
function inspectKey(k) {
  if (!k) return;
  home.inspect = k.code;
  if (home.page !== "inspect") {
    home.previous = home.page;
    homePage("inspect");
  } else homeSync(true);
}
function stampKey(from, to) {
  const p = profile();
  if (!from || from === to) return;
  const pairs = to.ids.map((i, n) => [
    from.ids[Math.floor(((n + 0.5) * from.ids.length) / to.ids.length)],
    i,
  ]);
  const affected = (l) =>
    pairs.some(([src, dest]) => l.pixels[src] || l.pixels[dest]) ||
    l.sourceKeys?.includes(from.code) ||
    l.sourceKeys?.includes(to.code);
  if (p.stack.some((l) => l.locked && affected(l)))
    return homeNote("Слой защищён. Сначала снимите защиту.");
  if (
    p.stack.some(
      (l) => l.sourceKeys?.length === 1 && l.sourceKeys[0] === to.code,
    )
  )
    return homeNote(
      "Сначала назначьте другой запуск для отклика этой клавиши.",
    );
  homeEdit(() => {
    for (const [src, dest] of pairs) {
      p.settings[dest] = structuredClone(p.settings[src]);
      setMuted(dest, mutedKeys.has(src));
      for (const l of p.stack) {
        if (l.locked) continue;
        l.pixels[dest] = structuredClone(l.pixels[src]);
        if (l.mask) {
          const mask = new Set(l.mask);
          if (mask.has(src)) mask.add(dest);
          else mask.delete(dest);
          l.mask = [...mask];
        }
      }
    }
    for (const l of p.stack)
      if (!l.locked && l.sourceKeys) {
        const gate = new Set(l.sourceKeys);
        if (gate.has(from.code)) gate.add(to.code);
        else if (gate.size > 1) gate.delete(to.code);
        l.sourceKeys = [...gate];
      }
  });
}
function inspectPanel(root, side) {
  const p = profile();
  const k =
    board.keys.find((k) => k.code === home.inspect) ||
    board.keys.find((k) => k.code === "KeyG");
  const i = k.ids[Math.floor(k.ids.length / 2)];
  for (const key of board.keys)
    key.caption.parentElement.classList.toggle("inspecting", key === k);
  const bar = add(root, "div", "", "hOptions hSticky");
  add(bar, "strong", k.label + " · " + k.ids.length + " LED");
  homeButton(bar, "Проверить", () => hit(k.ids));
  homeButton(
    bar,
    home.stamp ? "Завершить" : "Пипетка",
    () => {
      home.stamp = home.stamp ? null : k;
      homeSync();
    },
    !!home.stamp,
  );
  const muted = k.ids.every((id) => mutedKeys.has(id));
  homeButton(bar, muted ? "Включить" : "Выключить", () =>
    homeEdit(() => k.ids.forEach((id) => setMuted(id, !muted))),
  );
  const styles = [...p.stack].reverse();
  if (p.background)
    styles.push({ name: "Фон", enabled: true, pixels: p.settings });
  for (const l of styles) {
    const pixels = k.ids.map((id) => l.pixels[id]).filter(Boolean);
    const source = l.sourceKeys?.includes(k.code);
    if (!source && !pixels.length) continue;
    const row = add(root, "div", "", "hLine");
    const label = add(row, "div");
    add(label, "b", l.name);
    const names = [
      ...homeDescribe(pixels, false),
      ...homeDescribe(pixels, true),
    ];
    if (source) names.push("Запускает отклик");
    if (
      !l.enabled ||
      l.opacity === 0 ||
      (l.mask && !k.ids.some((id) => l.mask.includes(id)))
    )
      names.push("Скрыт");
    add(label, "small", names.join(" · ") || "Выкл.");
    if (p.stack.includes(l))
      homeButton(row, "К слою", () => {
        home.inspected = l;
        homePage("layers");
      });
  }
  if (root.childElementCount === 1)
    add(root, "p", "На этой клавише нет эффектов.");
  add(
    side,
    "strong",
    home.stamp ? "Копирование · " + home.stamp.label : "Цвет на выходе",
    "hNow",
  );
  for (const id of k.ids) {
    const row = add(side, "div", "", "benchLED");
    row.dataset.lamp = id;
    add(row, "i");
    add(row, "span", "LED " + p.map[id]);
    add(row, "code");
  }
  add(
    side,
    "p",
    home.stamp
      ? "Нажимайте на макете клавиши назначения. Заменятся их цвета, слои и отключение. Ctrl+Z отменяет один шаг."
      : "Щёлкните клавишу на макете или нажмите её на клавиатуре. Пипетка копирует настройки на другую клавишу.",
  );
  homeButton(side, "Назад", exitInspect);
}
function exitInspect() {
  homePage(home.previous || "light");
}
function updateReadout(data, map) {
  for (const el of $("hDetails").querySelectorAll("[data-lamp]")) {
    const rgb = data[map[+el.dataset.lamp]],
      hex = hexOf(rgb).toUpperCase();
    if (el.lastChild.textContent === hex) continue;
    el.lastChild.textContent = hex;
    el.firstChild.style.background = hex;
  }
}
function cinema(on) {
  cancelAudition();
  home.cinema = on;
  $("home").classList.toggle("cinema", on);
  $("hCinema").textContent = on ? "Выйти · Esc" : "На весь экран";
  if (on) {
    $("hCinema").blur();
    if (document.fullscreenEnabled)
      $("home")
        .requestFullscreen()
        .catch(() => {});
  } else if (document.fullscreenElement === $("home"))
    document.exitFullscreen().catch(() => {});
}
function setupWorkbench() {
  try {
    const ms = JSON.parse(localStorage.getItem("prism.effectFade"));
    if ([0, 250, 600].includes(ms)) benchTools.fade = ms;
  } catch {}
  benchDrop();
  $("hInspect").onclick = () =>
    home.page === "inspect"
      ? exitInspect()
      : inspectKey(
          board.keys.find((k) => k.code === home.inspect) ||
            board.keys.find((k) => k.code === "KeyG"),
        );
  $("hCinema").onclick = () => cinema(!home.cinema);
  document.addEventListener("fullscreenchange", () => {
    if (home.cinema && !document.fullscreenElement) cinema(false);
  });
}
