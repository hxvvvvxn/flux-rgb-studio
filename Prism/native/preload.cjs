const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("prismPC", {
  foreground: () => ipcRenderer.invoke("prism:foreground"),
  system: (command, value) =>
    ipcRenderer.invoke("prism:system", command, value),
  pulse: (exe) => ipcRenderer.send("prism:pulse", exe),
  onPulse: (fn) => {
    ipcRenderer.on("prism:activity", () => fn());
  },
  tray: () => ipcRenderer.send("prism:tray"),
  onStop: (fn) => {
    ipcRenderer.on("prism:stop", () => fn());
  },
  onExit: (fn) => {
    ipcRenderer.on("prism:exit", async () => {
      try {
        await fn();
      } finally {
        ipcRenderer.send("prism:closed");
      }
    });
  },
});
