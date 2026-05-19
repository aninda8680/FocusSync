import { app, BrowserWindow, ipcMain, Tray, Menu, screen } from 'electron';
import path from 'path';
import { networkInterfaces } from 'os';
import { WebSocketServer } from 'ws';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let tray: Tray | null = null;
let timerOverlay: BrowserWindow | null = null;
let callPopupOverlay: BrowserWindow | null = null;
let dashboardWindow: BrowserWindow | null = null;

let wss: WebSocketServer | null = null;
let focusSessionActive = false;
let focusStartTime: number | null = null;

// Create main hidden window (dashboard/QR)
function createDashboardWindow() {
  dashboardWindow = new BrowserWindow({
    width: 400,
    height: 600,
    show: false, // Initially hidden
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    dashboardWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    dashboardWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  dashboardWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      dashboardWindow?.hide();
    }
  });
}

// Create Timer Overlay
function createTimerOverlay() {
  if (timerOverlay) return;
  
  const primaryDisplay = screen.getPrimaryDisplay();
  const windowWidth = 250;

  timerOverlay = new BrowserWindow({
    width: windowWidth,
    height: 100,
    x: Math.floor((primaryDisplay.bounds.width - windowWidth) / 2),
    y: 0,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  });

  // Make the window click-through except for the notch area
  timerOverlay.setIgnoreMouseEvents(true, { forward: true });

  const url = process.env.VITE_DEV_SERVER_URL 
    ? `${process.env.VITE_DEV_SERVER_URL}#/timer` 
    : `file://${path.join(__dirname, '../dist/index.html')}#/timer`;

  timerOverlay.loadURL(url);
}

// Create Call Popup Overlay
function showCallPopup(callData: any) {
  if (callPopupOverlay) {
    callPopupOverlay.webContents.send('incoming-call', callData);
    return;
  }
  
  callPopupOverlay = new BrowserWindow({
    width: 320,
    height: 200,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  });

  const url = process.env.VITE_DEV_SERVER_URL 
    ? `${process.env.VITE_DEV_SERVER_URL}#/call` 
    : `file://${path.join(__dirname, '../dist/index.html')}#/call`;

  callPopupOverlay.loadURL(url);
  callPopupOverlay.webContents.on('did-finish-load', () => {
    callPopupOverlay?.webContents.send('incoming-call', callData);
  });
}

function hideCallPopup() {
  if (callPopupOverlay) {
    callPopupOverlay.close();
    callPopupOverlay = null;
  }
}

// Setup System Tray
function setupTray() {
  const iconPath = path.join(__dirname, '../public/icon.png');
  tray = new Tray(iconPath);
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'FocusSync', enabled: false },
    { type: 'separator' },
    { label: 'Show Dashboard / QR', click: () => dashboardWindow?.show() },
    { type: 'separator' },
    { label: 'Start Focus', click: () => startFocus() },
    { label: 'Stop Focus', click: () => stopFocus() },
    { type: 'separator' },
    { label: 'Quit', click: () => {
      app.isQuitting = true;
      app.quit();
    }}
  ]);

  tray.setToolTip('FocusSync');
  tray.setContextMenu(contextMenu);
}

// Focus Actions
function startFocus(broadcast = true, startTime?: number) {
  if (focusSessionActive) return;
  focusSessionActive = true;
  focusStartTime = startTime || Date.now();
  createTimerOverlay();
  if (broadcast) {
    broadcastWebSocketMessage({ 
      type: 'focus-started', 
      startTime: focusStartTime 
    });
  }
}

function stopFocus(broadcast = true) {
  if (!focusSessionActive) return;
  focusSessionActive = false;
  focusStartTime = null;
  if (timerOverlay) {
    timerOverlay.close();
    timerOverlay = null;
  }
  if (broadcast) {
    broadcastWebSocketMessage({ type: 'focus-stopped' });
  }
}

// WebSocket Server
function startWebSocketServer() {
  wss = new WebSocketServer({ port: 8080 });

  wss.on('connection', (ws) => {
    console.log('Phone connected');
    ws.send(JSON.stringify({ 
      type: 'status', 
      focusActive: focusSessionActive,
      startTime: focusStartTime
    }));

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'incoming-call') {
          if (focusSessionActive) {
            showCallPopup(data.payload);
          }
        } else if (data.type === 'call-ended') {
          hideCallPopup();
        } else if (data.type === 'focus-started') {
          startFocus(false); // Don't broadcast back
        } else if (data.type === 'focus-stopped') {
          stopFocus(false); // Don't broadcast back
        }
      } catch (err) {
        console.error('WebSocket msg error:', err);
      }
    });

    ws.on('close', () => console.log('Phone disconnected'));
  });
}

function broadcastWebSocketMessage(msg: any) {
  if (!wss) return;
  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(JSON.stringify(msg));
    }
  });
}

app.whenReady().then(() => {
  createDashboardWindow();
  setupTray();
  startWebSocketServer();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createDashboardWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // Keep running in tray
  }
});

// IPC Handlers
ipcMain.handle('get-qr-data', () => {
  const nets = networkInterfaces();
  let localIp = 'localhost';

  for (const name of Object.keys(nets)) {
    // Skip WSL, Docker, and VMware virtual adapters
    if (name.toLowerCase().includes('wsl') || 
        name.toLowerCase().includes('vethernet') || 
        name.toLowerCase().includes('virtual') ||
        name.toLowerCase().includes('vmware')) {
      continue;
    }

    for (const net of nets[name] || []) {
      // Pick the first valid external IPv4 address
      if (net.family === 'IPv4' && !net.internal && localIp === 'localhost') {
        localIp = net.address;
      }
    }
  }
  
  // Fallback: If we only found virtual adapters but still need an IP, we might have skipped everything.
  // We can just keep the first one we find.
  if (localIp === 'localhost') {
    for (const name of Object.keys(nets)) {
      for (const net of nets[name] || []) {
        if (net.family === 'IPv4' && !net.internal) {
          localIp = net.address;
          break;
        }
      }
    }
  }
  
  console.log('=== GENERATING QR CODE WITH IP:', localIp, '===');
  return { ip: localIp, port: 8080 };
});

ipcMain.on('call-action', (event, action) => {
  // action: 'accept', 'decline', 'silent'
  broadcastWebSocketMessage({ type: 'call-action', payload: action });
  if (action !== 'accept') {
    hideCallPopup();
  }
});

ipcMain.on('move-timer-window', (event, x) => {
  if (timerOverlay) {
    timerOverlay.setPosition(Math.round(x), 0);
  }
});

ipcMain.handle('get-timer-position', () => {
  if (timerOverlay) {
    const [x, y] = timerOverlay.getPosition();
    return { x, y };
  }
  return { x: 0, y: 0 };
});

ipcMain.on('start-focus', () => {
  startFocus();
});

ipcMain.on('stop-focus', () => {
  stopFocus();
});

ipcMain.on('restart-focus', () => {
  stopFocus();
  setTimeout(() => startFocus(), 100);
});

ipcMain.handle('get-focus-status', () => {
  return {
    active: focusSessionActive,
    startTime: focusStartTime
  };
});

ipcMain.on('set-ignore-mouse-events', (event, ignore, options) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) {
    win.setIgnoreMouseEvents(ignore, options);
  }
});
