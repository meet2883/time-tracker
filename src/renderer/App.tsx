import { useState, useEffect } from 'react';
import Timer from './components/Timer';
import Dashboard from './components/Dashboard';
import Sidebar from './components/Sidebar';
import { Timer as TimerIcon, LayoutDashboard, History } from 'lucide-react';
import './App.css';

type Tab = 'timer' | 'dashboard' | 'history';

interface TimerStatus {
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  remaining: number;
  total: number;
  taskName: string;
  taskId: number | null;
  category?: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('timer');
  const [timerStatus, setTimerStatus] = useState<TimerStatus>({
    isRunning: false,
    isPaused: false,
    isCompleted: false,
    remaining: 0,
    total: 0,
    taskName: '',
    taskId: null,
  });

  useEffect(() => {
    // Check if electron API is available
    if (!window.electron) {
      console.error('Electron API not available!');
      return;
    }

    console.log('Electron API available:', window.electron);

    // Listen for timer updates
    window.electron.timer.onUpdate((status) => {
      console.log('Timer update:', status);
      setTimerStatus(status);
    });

    // Listen for timer completion
    window.electron.timer.onCompleted((taskName) => {
      console.log('Timer completed:', taskName);
      window.electron.notifications.show('Timer Complete!', `"${taskName}" has finished!`);

      // Auto-reset after 30 seconds to allow restart button to show
      setTimeout(() => {
        setTimerStatus(prev => ({
          ...prev,
          isCompleted: false,
          isRunning: false,
        }));
      }, 30000);
    });

    // Get initial timer status
    window.electron.timer.getStatus()
      .then(status => {
        console.log('Initial timer status:', status);
        setTimerStatus(status);
      })
      .catch(err => console.error('Failed to get timer status:', err));
  }, []);

  // Refresh timer status when switching to timer tab
  useEffect(() => {
    if (activeTab === 'timer' && window.electron) {
      window.electron.timer.getStatus()
        .then(status => {
          console.log('Refreshed timer status:', status);
          setTimerStatus(status);
        })
        .catch(err => console.error('Failed to refresh timer status:', err));
    }
  }, [activeTab]);

  return (
    <div className="app">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="main-content">
        {activeTab === 'timer' && (
          <Timer
            timerStatus={timerStatus}
            onReset={() => setTimerStatus({
              isRunning: false,
              isPaused: false,
              isCompleted: false,
              remaining: 0,
              total: 0,
              taskName: '',
              taskId: null,
            })}
          />
        )}
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'history' && <Dashboard />}
      </main>
    </div>
  );
}
