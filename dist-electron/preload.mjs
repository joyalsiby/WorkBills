"use strict";
const electron = require("electron");
const _listeners = /* @__PURE__ */ new Map();
electron.contextBridge.exposeInMainWorld("ipcRenderer", {
  on(channel, listener) {
    const wrapped = (_event, ...args) => listener(...args);
    let channelMap = _listeners.get(channel);
    if (!channelMap) {
      channelMap = /* @__PURE__ */ new Map();
      _listeners.set(channel, channelMap);
    }
    channelMap.set(listener, wrapped);
    electron.ipcRenderer.on(channel, wrapped);
  },
  off(channel, listener) {
    const channelMap = _listeners.get(channel);
    if (channelMap) {
      const wrapped = channelMap.get(listener);
      if (wrapped) {
        electron.ipcRenderer.off(channel, wrapped);
        channelMap.delete(listener);
      }
    }
  },
  send(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.send(channel, ...omit);
  },
  invoke(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.invoke(channel, ...omit);
  }
  // You can expose other APTs you need here.
  // ...
});
