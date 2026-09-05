/* eslint-disable @typescript-eslint/no-explicit-any */
import { ipcRenderer, contextBridge } from 'electron'

const _listeners = new Map<string, Map<any, any>>();

contextBridge.exposeInMainWorld('ipcRenderer', {
  on(channel: string, listener: (...args: any[]) => void) {
    const wrapped = (_event: any, ...args: any[]) => listener(...args);
    let channelMap = _listeners.get(channel);
    if (!channelMap) {
      channelMap = new Map();
      _listeners.set(channel, channelMap);
    }
    channelMap.set(listener, wrapped);
    ipcRenderer.on(channel, wrapped);
  },
  off(channel: string, listener: (...args: any[]) => void) {
    const channelMap = _listeners.get(channel);
    if (channelMap) {
      const wrapped = channelMap.get(listener);
      if (wrapped) {
        ipcRenderer.off(channel, wrapped);
        channelMap.delete(listener);
      }
    }
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args
    return ipcRenderer.send(channel, ...omit)
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args
    return ipcRenderer.invoke(channel, ...omit)
  },

  // You can expose other APTs you need here.
  // ...
})
