import { BrowserWindow, Notification } from 'electron';
import { DatabaseService, Task } from './database';
import * as path from 'path';
import * as fs from 'fs';

export interface TimerStatus {
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  remaining: number;
  total: number;
  taskName: string;
  taskId: number | null;
  category?: string;
}

export class TimerService {
  private db: DatabaseService;
  private mainWindow: BrowserWindow | null;
  private intervalId: NodeJS.Timeout | null = null;
  private currentTask: Task | null = null;
  private pausedRemaining: number = 0;
  private accumulatedDuration: number = 0;
  private lastTickTime: number = 0;
  private lastCompletedTask: { name: string; duration: number; category?: string } | null = null;
  private soundIntervalId: NodeJS.Timeout | null = null;

  constructor(db: DatabaseService, mainWindow: BrowserWindow | null) {
    this.db = db;
    this.mainWindow = mainWindow;
  }

  setMainWindow(window: BrowserWindow | null) {
    this.mainWindow = window;
    console.log('[TimerService] Main window updated:', !!window);
  }

  async start(taskName: string, durationMinutes: number, category?: string): Promise<TimerStatus> {
    console.log('[TimerService] Starting timer:', { taskName, durationMinutes, category });

    // Stop any existing timer and sound
    this.stopSound();
    this.stop();

    const durationMs = durationMinutes * 60 * 1000;
    const now = Date.now();

    // Create task in database
    const taskId = this.db.createTask({
      name: taskName,
      plannedDuration: durationMs,
      actualDuration: 0,
      status: 'running',
      category,
      startTime: now,
    });

    console.log('[TimerService] Task created with ID:', taskId);

    // Get the created task
    const tasks = this.db.getAllTasks();
    this.currentTask = tasks.find(t => t.id === taskId) || null;

    this.pausedRemaining = 0;
    this.accumulatedDuration = 0;
    this.lastTickTime = now;

    // Start the timer
    this.startInterval(durationMs);

    // Send immediate update
    this.sendUpdate();

    const status = this.getStatus();
    console.log('[TimerService] Timer started, status:', status);
    return status;
  }

  async restart(): Promise<TimerStatus> {
    if (!this.lastCompletedTask) {
      console.log('[TimerService] No task to restart');
      return this.getStatus();
    }

    console.log('[TimerService] Restarting timer:', this.lastCompletedTask);
    this.stopSound();

    return await this.start(
      this.lastCompletedTask.name,
      this.lastCompletedTask.duration,
      this.lastCompletedTask.category
    );
  }

  pause(): TimerStatus {
    if (!this.currentTask || this.currentTask.status !== 'running') {
      return this.getStatus();
    }

    // Update accumulated duration
    this.accumulatedDuration += Date.now() - this.lastTickTime;

    // Clear interval
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Update task status
    if (this.currentTask) {
      this.db.updateTask(this.currentTask.id, {
        status: 'paused',
        actualDuration: this.accumulatedDuration,
      });
      if (this.currentTask) {
        this.currentTask.status = 'paused';
      }
    }

    return this.getStatus();
  }

  resume(): TimerStatus {
    if (!this.currentTask || this.currentTask.status !== 'paused') {
      return this.getStatus();
    }

    this.lastTickTime = Date.now();

    // Update task status
    this.db.updateTask(this.currentTask.id, { status: 'running' });
    if (this.currentTask) {
      this.currentTask.status = 'running';
    }

    // Calculate remaining time
    const remaining = (this.currentTask.plannedDuration - this.accumulatedDuration);

    // Start interval again
    this.startInterval(remaining);

    return this.getStatus();
  }

  stop(): TimerStatus {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Stop notification sound when stopping manually
    this.stopSound();

    if (this.currentTask) {
      // Calculate final duration
      if (this.currentTask.status === 'running') {
        this.accumulatedDuration += Date.now() - this.lastTickTime;
      }

      this.db.updateTask(this.currentTask.id, {
        status: this.accumulatedDuration >= this.currentTask.plannedDuration ? 'completed' : 'stopped',
        actualDuration: this.accumulatedDuration,
        endTime: Date.now(),
      });

      this.currentTask = null;
      this.pausedRemaining = 0;
      this.accumulatedDuration = 0;
    }

    // Clear completed task when stopping manually
    this.lastCompletedTask = null;

    return this.getStatus();
  }

  // Method to be called when user interacts with the app
  onUserInteraction() {
    console.log('[TimerService] User interaction detected, stopping notification sound');
    this.stopSound();
  }

  private startInterval(remainingMs: number) {
    this.intervalId = setInterval(() => {
      const now = Date.now();
      this.accumulatedDuration += now - this.lastTickTime;
      this.lastTickTime = now;

      const remaining = this.currentTask!.plannedDuration - this.accumulatedDuration;

      // Send update to renderer
      this.sendUpdate();

      if (remaining <= 0) {
        this.complete();
      }
    }, 1000);
  }

