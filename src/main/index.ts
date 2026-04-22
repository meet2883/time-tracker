import { app, BrowserWindow, ipcMain, Notification } from 'electron';
import * as path from 'path';
import { ActivityTracker } from './services/activityTracker';
import { TimerService } from './services/timerService';
import { DatabaseService } from './services/database';

let mainWindow: BrowserWindow | null = null;
const isDev = process.env.NODE_ENV !== 'production';

// Services
let db: DatabaseService;
let activityTracker: ActivityTracker;
let timerService: TimerService;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'hiddenInset',
  });

  // Update timer service with main window reference
  if (timerService) {
    timerService.setMainWindow(mainWindow);
  }

  // Load renderer
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Initialize services
async function initializeServices() {
  db = new DatabaseService();
  await db.initialize();

  activityTracker = new ActivityTracker(db);
  timerService = new TimerService(db, mainWindow);

  // Start activity tracking
  activityTracker.start();
}

app.whenReady().then(async () => {
  // Request notification permission (especially for Linux)
  if (!Notification.isSupported()) {
    console.warn('Notifications are not supported on this system');
  } else {
    // On Linux, we need to request permission
    if (process.platform === 'linux') {
      // Try to show a test notification to ensure it works
      new Notification({
        title: 'Time Tracker',
        body: 'Notifications are enabled!',
      }).show();
    }
  }

  await initializeServices();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers
ipcMain.handle('timer:start', async (_, task: { name: string; duration: number; category?: string }) => {
  return timerService.start(task.name, task.duration, task.category);
});

ipcMain.handle('timer:pause', async () => {
  return timerService.pause();
});

ipcMain.handle('timer:resume', async () => {
  return timerService.resume();
});

ipcMain.handle('timer:stop', async () => {
  return timerService.stop();
});

ipcMain.handle('timer:restart', async () => {
  return timerService.restart();
});

ipcMain.handle('timer:getStatus', async () => {
  return timerService.getStatus();
});

ipcMain.handle('timer:userInteraction', async () => {
  timerService.onUserInteraction();
  return { success: true };
});

// Timer Presets
interface TimerPreset {
  id: string;
  name: string;
  duration: number;
  category?: string;
}

ipcMain.handle('presets:getAll', async () => {
  const data = db.getData();
  return data.presets || [];
});

ipcMain.handle('presets:save', async (_, preset: Omit<TimerPreset, 'id'>) => {
  const data = db.getData();
  if (!data.presets) data.presets = [];

  const newPreset: TimerPreset = {
    id: Date.now().toString(),
    ...preset,
  };

  data.presets.push(newPreset);
  db.saveData(data);
  return newPreset;
});

ipcMain.handle('presets:delete', async (_, presetId: string) => {
  const data = db.getData();
  if (!data.presets) return;

  data.presets = data.presets.filter(p => p.id !== presetId);
  db.saveData(data);
});

ipcMain.handle('activities:getToday', async () => {
  return db.getTodayActivities();
});

ipcMain.handle('activities:getByDateRange', async (_, startDate: string, endDate: string) => {
  return db.getActivitiesByDateRange(startDate, endDate);
});

ipcMain.handle('activities:getStats', async () => {
  return db.getStats();
});

ipcMain.handle('tasks:getAll', async () => {
  return db.getAllTasks();
});

ipcMain.handle('tasks:delete', async (_, taskId: number) => {
  return db.deleteTask(taskId);
});

// Notification handler
ipcMain.on('show-notification', (_, title: string, body: string) => {
  new Notification({ title, body }).show();
});
