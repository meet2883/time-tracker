import { contextBridge, ipcRenderer } from 'electron';

export interface TimerPreset {
  id: string;
  name: string;
  duration: number;
  category?: string;
}

export interface ElectronAPI {
  timer: {
    start: (task: { name: string; duration: number; category?: string }) => Promise<any>;
    pause: () => Promise<any>;
    resume: () => Promise<any>;
    stop: () => Promise<any>;
    restart: () => Promise<any>;
    getStatus: () => Promise<any>;
    userInteraction: () => Promise<any>;
    onUpdate: (callback: (status: any) => void) => void;
    onCompleted: (callback: (taskName: string) => void) => void;
  };
  activities: {
    getToday: () => Promise<any[]>;
    getByDateRange: (startDate: string, endDate: string) => Promise<any[]>;
    getStats: () => Promise<any>;
  };
  tasks: {
    getAll: () => Promise<any[]>;
    delete: (taskId: number) => Promise<any>;
  };
  presets: {
    getAll: () => Promise<TimerPreset[]>;
    save: (preset: Omit<TimerPreset, 'id'>) => Promise<TimerPreset>;
    delete: (presetId: string) => Promise<void>;
  };
  notifications: {
    show: (title: string, body: string) => void;
  };
}

const electronAPI: ElectronAPI = {
  timer: {
    start: (task) => ipcRenderer.invoke('timer:start', task),
    pause: () => ipcRenderer.invoke('timer:pause'),
    resume: () => ipcRenderer.invoke('timer:resume'),
    stop: () => ipcRenderer.invoke('timer:stop'),
    restart: () => ipcRenderer.invoke('timer:restart'),
    getStatus: () => ipcRenderer.invoke('timer:getStatus'),
    userInteraction: () => ipcRenderer.invoke('timer:userInteraction'),
    onUpdate: (callback) => {
      ipcRenderer.on('timer:update', (_, status) => callback(status));
    },
    onCompleted: (callback) => {
      ipcRenderer.on('timer:completed', (_, taskName) => callback(taskName));
    },
  },
  activities: {
    getToday: () => ipcRenderer.invoke('activities:getToday'),
    getByDateRange: (startDate, endDate) => ipcRenderer.invoke('activities:getByDateRange', startDate, endDate),
    getStats: () => ipcRenderer.invoke('activities:getStats'),
  },
  tasks: {
    getAll: () => ipcRenderer.invoke('tasks:getAll'),
    delete: (taskId) => ipcRenderer.invoke('tasks:delete', taskId),
  },
  presets: {
    getAll: () => ipcRenderer.invoke('presets:getAll'),
    save: (preset) => ipcRenderer.invoke('presets:save', preset),
    delete: (presetId) => ipcRenderer.invoke('presets:delete', presetId),
  },
  notifications: {
    show: (title, body) => ipcRenderer.send('show-notification', title, body),
  },
};

contextBridge.exposeInMainWorld('electron', electronAPI);

declare global {
  interface Window {
    electron: ElectronAPI;
  }
}
