import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Clock, TrendingUp, AlertCircle } from 'lucide-react';

const COLORS = ['#8b5cf6', '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4'];

interface StatCard {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}

interface AppUsage {
  appName: string;
  totalDuration: number;
  percentage: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [statsData, activitiesData] = await Promise.all([
      window.electron.activities.getStats(),
      window.electron.activities.getToday(),
    ]);
    setStats(statsData);
    setActivities(activitiesData);
  };

  const formatDuration = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const chartData = stats?.topApps?.slice(0, 7).map((app: AppUsage) => ({
    name: app.appName.length > 15 ? app.appName.slice(0, 15) + '...' : app.appName,
    duration: Math.round(app.totalDuration / 60000),
    full: app.appName,
  })) || [];

  const cards: StatCard[] = [
    {
      label: 'Total Activities',
      value: stats?.totalActivities || 0,
      icon: <Clock size={24} />,
      color: 'var(--accent)',
    },
    {
      label: 'Total Tasks',
      value: stats?.totalTasks || 0,
      icon: <TrendingUp size={24} />,
      color: 'var(--success)',
    },
    {
      label: 'Today\'s Active Time',
      value: formatDuration(stats?.todayDuration || 0),
      icon: <Clock size={24} />,
      color: 'var(--warning)',
    },
  ];

  return (
    <div className="dashboard-page">
      <h2>Dashboard</h2>

      <div className="stats-grid">
        {cards.map((card, index) => (
          <div key={index} className="stat-card">
            <div className="stat-icon" style={{ color: card.color }}>
              {card.icon}
            </div>
            <div className="stat-content">
              <p className="stat-label">{card.label}</p>
              <p className="stat-value">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="chart-card">
          <h3>Time by Application</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="name"
                  stroke="var(--text-secondary)"
                  tick={{ fill: 'var(--text-secondary)' }}
                />
                <YAxis
                  stroke="var(--text-secondary)"
                  tick={{ fill: 'var(--text-secondary)' }}
                  label={{ value: 'Minutes', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: 'var(--text-primary)' }}
                  formatter={(value: any, name: string, props: any) => [
                    `${value} min`,
                    props.payload.full,
                  ]}
                />
                <Bar dataKey="duration" radius={[8, 8, 0, 0]}>
                  {chartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">
              <AlertCircle size={48} />
              <p>No activity data for today</p>
            </div>
          )}
        </div>

        <div className="activity-list-card">
          <h3>Recent Activity</h3>
          <div className="activity-list">
            {activities.slice(0, 10).map((activity, index) => (
              <div key={index} className="activity-item">
                <div className="activity-info">
                  <p className="activity-app">{activity.app_name}</p>
                  <p className="activity-window">{activity.window_title}</p>
                </div>
                <div className="activity-duration">
                  <p>{formatDuration(activity.duration)}</p>
                  {activity.category && (
                    <span className="activity-category">{activity.category}</span>
                  )}
                </div>
              </div>
            ))}
            {activities.length === 0 && (
              <div className="empty-state">
                <AlertCircle size={48} />
                <p>No activity recorded today</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
