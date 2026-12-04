import React, { useEffect, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  CloudUpload,
  Clock,
  ListChecks,
  SlidersHorizontal,
  PieChart,
  LogOut,
  ShieldAlert,
  Palette,
  Plus,
  X,
} from 'lucide-react';
import {
  RadialTimer,
  TaskBoard,
  SoundMixer,
  AnalyticsPanel,
  Toast,
  AuthModal,
  LoginPage,
  FocusFlowLogo,
} from '@/components';
import { useFocusTimer } from '@/hooks/useFocusTimer';
import { useTasks } from '@/hooks/useTasks';
import { useOutboxCount } from '@/hooks/useOutbox';
import { useStudioStore, type StudioTab } from '@/core/store';
import { STUDIO_THEMES } from '@/core/themes';

const NAV_ITEMS: Array<{
  id: StudioTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'timer', label: 'Focus Timer', icon: Clock },
  { id: 'tasks', label: 'Tasks & Flow AI', icon: ListChecks },
  { id: 'sounds', label: 'Soundscapes', icon: SlidersHorizontal },
  { id: 'analytics', label: 'Analytics', icon: PieChart },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'FF';
}

export function App() {
  const activeTab = useStudioStore((s) => s.activeTab);
  const zenMode = useStudioStore((s) => s.zenMode);
  const isOnline = useStudioStore((s) => s.isOnline);
  const activeTaskId = useStudioStore((s) => s.activeTaskId);
  const user = useStudioStore((s) => s.user);
  const blockedApps = useStudioStore((s) => s.blockedApps);
  const zenInterruptions = useStudioStore((s) => s.zenInterruptions);
  const theme = useStudioStore((s) => s.theme);

  const setActiveTab = useStudioStore((s) => s.setActiveTab);
  const toggleZenMode = useStudioStore((s) => s.toggleZenMode);
  const toggleNetworkStatus = useStudioStore((s) => s.toggleNetworkStatus);
  const setActiveTaskId = useStudioStore((s) => s.setActiveTaskId);
  const setAuthModalOpen = useStudioStore((s) => s.setAuthModalOpen);
  const signOut = useStudioStore((s) => s.signOut);
  const addBlockedApp = useStudioStore((s) => s.addBlockedApp);
  const removeBlockedApp = useStudioStore((s) => s.removeBlockedApp);
  const incrementZenInterruption = useStudioStore((s) => s.incrementZenInterruption);
  const setTheme = useStudioStore((s) => s.setTheme);
  const showToast = useStudioStore((s) => s.showToast);

  useEffect(() => {
    if (!zenMode) return;
    const handleVisibilityChange = () => {
      if (document.hidden) {
        incrementZenInterruption();
        const list = blockedApps.length > 0 ? blockedApps.join(', ') : 'distracting apps';
        showToast('Zen Shield Alert', `Stay in focus! Avoid switching to ${list}.`);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [zenMode, blockedApps, incrementZenInterruption, showToast]);

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [newBlockedApp, setNewBlockedApp] = useState('');

  const { tasks } = useTasks();
  const outboxCount = useOutboxCount();

  const selectedTask = tasks.find((task) => task.id === activeTaskId && !task.completed);
  const topIncompleteTask = tasks.find((task) => !task.completed);
  const effectiveTarget = selectedTask ?? topIncompleteTask;

  const {
    mode,
    durations,
    remainingSeconds,
    isRunning,
    hasStarted,
    startTimer,
    pauseTimer,
    resetTimer,
    skipTimer,
    changeMode,
    updateDurations,
    resetDefaultDurations,
    totalDuration,
  } = useFocusTimer(effectiveTarget?.id);

  if (!user && !guestMode) {
    return (
      <>
        <LoginPage onContinueAsGuest={() => setGuestMode(true)} />
        <Toast />
      </>
    );
  }

  return (
    <div id="app" className="flex-1 flex flex-col h-screen overflow-hidden">
      {/* Top Header Navigation */}
      <header className="h-16 border-b border-dark-border glass-card px-4 md:px-6 flex items-center justify-between z-30 shrink-0">
        {/* Left: Logo & Zen Shield Toggle */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <FocusFlowLogo size="md" />
            <div>
              <h1 className="font-bold text-lg leading-none tracking-tight">
                FocusFlow{' '}
                <span className="text-xs text-brand-400 font-mono px-1.5 py-0.5 rounded bg-brand-900/60 border border-brand-500/30">
                  v2.0
                </span>
              </h1>
              <p className="text-[11px] text-slate-400">Offline-First Productivity Studio</p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleZenMode}
            className="hidden md:flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/50 hover:bg-slate-700/60 transition text-slate-300 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Zen Shield</span>
          </button>
        </div>

        {/* Right: Theme Switcher, Outbox Badge, Network Simulator & Google Auth */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setThemeMenuOpen((prev) => !prev)}
              aria-label="Change theme"
              title="Change theme"
              className="p-2 rounded-full bg-slate-800/90 border border-slate-700 hover:border-brand-500/50 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-brand-400" />
            </button>

            {themeMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 glass-card rounded-2xl border border-slate-700/80 p-2 shadow-2xl space-y-1 z-50">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Studio Theme
                </p>
                {STUDIO_THEMES.map((t) => {
                  const active = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTheme(t.id);
                        setThemeMenuOpen(false);
                        showToast('Theme Updated', `Switched to ${t.label}.`);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs transition cursor-pointer ${
                        active
                          ? 'bg-brand-500/15 text-brand-400 font-semibold'
                          : 'text-slate-300 hover:bg-slate-800/70'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {outboxCount > 0 && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono">
              <CloudUpload className="w-3.5 h-3.5 animate-bounce" />
              <span>{outboxCount}</span> Outbox
            </div>
          )}

          <button
            type="button"
            onClick={() => void toggleNetworkStatus()}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-300 cursor-pointer ${
              isOnline
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="font-mono">{isOnline ? 'ONLINE' : 'OFFLINE MODE'}</span>
          </button>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-label="Account menu"
                className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-slate-800/90 border border-slate-700 hover:border-brand-500/50 transition cursor-pointer"
              >
                {user.picture ? (
                  <img
                    src={user.picture}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-brand-600/30 text-brand-400 flex items-center justify-center text-[10px] font-bold">
                    {getInitials(user.name)}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-medium text-slate-200 max-w-[100px] truncate">
                  {user.name}
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 glass-card rounded-2xl border border-slate-700/80 p-3 shadow-2xl space-y-2 z-50">
                  <div className="pb-2 border-b border-slate-800">
                    <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      signOut();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/90 border border-slate-700 hover:border-brand-500/50 text-xs font-medium text-slate-200 transition cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span className="hidden sm:inline">Sign in</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace Split Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar Navigation */}
        {!zenMode && (
          <aside className="w-16 md:w-64 border-r border-dark-border glass-card flex flex-col justify-between shrink-0 transition-all duration-300 z-20">
            <nav aria-label="Studio sections" className="p-2 md:p-4 space-y-1.5">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`w-full flex items-center justify-center md:justify-start gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                      active
                        ? 'text-brand-400 bg-brand-500/10 border border-brand-500/20'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="hidden md:inline">{label}</span>
                  </button>
                );
              })}
            </nav>

            {/* System Architecture Status Pill */}
            <div className="p-3 m-2 md:m-4 rounded-xl bg-slate-900/90 border border-slate-800 hidden md:block">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-400">Local Engine</span>
                <span className="text-emerald-400 font-mono text-[10px]">IndexedDB</span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full w-full" />
              </div>
              <p className="text-[10px] text-slate-500 mt-2">Web Worker Thread Active</p>
            </div>
          </aside>
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-dark-bg p-4 md:p-8 relative">
          {zenMode && (
            <button
              type="button"
              onClick={toggleZenMode}
              className="fixed top-20 right-6 z-50 px-4 py-2 bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-full text-xs font-semibold backdrop-blur shadow-2xl transition flex items-center gap-2 cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Exit Zen Shield</span>
            </button>
          )}

          {activeTab === 'timer' && (
            <>
              <RadialTimer
                remainingSeconds={remainingSeconds}
                totalDuration={totalDuration}
                durations={durations}
                isRunning={isRunning}
                hasStarted={hasStarted}
                mode={mode}
                onStart={startTimer}
                onPause={pauseTimer}
                onReset={resetTimer}
                onSkip={skipTimer}
                onChangeMode={changeMode}
                onUpdateDurations={updateDurations}
                onResetDefaultDurations={resetDefaultDurations}
                activeTaskTitle={effectiveTarget?.title}
              />

              <div className="max-w-md mx-auto mt-4 glass-card p-4 rounded-2xl border border-slate-800/80 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-2">
                    <ShieldAlert className={`w-4 h-4 ${zenMode ? 'text-emerald-400' : 'text-brand-400'}`} />
                    Zen Distraction Shield
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {zenMode ? `Active (${zenInterruptions} alerts)` : `${blockedApps.length} added`}
                  </span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newBlockedApp.trim()) return;
                    addBlockedApp(newBlockedApp);
                    setNewBlockedApp('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    placeholder="Add app or site you use (e.g. YouTube, Slack)..."
                    aria-label="Add app to Zen Distraction Shield"
                    value={newBlockedApp}
                    onChange={(e) => setNewBlockedApp(e.target.value)}
                    className="flex-1 bg-slate-900/90 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center gap-1 transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </form>

                {blockedApps.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    No apps added yet. Add the apps you want to avoid during Zen Mode.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {blockedApps.map((appName) => (
                      <span
                        key={appName}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border bg-brand-600/20 border-brand-500/40 text-brand-300"
                      >
                        <span>{appName}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${appName}`}
                          onClick={() => removeBlockedApp(appName)}
                          className="text-brand-300/70 hover:text-white transition cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'tasks' && (
            <TaskBoard activeTaskId={activeTaskId} onSelectTask={setActiveTaskId} />
          )}

          {activeTab === 'sounds' && <SoundMixer />}

          {activeTab === 'analytics' && <AnalyticsPanel />}
        </main>
      </div>

      <AuthModal />
      <Toast />
    </div>
  );
}

export default App;
