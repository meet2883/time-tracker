import activeWin from 'active-win';
import { DatabaseService } from './database';

interface TrackedActivity {
  appName: string;
  windowTitle: string;
  startTime: number;
}

export class ActivityTracker {
  private db: DatabaseService;
  private intervalId: NodeJS.Timeout | null = null;
  private currentActivity: TrackedActivity | null = null;
  private readonly TRACKING_INTERVAL = 5000; // Track every 5 seconds

  // App categories for classification
  private categories: Record<string, string> = {
    'code': 'Productive',
    'chrome': 'Browsing',
    'firefox': 'Browsing',
    'edge': 'Browsing',
    'safari': 'Browsing',
    'slack': 'Communication',
    'discord': 'Communication',
    'teams': 'Communication',
    'zoom': 'Meeting',
    'spotify': 'Entertainment',
    'youtube': 'Entertainment',
    'netflix': 'Entertainment',
    'visual studio': 'Productive',
    'intellij': 'Productive',
    'terminal': 'Productive',
    'docker': 'Productive',
  };

  constructor(db: DatabaseService) {
    this.db = db;
  }

  start() {
    if (this.intervalId) return;

    this.intervalId = setInterval(() => {
      this.trackActivity();
    }, this.TRACKING_INTERVAL);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Save final activity
    if (this.currentActivity) {
      this.saveActivity(this.currentActivity);
      this.currentActivity = null;
    }
  }

  private async trackActivity() {
    try {
      const activeWindow = await activeWin();

      if (!activeWindow) {
        // No active window, save current activity if exists
        if (this.currentActivity) {
          this.saveActivity(this.currentActivity);
          this.currentActivity = null;
        }
        return;
      }

      const appName = activeWindow.owner.name;
      const windowTitle = activeWindow.title;

      // Check if activity changed
      if (!this.currentActivity ||
          this.currentActivity.appName !== appName ||
          this.currentActivity.windowTitle !== windowTitle) {

        // Save previous activity
        if (this.currentActivity) {
          this.saveActivity(this.currentActivity);
        }

        // Start new activity tracking
        this.currentActivity = {
          appName,
          windowTitle,
          startTime: Date.now(),
        };
      }
    } catch (error: any) {
      // Silently handle window detection errors (common on Linux when windows close)
      // Only log if it's not a window-related error
      if (!error.message?.includes('Bad Drawable') &&
          !error.message?.includes('No such window') &&
          !error.code?.includes('X Error')) {
        console.error('Error tracking activity:', error.message);
      }

      // Save current activity if there's an error
      if (this.currentActivity) {
        this.saveActivity(this.currentActivity);
        this.currentActivity = null;
      }
    }
  }

  private saveActivity(activity: TrackedActivity) {
    const now = Date.now();
    const duration = now - activity.startTime;

    // Only save if duration is significant (more than 1 second)
    if (duration > 1000) {
      const category = this.categorizeApp(activity.appName);

      this.db.saveActivity({
        appName: activity.appName,
        windowTitle: activity.windowTitle,
        duration,
        timestamp: activity.startTime,
        category,
      });
    }
  }

  private categorizeApp(appName: string): string {
    const lowerAppName = appName.toLowerCase();

    for (const [key, category] of Object.entries(this.categories)) {
      if (lowerAppName.includes(key)) {
        return category;
      }
    }

    return 'Other';
  }
}
