# Time Tracker

A powerful cross-platform desktop application for tracking time and monitoring productivity. Built with Electron, React, and TypeScript.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey)

## Features

### 🕐 Task Timer
- **Customizable Timers** - Set any duration from 1 minute to 3 hours
- **Pause/Resume** - Temporarily pause your timer
- **Categories** - Organize tasks by Work, Study, Personal, Health
- **Visual Countdown** - Beautiful circular progress indicator
- **Timer Presets** - Save frequently used timer configurations for quick access

### 🔔 Smart Notifications
- **Desktop Notifications** - Get notified when timer completes
- **Notification Sound** - 30-second audio alert (platform-specific sounds)
- **Click to Focus** - Click notification to bring app to focus and stop sound
- **Auto-dismiss** - Sound stops automatically when you interact with the app

### 🔄 Restart Functionality
- **Quick Restart** - After timer completes, restart with the same configuration
- **One-Click Access** - No need to re-enter task details

### 📊 Activity Tracking
- **Automatic Window Detection** - Tracks which applications you're using
- **Time Distribution** - See how much time spent on each app
- **Categorized Activities** - Automatically categorizes apps (Productive, Browsing, Entertainment, etc.)
- **Daily Statistics** - View your daily productivity metrics

### 📈 Dashboard Analytics
- **Visual Charts** - Beautiful bar charts showing time distribution
- **Top Applications** - See which apps consume most of your time
- **Activity History** - Detailed log of all tracked activities
- **Category Breakdown** - Understand how you spend your time

## Tech Stack

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Recharts** - Data visualization
- **Lucide React** - Beautiful icons

### Backend (Electron Main)
- **Electron 28** - Cross-platform desktop framework
- **Node.js** - JavaScript runtime
- **active-win** - Active window detection
- **JSON File Storage** - Simple, reliable data persistence

## Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Clone and Install

```bash
git clone <repository-url>
cd time-tracker
npm install
```

## Usage

### Development Mode

```bash
npm run dev
```

This will start:
- Vite dev server (http://localhost:5173)
- Electron window with hot reload

### Production Build

```bash
npm run build
npm run package
```

This creates:
- Built application in `dist/` directory
- Platform-specific installer in `release/` directory

## How to Use

### Starting a Timer

1. Click on the **Timer** tab
2. Enter your task name
3. Set duration (in minutes)
4. Optionally select a category
5. Click **Start Timer**

### Using Timer Presets

1. Configure your timer (name + duration + category)
2. Click **Save as Preset**
3. Next time: Click **Show Saved Presets** and select one

### During Timer

- **Pause** - Temporarily pause the countdown
- **Resume** - Continue from where you paused
- **Stop** - Cancel the timer

### After Timer Completes

1. See **"🎉 Timer Complete!"** message
2. Hear notification sound for 30 seconds
3. Click notification to focus app
4. Click anywhere in timer section to stop sound
5. Click **Restart Timer** to start the same task again

### Viewing Activity Data

1. Click on the **Dashboard** tab
2. See today's statistics
3. View top applications by time spent
4. Browse recent activity log

## Project Structure

```
time-tracker/
├── src/
│   ├── main/               # Electron main process
│   │   ├── index.ts        # Main entry point
│   │   └── services/       # Backend services
│   │       ├── database.ts       # Data persistence
│   │       ├── timerService.ts   # Timer logic
│   │       └── activityTracker.ts # Window tracking
│   ├── preload/           # Preload script (IPC bridge)
│   │   └── index.ts
│   └── renderer/          # React frontend
│       ├── main.tsx       # React entry
│       ├── App.tsx        # Root component
│       ├── App.css        # Global styles
│       └── components/    # React components
│           ├── Timer.tsx
│           ├── Dashboard.tsx
│           └── Sidebar.tsx
├── dist/                  # Build output
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Data Storage

All data is stored locally in:
- **Linux/macOS**: `~/.config/time-tracker/time-tracker-data.json`
- **Windows**: `%APPDATA%/time-tracker/time-tracker-data.json`

### Data Structure

```json
{
  "activities": [
    {
      "id": 1,
      "appName": "VS Code",
      "windowTitle": "time-tracker - Visual Studio Code",
      "duration": 3600000,
      "timestamp": 1713801600000,
      "category": "Productive"
    }
  ],
  "tasks": [
    {
      "id": 1,
      "name": "Coding Session",
      "plannedDuration": 1500000,
      "actualDuration": 1500000,
      "status": "completed",
      "category": "work",
      "startTime": 1713801600000,
      "endTime": 1713803100000
    }
  ],
  "presets": [
    {
      "id": "1713801600000",
      "name": "Pomodoro",
      "duration": 25,
      "category": "work"
    }
  ]
}
```

## Keyboard Shortcuts

Coming soon! Currently, all interactions are mouse-based.

## Troubleshooting

### Timer appears stuck
- Click the yellow **Reset** button to clear stuck state
- Or restart the application

### Notifications not showing
- Check system notification permissions
- On Linux: Ensure notification daemon is running

### Sound not playing
- Check system audio settings
- On Linux: Ensure paplay or aplay is installed
- On macOS: Ensure system sounds are enabled

## Roadmap

- [ ] Keyboard shortcuts
- [ ] Custom notification sounds
- [ ] Export data to CSV/JSON
- [ ] Weekly/monthly reports
- [ ] Dark/light theme toggle
- [ ] Pomodoro technique presets
- [ ] Task completion streaks
- [ ] Cloud sync (optional)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- [Electron](https://www.electronjs.org/) - Cross-platform desktop framework
- [React](https://reactjs.org/) - UI library
- [Vite](https://vitejs.dev/) - Build tool
- [Lucide](https://lucide.dev/) - Beautiful icons
- [Recharts](https://recharts.org/) - Charts library

---

Made with ❤️ for productivity enthusiasts
