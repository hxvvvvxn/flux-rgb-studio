const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("prismPC", {
  foreground: () => ipcRenderer.invoke("prism:foreground"),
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
