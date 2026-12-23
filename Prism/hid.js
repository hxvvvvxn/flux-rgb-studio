"use strict";
function checksum(bytes) {
  let n = 65535;
  for (const byte of bytes) {
    n ^= byte << 8;
    for (let b = 0; b < 8; b++)
      n = ((n << 1) ^ (n & 32768 ? 0x1021 : 0)) & 65535;
  }
  return n;
}
function packet(cmd, data) {
  const out = new Uint8Array(64),
    crc = checksum(data);
  out.set([15, cmd, data.length, 0, 0, 0, crc & 255, crc >> 8, ...data]);
  return out;
}
function* packets(frame) {
  for (let i = 0; i < frame.length; i += 17) {
    const block = frame.slice(i, i + 17);
    yield packet(134, [
      Number(i + block.length === frame.length),
      block.length,
      0,
      i & 255,
      i >> 8,
      ...block.flat(),
    ]);
  }
}
function compatible(dev, model) {
  const name = dev.productName || "";
  return (
    [0x3854, 0x306f].includes(dev.vendorId) &&
    !/dongle|receiver|2\.4g/i.test(name) &&
    (model === "68"
      ? (dev.vendorId === 0x3854 && dev.productId === 0x040f) ||
        /made[ _-]*68.*(v *2|u2)/i.test(name)
      : /centauri[ _-]*80/i.test(name)) &&
    dev.collections.some(
      (c) =>
        c.usagePage === 0xff60 &&
        c.usage === 97 &&
        c.outputReports.some(
          (r) =>
            r.reportId === 0 &&
            r.items.reduce((n, i) => n + i.reportSize * i.reportCount, 0) ===
              512,
        ),
    )
  );
}
class RGBLink {
  constructor(device, model, onError) {
    this.device = device;
    this.model = model;
    this.onError = onError;
    this.receive = ({ data }) => {
      const d = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
      if (
        d.length < 12 ||
        d[0] !== 15 ||
        d[4] !== 0 ||
        d[2] < 4 ||
        d[2] > 56 ||
        d[3] ||
        checksum(d.slice(8, 8 + d[2])) !== (d[6] | (d[7] << 8))
      )
        return;
      const code = data.getUint32(8, true);
      if (this.awaiting?.cmd === d[1]) this.awaiting.finish(code);
      else if (code && d[1] === 6 && this.running)
        this.onError(new Error("Контроллер отклонил кадр · " + code));
    };
  }
  async command(cmd, value) {
    let timer;
    const ack = new Promise((resolve) => {
      this.awaiting = { cmd: cmd & 127, finish: resolve };
      timer = setTimeout(() => resolve(null), 900);
    });
    try {
      await this.device.sendReport(0, packet(cmd, [value]));
      const code = await ack;
      if (code === null && this.model !== "68")
        throw Error("Нет подтверждения от Centauri80. Поток остановлен.");
      if (code) throw Error("Отказ HID · " + code);
    } finally {
      clearTimeout(timer);
      this.awaiting = null;
    }
  }
  async start(housing = false) {
    if (!compatible(this.device, this.model))
      throw Error("Неизвестная ревизия. Запись отключена.");
    await this.device.open();
    this.device.addEventListener("inputreport", this.receive);
    this.claimed = true;
    await this.command(133, 1);
    await this.command(131, this.model === "68" || housing ? 7 : 1);
    this.running = true;
  }
  draw(frame) {
    if (!this.running || this.pending) return;
    this.pending = this.write(frame)
      .catch((e) => {
        if (this.running) this.onError(e);
      })
      .finally(() => (this.pending = null));
  }
  async write(frame) {
    for (const bytes of packets(frame)) {
      if (!this.running) return;
      await this.device.sendReport(0, bytes);
    }
  }
  async stop() {
    this.running = false;
    this.device.removeEventListener("inputreport", this.receive);
    await this.pending;
    if (!this.device.opened) return;
    try {
      if (this.claimed) await this.device.sendReport(0, packet(133, [0]));
    } finally {
      await this.device.close();
    }
  }
}
