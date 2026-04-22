import { useState, useEffect } from 'react';
import { Play, Pause, Square, RotateCcw, BookmarkPlus, Trash2, Clock, RefreshCw } from 'lucide-react';

interface TimerProps {
  timerStatus: {
    isRunning: boolean;
    isPaused: boolean;
    isCompleted: boolean;
    remaining: number;
    total: number;
    taskName: string;
    taskId: number | null;
    category?: string;
  };
  onReset?: () => void;
}

interface Preset {
  id: string;
  name: string;
  duration: number;
  category?: string;
}

export default function Timer({ timerStatus, onReset }: TimerProps) {
  const [taskName, setTaskName] = useState('');
  const [duration, setDuration] = useState(25);
  const [category, setCategory] = useState('');
  const [presets, setPresets] = useState<Preset[]>([]);
  const [showPresets, setShowPresets] = useState(false);
  const [localTimerStatus, setLocalTimerStatus] = useState(timerStatus);

  // Sync local state with props
  useEffect(() => {
    setLocalTimerStatus(timerStatus);
  }, [timerStatus]);

  useEffect(() => {
    loadPresets();
  }, []);

  const loadPresets = async () => {
    try {
      const savedPresets = await window.electron.presets.getAll();
      setPresets(savedPresets);
    } catch (error) {
      console.error('Failed to load presets:', error);
    }
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const progress = localTimerStatus.isRunning
    ? ((localTimerStatus.total - localTimerStatus.remaining) / localTimerStatus.total) * 100
    : 0;

  const handleStart = async () => {
    if (!taskName.trim()) {
      alert('Please enter a task name');
      return;
    }

    if (!window.electron || !window.electron.timer) {
      alert('Electron API not available. Please restart the app.');
      console.error('Electron API not found:', window.electron);
      return;
    }

    try {
      console.log('Starting timer:', { name: taskName, duration, category });
      const result = await window.electron.timer.start({
        name: taskName,
        duration,
        category: category || undefined,
      });
      console.log('Timer started:', result);
      setLocalTimerStatus(result);
      setTaskName('');
      setDuration(25);
      setCategory('');
    } catch (error) {
      console.error('Failed to start timer:', error);
      alert('Failed to start timer: ' + (error as Error).message);
    }
  };

  const handlePause = async () => {
    try {
      if (localTimerStatus.isPaused) {
        const status = await window.electron.timer.resume();
        setLocalTimerStatus(status);
      } else {
        const status = await window.electron.timer.pause();
        setLocalTimerStatus(status);
      }
    } catch (error) {
      console.error('Failed to pause/resume timer:', error);
    }
  };

  const handleStop = async () => {
    try {
      const status = await window.electron.timer.stop();
      setLocalTimerStatus(status);
    } catch (error) {
      console.error('Failed to stop timer:', error);
    }
  };

  const handleForceReset = () => {
    // Force reset the local state
    setLocalTimerStatus({
      isRunning: false,
      isPaused: false,
      isCompleted: false,
      remaining: 0,
      total: 0,
      taskName: '',
      taskId: null,
    });
    if (onReset) onReset();
  };

  const handleRestart = async () => {
    try {
      const status = await window.electron.timer.restart();
      setLocalTimerStatus(status);
    } catch (error) {
      console.error('Failed to restart timer:', error);
      alert('Failed to restart timer: ' + (error as Error).message);
    }
  };

  const handleSavePreset = async () => {
    if (!taskName.trim()) {
      alert('Please enter a task name first');
      return;
    }

    try {
      const newPreset = await window.electron.presets.save({
        name: taskName,
        duration,
        category: category || undefined,
      });
      setPresets([...presets, newPreset]);
      alert('Preset saved!');
    } catch (error) {
      console.error('Failed to save preset:', error);
      alert('Failed to save preset');
    }
  };

  const handleLoadPreset = (preset: Preset) => {
    setTaskName(preset.name);
    setDuration(preset.duration);
    setCategory(preset.category || '');
    setShowPresets(false);
  };

  const handleDeletePreset = async (presetId: string) => {
    try {
      await window.electron.presets.delete(presetId);
      setPresets(presets.filter(p => p.id !== presetId));
    } catch (error) {
      console.error('Failed to delete preset:', error);
      alert('Failed to delete preset');
    }
  };

  const isRunning = localTimerStatus.isRunning || localTimerStatus.isCompleted;
  const isCompleted = localTimerStatus.isCompleted;

  // Check if timer seems stuck (running but not actually active)
  const isStuck = localTimerStatus.isRunning && !localTimerStatus.isPaused && !isCompleted && localTimerStatus.taskId === null;

  // Handle user interaction with the timer (stops notification sound)
  const handleTimerInteraction = async () => {
    try {
      await window.electron.timer.userInteraction();
    } catch (error) {
      console.error('Failed to handle user interaction:', error);
    }
  };

  return (
    <div className="timer-page">
      <div className="timer-card" onClick={handleTimerInteraction}>
        {!isRunning ? (
          <>
            <h2>Start a New Task</h2>

            {/* Timer Presets Section */}
            {presets.length > 0 && (
              <div className="presets-section">
                <button
                  className="btn-presets-toggle"
                  onClick={() => setShowPresets(!showPresets)}
                >
                  <Clock size={16} />
                  {showPresets ? 'Hide' : 'Show'} Saved Presets ({presets.length})
                </button>

                {showPresets && (
                  <div className="presets-list">
                    {presets.map((preset) => (
                      <div key={preset.id} className="preset-item">
                        <div className="preset-info" onClick={() => handleLoadPreset(preset)}>
                          <p className="preset-name">{preset.name}</p>
                          <p className="preset-details">{preset.duration} min</p>
                        </div>
                        <button
                          className="btn-delete-preset"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeletePreset(preset.id);
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="timer-form">
              <div className="form-group">
                <label>Task Name</label>
                <input
                  type="text"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  placeholder="What are you working on?"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Duration (minutes)</label>
                  <input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    min={1}
                    max={180}
                  />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="">None</option>
                    <option value="work">Work</option>
                    <option value="study">Study</option>
                    <option value="personal">Personal</option>
                    <option value="health">Health</option>
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button className="btn-primary" onClick={(e) => { e.stopPropagation(); handleStart(); }}>
                  <Play size={20} />
                  Start Timer
                </button>
                {taskName && duration && (
                  <button className="btn-secondary" onClick={(e) => { e.stopPropagation(); handleSavePreset(); }}>
                    <BookmarkPlus size={20} />
                    Save as Preset
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            <h2 className={isCompleted ? 'completed-heading' : ''}>
              {isCompleted ? '🎉 Timer Complete!' : localTimerStatus.taskName}
            </h2>
            {isStuck && (
              <p className="stuck-warning">Timer appears to be stuck. Use Reset to start a new timer.</p>
            )}
            <div className="timer-display">
              <div className={`timer-circle ${isCompleted ? 'completed' : ''}`}>
                <svg viewBox="0 0 200 200">
                  <circle
                    cx="100"
                    cy="100"
                    r="90"
                    fill="none"
                    stroke="var(--bg-tertiary)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="90"
                    fill="none"
                    stroke={isCompleted ? 'var(--success)' : 'var(--accent)'}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 90}
                    strokeDashoffset={2 * Math.PI * 90 * (1 - progress / 100)}
                    transform="rotate(-90 100 100)"
                    style={{ transition: 'stroke-dashoffset 0.3s' }}
                  />
                </svg>
                <div className="timer-text">
                  {isCompleted ? (
                    <div className="completed-icon">
                      <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    </div>
                  ) : (
                    formatTime(localTimerStatus.remaining)
                  )}
                </div>
              </div>
              <p className="timer-total">
                {localTimerStatus.taskName} - {formatTime(localTimerStatus.total)}
              </p>
            </div>
            <div className="timer-controls">
              {isCompleted ? (
                <>
                  <div className="completed-message">
                    <p>Great job! Your task is complete.</p>
                    <p className="completed-subtext">Ready to start another session?</p>
                  </div>
                  <button className="btn-success btn-restart" onClick={(e) => { e.stopPropagation(); handleRestart(); }}>
                    <RotateCcw size={24} />
                    <span>Restart Timer</span>
                  </button>
                </>
              ) : (
                <>
                  <button className="btn-secondary" onClick={(e) => { e.stopPropagation(); handlePause(); }}>
                    <Pause size={20} />
                    {localTimerStatus.isPaused ? 'Resume' : 'Pause'}
                  </button>
                  <button className="btn-danger" onClick={(e) => { e.stopPropagation(); handleStop(); }}>
                    <Square size={20} />
                    Stop
                  </button>
                  {isStuck && (
                    <button className="btn-warning" onClick={(e) => { e.stopPropagation(); handleForceReset(); }}>
                      <RefreshCw size={20} />
                      Reset
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
