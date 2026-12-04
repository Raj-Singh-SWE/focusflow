import React, { useEffect, useState } from 'react';
import { ArrowUp, Database } from 'lucide-react';
import { liveQuery } from 'dexie';
import { db } from '@/core/db';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useOutboxCount } from '@/hooks/useOutbox';

const DAILY_TARGET_MINS = 180;

export const AnalyticsPanel: React.FC = () => {
    const { totalFocusHours, completedSessions, avgSessionMins, activeStreak, weeklyBars } = useAnalytics();
    const outboxCount = useOutboxCount();
    const [dbCounts, setDbCounts] = useState({ tasks: 0, sessions: 0 });

    useEffect(() => {
        const sub = liveQuery(async () => {
            const [tasks, sessions] = await Promise.all([db.tasks.count(), db.focusSessions.count()]);
            return { tasks, sessions };
        }).subscribe({
            next: (counts) => setDbCounts(counts),
            error: (err) => console.error('DB inspector error:', err),
        });
        return () => sub.unsubscribe();
    }, []);

    const maxMinutes = Math.max(DAILY_TARGET_MINS, ...weeklyBars.map((b) => b.minutes));

    return (
        <section className="max-w-4xl mx-auto space-y-6">
            <div className="glass-card p-6 rounded-3xl space-y-2">
                <h2 className="text-xl font-bold text-white">Productivity &amp; Sync Metrics</h2>
                <p className="text-xs text-slate-400">
                    Real-time stats log accumulated in local IndexedDB session table.
                </p>
            </div>

            {/* Top Metrics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="glass-card p-4 rounded-2xl border border-slate-800 space-y-1">
                    <p className="text-[11px] font-medium text-slate-400">Focus Hours</p>
                    <h4 className="text-2xl font-bold font-mono text-brand-400">{totalFocusHours}h</h4>
                    <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                        <ArrowUp className="w-3 h-3" /> Tracked locally
                    </p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-slate-800 space-y-1">
                    <p className="text-[11px] font-medium text-slate-400">Completed Sessions</p>
                    <h4 className="text-2xl font-bold font-mono text-indigo-400">{completedSessions}</h4>
                    <p className="text-[10px] text-slate-400">Avg {avgSessionMins}m / session</p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-slate-800 space-y-1">
                    <p className="text-[11px] font-medium text-slate-400">Active Streak</p>
                    <h4 className="text-2xl font-bold font-mono text-amber-400">
                        {activeStreak} {activeStreak === 1 ? 'Day' : 'Days'}
                    </h4>
                    <p className="text-[10px] text-amber-400/80">Consistent deep work</p>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-slate-800 space-y-1">
                    <p className="text-[11px] font-medium text-slate-400">Sync Status</p>
                    <h4
                        className={`text-2xl font-bold font-mono ${
                            outboxCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                    >
                        {outboxCount > 0 ? `${outboxCount} Queued` : '100%'}
                    </h4>
                    <p className="text-[10px] text-slate-400">
                        {outboxCount > 0 ? 'Waiting for network' : '0 mutation latency'}
                    </p>
                </div>
            </div>

            {/* Weekly Activity Chart */}
            <div className="glass-card p-6 rounded-3xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-slate-200">Weekly Focus Time (Minutes)</h3>
                    <span className="text-xs text-slate-400 font-mono">Target: {DAILY_TARGET_MINS} min/day</span>
                </div>

                <div className="h-48 flex items-end justify-between gap-2 md:gap-6 pt-6 px-2 border-b border-slate-800">
                    {weeklyBars.map(({ day, minutes, isToday }) => {
                        const heightPct = minutes === 0 ? 6 : Math.min(100, Math.max(10, Math.round((minutes / maxMinutes) * 100)));
                        return (
                            <div key={day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                                <div
                                    className={`w-full rounded-t-lg transition relative ${
                                        isToday
                                            ? 'bg-gradient-to-t from-brand-600 to-indigo-400 shadow-lg shadow-brand-500/20'
                                            : minutes > 0
                                              ? 'bg-brand-500/20 group-hover:bg-brand-500/40'
                                              : 'bg-slate-800/80 group-hover:bg-slate-700/80'
                                    }`}
                                    style={{ height: `${heightPct}%` }}
                                >
                                    <div
                                        className={`absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-mono whitespace-nowrap ${
                                            isToday
                                                ? 'text-indigo-300 font-bold'
                                                : 'text-slate-400 hidden group-hover:block'
                                        }`}
                                    >
                                        {minutes}m
                                    </div>
                                </div>
                                <span
                                    className={`text-[11px] font-mono ${
                                        isToday ? 'text-brand-400 font-bold' : 'text-slate-500'
                                    }`}
                                >
                                    {day}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Local Database Inspector */}
            <div className="glass-card p-6 rounded-3xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm text-slate-200 flex items-center gap-2">
                        <Database className="w-4 h-4 text-emerald-400" />
                        Local IndexedDB Inspector (<span className="font-mono text-brand-400">FocusFlowDB_v2</span>)
                    </h3>
                    <span className="text-[11px] font-mono text-slate-400">F12 → Application → IndexedDB</span>
                </div>
                <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                        <p className="text-slate-400">tasks</p>
                        <p className="text-lg font-bold font-mono text-white">{dbCounts.tasks}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                        <p className="text-slate-400">focusSessions</p>
                        <p className="text-lg font-bold font-mono text-white">{dbCounts.sessions}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                        <p className="text-slate-400">outbox</p>
                        <p className="text-lg font-bold font-mono text-white">{outboxCount}</p>
                    </div>
                </div>
            </div>
        </section>
    );
};
