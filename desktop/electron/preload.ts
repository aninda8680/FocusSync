import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  getQrData: () => ipcRenderer.invoke('get-qr-data'),
  sendCallAction: (action: string) => ipcRenderer.send('call-action', action),
  onIncomingCall: (callback: (callData: any) => void) => {
    ipcRenderer.on('incoming-call', (_event, value) => callback(value));
  },
  moveTimerWindow: (x: number) => ipcRenderer.send('move-timer-window', x),
  getTimerPosition: () => ipcRenderer.invoke('get-timer-position'),
  startFocus: () => ipcRenderer.send('start-focus'),
  stopFocus: () => ipcRenderer.send('stop-focus'),
  restartFocus: () => ipcRenderer.send('restart-focus'),
  getFocusStatus: () => ipcRenderer.invoke('get-focus-status'),
  setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }) => 
    ipcRenderer.send('set-ignore-mouse-events', ignore, options)
});