  private playNotificationSound() {
    try {
      // Play a system beep sound
      console.log('[TimerService] Playing notification sound');

      // Use system beep
      if (process.platform === 'darwin') {
        // macOS
        require('child_process').execSync('afplay /System/Library/Sounds/Glass.aiff');
      } else if (process.platform === 'win32') {
        // Windows
        require('child_process').execSync('powershell -c (New-Object Media.SoundPlayer).PlaySync()');
      } else {
        // Linux - use paplay or aplay
        try {
          require('child_process').execSync('paplay /usr/share/sounds/freedesktop/stereo/complete.oga 2>/dev/null || echo -e "\a"');
        } catch {
          // Fallback to system beep
          process.stdout.write('\x07');
        }
      }
    } catch (error) {
      console.error('[TimerService] Error playing sound:', error);
    }
  }

  private startNotificationSound() {
    // Play sound immediately
    this.playNotificationSound();

    // Continue playing sound every 2 seconds for 30 seconds
    let count = 0;
    const maxCount = 15; // 30 seconds / 2 seconds = 15 times

    this.soundIntervalId = setInterval(() => {
      count++;
      if (count >= maxCount) {
        this.stopSound();
        return;
      }
      this.playNotificationSound();
    }, 2000);

    console.log('[TimerService] Notification sound started (will play for 30 seconds)');
  }

  stopSound() {
    if (this.soundIntervalId) {
      clearInterval(this.soundIntervalId);
      this.soundIntervalId = null;
      console.log('[TimerService] Notification sound stopped');
    }
  }

  private complete() {
    // Store values before stopping
    const taskName = this.currentTask?.name || 'Task';
    const durationMinutes = this.currentTask ? (this.currentTask.plannedDuration / (60 * 1000)) : 25;
    const category = this.currentTask?.category;

    console.log('[TimerService] Timer completed:', taskName);

    // Store last completed task for restart functionality
    this.lastCompletedTask = {
      name: taskName,
      duration: durationMinutes,
      category,
    };

    // Clear interval but don't clear currentTask yet
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Update task in database
    if (this.currentTask) {
      this.db.updateTask(this.currentTask.id, {
        status: 'completed',
        actualDuration: this.currentTask.plannedDuration,
        endTime: Date.now(),
      });
    }

    // Start notification sound
    this.startNotificationSound();

    // Show notification with click handler
    if (this.mainWindow) {
      this.mainWindow.webContents.send('timer:completed', taskName);

      try {
        const notification = new Notification({
          title: 'Timer Complete!',
          body: `"${taskName}" has finished! Click to open.`,
          icon: undefined,
          urgency: 'critical',
        });

        // Handle notification click
        notification.on('click', () => {
          console.log('[TimerService] Notification clicked, focusing window');
          if (this.mainWindow) {
            // Restore window if minimized
            if (this.mainWindow.isMinimized()) {
              this.mainWindow.restore();
            }
            // Focus the window
            this.mainWindow.focus();
            // Bring to front
            this.mainWindow.setAlwaysOnTop(true);
            this.mainWindow.setAlwaysOnTop(false);
            // Stop the sound
            this.stopSound();
          }
        });

        notification.on('close', () => {
          console.log('[TimerService] Notification closed');
        });

        notification.show();
        console.log('[TimerService] Notification shown');
      } catch (error) {
        console.error('[TimerService] Error showing notification:', error);
      }
    }

    // Send completed status to renderer
    this.sendCompletedUpdate(taskName, durationMinutes, category);

    console.log('[TimerService] Notification sent with sound');
  }

  private sendCompletedUpdate(taskName: string, duration: number, category?: string) {
    if (!this.mainWindow) return;

    this.mainWindow.webContents.send('timer:update', {
      isRunning: false,
      isPaused: false,
      isCompleted: true,
      remaining: 0,
      total: duration * 60 * 1000,
      taskName,
      taskId: null,
      category,
    });
  }

  private sendUpdate() {
    if (!this.currentTask || !this.mainWindow) {
      console.log('[TimerService] Cannot send update - no current task or main window');
      return;
    }

    const remaining = Math.max(0, this.currentTask.plannedDuration - this.accumulatedDuration);

    const status = {
      isRunning: true,
      isPaused: false,
      isCompleted: false,
      remaining,
      total: this.currentTask.plannedDuration,
      taskName: this.currentTask.name,
      taskId: this.currentTask.id,
      category: this.currentTask.category,
    };

    console.log('[TimerService] Sending timer update:', status);
    this.mainWindow.webContents.send('timer:update', status);
  }

  getStatus(): TimerStatus {
    if (!this.currentTask) {
      return {
        isRunning: false,
        isPaused: false,
        isCompleted: false,
        remaining: 0,
        total: 0,
        taskName: '',
        taskId: null,
      };
    }

    const remaining = Math.max(0, this.currentTask.plannedDuration - this.accumulatedDuration);

    return {
      isRunning: true,
      isPaused: this.currentTask.status === 'paused',
      isCompleted: false,
      remaining,
      total: this.currentTask.plannedDuration,
      taskName: this.currentTask.name,
      taskId: this.currentTask.id,
      category: this.currentTask.category,
    };
  }
}
