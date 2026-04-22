import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';

export interface Activity {
  id: number;
  appName: string;
  windowTitle: string;
  duration: number;
  timestamp: number;
  category?: string;
}

export interface Task {
  id: number;
  name: string;
  plannedDuration: number;
  actualDuration: number;
  status: 'running' | 'paused' | 'completed' | 'stopped';
  category?: string;
  startTime: number;
  endTime?: number;
}

export interface AppUsage {
  appName: string;
  totalDuration: number;
  percentage: number;
}

export interface TimerPreset {
  id: string;
  name: string;
  duration: number;
  category?: string;
}

interface DataStore {
  activities: Activity[];
  tasks: Task[];
  presets?: TimerPreset[];
}

export class DatabaseService {
  private dataPath: string | null = null;
  private data: DataStore = { activities: [], tasks: [], presets: [] };

  async initialize() {
    const userDataPath = app.getPath('userData');
    this.dataPath = path.join(userDataPath, 'time-tracker-data.json');

    // Load existing data or create new file
    if (fs.existsSync(this.dataPath)) {
      const rawData = fs.readFileSync(this.dataPath, 'utf-8');
      this.data = JSON.parse(rawData);
      // Ensure presets array exists
      if (!this.data.presets) {
        this.data.presets = [];
      }
    } else {
      this.writeData();
    }
  }

  getData(): DataStore {
    return this.data;
  }

  saveData(data: DataStore) {
    if (!this.dataPath) return;
    this.data = data;
    fs.writeFileSync(this.dataPath, JSON.stringify(this.data, null, 2));
  }

  private writeData() {
    if (!this.dataPath) return;
    fs.writeFileSync(this.dataPath, JSON.stringify(this.data, null, 2));
  }

  private getNextActivityId(): number {
    if (this.data.activities.length === 0) return 1;
    return Math.max(...this.data.activities.map(a => a.id)) + 1;
  }

  private getNextTaskId(): number {
    if (this.data.tasks.length === 0) return 1;
    return Math.max(...this.data.tasks.map(t => t.id)) + 1;
  }

  // Activity operations
  saveActivity(activity: Omit<Activity, 'id'>) {
    const newActivity: Activity = {
      id: this.getNextActivityId(),
      ...activity,
    };
    this.data.activities.push(newActivity);
    this.writeData();
    return newActivity;
  }

  getTodayActivities(): Activity[] {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const timestamp = startOfDay.getTime();

    return this.data.activities
      .filter(a => a.timestamp >= timestamp)
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  getActivitiesByDateRange(startDate: string, endDate: string): Activity[] {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).setHours(23, 59, 59, 999);

    return this.data.activities
      .filter(a => a.timestamp >= start && a.timestamp <= end)
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  // Task operations
  createTask(task: Omit<Task, 'id'>): number {
    const newTask: Task = {
      id: this.getNextTaskId(),
      ...task,
    };
    this.data.tasks.push(newTask);
    this.writeData();
    return newTask.id;
  }

  updateTask(id: number, updates: Partial<Task>) {
    const index = this.data.tasks.findIndex(t => t.id === id);
    if (index === -1) return;

    this.data.tasks[index] = {
      ...this.data.tasks[index],
      ...updates,
    };
    this.writeData();
  }

  getActiveTask(): Task | null {
    return this.data.tasks
      .filter(t => t.status === 'running' || t.status === 'paused')
      .sort((a, b) => b.startTime - a.startTime)[0] || null;
  }

  getAllTasks(): Task[] {
    return [...this.data.tasks].sort((a, b) => b.startTime - a.startTime);
  }

  deleteTask(id: number) {
    this.data.tasks = this.data.tasks.filter(t => t.id !== id);
    this.writeData();
  }

  // Statistics
  getStats() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    // Total activities
    const totalActivities = this.data.activities.length;

    // Total tasks
    const totalTasks = this.data.tasks.length;

    // Today's total duration
    const todayActivities = this.data.activities.filter(a => a.timestamp >= startOfDay.getTime());
    const todayDuration = todayActivities.reduce((sum, a) => sum + a.duration, 0);

    // Top apps today
    const appDurations = new Map<string, number>();
    todayActivities.forEach(activity => {
      const current = appDurations.get(activity.appName) || 0;
      appDurations.set(activity.appName, current + activity.duration);
    });

    const topApps = Array.from(appDurations.entries())
      .map(([appName, totalDuration]) => ({ appName, totalDuration }))
      .sort((a, b) => b.totalDuration - a.totalDuration)
      .slice(0, 10);

    const totalDuration = topApps.reduce((sum, app) => sum + app.totalDuration, 0);

    return {
      totalActivities,
      totalTasks,
      todayDuration,
      topApps: topApps.map(app => ({
        appName: app.appName,
        totalDuration: app.totalDuration,
        percentage: totalDuration > 0 ? (app.totalDuration / totalDuration) * 100 : 0,
      })),
    };
  }
}
