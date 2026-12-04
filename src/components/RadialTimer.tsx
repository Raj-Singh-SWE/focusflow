import React, { useState } from 'react';
import { Play, Pause, RotateCcw, SkipForward, Tag, SlidersHorizontal, Check } from 'lucide-react';
import type { TimerMode } from '@/hooks/useFocusTimer';

interface RadialTimerProps {
    remainingSeconds: number;
    totalDuration: number;
    durations: Record<TimerMode, number>;
    isRunning: boolean;
    hasStarted: boolean;
    mode: TimerMode;
    onStart: () => void;
    onPause: () => void;
    onReset: () => void;
    onSkip: () => void;
    onChangeMode: (mode: TimerMode) => void;
    onUpdateDurations: (nextMinutes: Record<TimerMode, number>) => void;
    onResetDefaultDurations: () => void;
    activeTaskTitle?: string;
}

const MODE_META: Record<TimerMode, { label: string; sessionName: string }> = {
    work: { label: 'Focus', sessionName: 'Focus Session' },
    shortBreak: { label: 'Short Break', sessionName: 'Short Break Session' },
    longBreak: { label: 'Long Break', sessionName: 'Long Break Session' },
};

function formatTime(totalSeconds: number): string {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const RadialTimer: React.FC<RadialTimerProps> = ({
    remainingSeconds,
    totalDuration,
    durations,
    isRunning,
    hasStarted,
    mode,
    onStart,
    onPause,
    onReset,
    onSkip,
    onChangeMode,
    onUpdateDurations,
    onResetDefaultDurations,
    activeTaskTitle,
}) => {
    const [showSettings, setShowSettings] = useState(false);
    const [draftMins, setDraftMins] = useState<Record<TimerMode, number>>({
        work: Math.round(durations.work / 60),
        shortBreak: Math.round(durations.shortBreak / 60),
        longBreak: Math.round(durations.longBreak / 60),
    });

    const toggleSettings = () => {
        if (!showSettings) {
            setDraftMins({
                work: Math.round(durations.work / 60),
                shortBreak: Math.round(durations.shortBreak / 60),
                longBreak: Math.round(durations.longBreak / 60),
            });
        }
        setShowSettings((prev) => !prev);
    };

    const handleSaveDurations = (e: React.FormEvent) => {
        e.preventDefault();
        onUpdateDurations(draftMins);
        setShowSettings(false);
    };

    const circumference = 276.46; // 2 * pi * 44
    const progress = totalDuration > 0
        ? Math.min(1, Math.max(0, remainingSeconds / totalDuration))
        : 0;
    const strokeDashoffset = circumference * (1 - progress);

    const statusText = isRunning
        ? 'Focus interval in progress...'
        : hasStarted
          ? 'Session paused'
          : 'Ready to flow';

    const primaryButtonLabel = isRunning
        ? 'Pause'
        : hasStarted
          ? 'Resume'
          : 'Start Focus';

    return (
        <section className="max-w-4xl mx-auto space-y-6">
            {/* Mode Selector Tabs + Customize Button */}
            <div className="flex flex-wrap items-center justify-center gap-2">
                <div
                    role="tablist"
                    aria-label="Timer mode"
                    className="glass-pill p-1.5 rounded-2xl flex gap-1 border border-slate-800"
                >
                    {(['work', 'shortBreak', 'longBreak'] as const).map((id) => {
                        const active = mode === id;
                        const mins = Math.round(durations[id] / 60);
                        return (
                            <button
                                key={id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => onChangeMode(id)}
                                className={`px-4 sm:px-5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                    active
                                        ? 'bg-brand-600 text-white shadow-md'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                {MODE_META[id].label} ({mins}m)
                            </button>
                        );
                    })}
                </div>

                <button
                    type="button"
                    onClick={toggleSettings}
                    aria-label="Customize timer durations"
                    title="Customize timer durations"
                    className={`p-2.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
                        showSettings
                            ? 'bg-brand-600/20 border-brand-500/40 text-brand-400'
                            : 'glass-pill border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                >
                    <SlidersHorizontal className="w-4 h-4" />
                </button>
            </div>

            {/* Inline Custom Duration Editor */}
            {showSettings && (
                <form
                    onSubmit={handleSaveDurations}
                    className="max-w-lg mx-auto glass-card p-4 rounded-2xl border border-slate-800 space-y-3"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-200">Custom Timer Durations (minutes)</span>
                        <button
                            type="button"
                            onClick={() => {
                                onResetDefaultDurations();
                                setDraftMins({ work: 25, shortBreak: 5, longBreak: 15 });
                                setShowSettings(false);
                            }}
                            className="text-[11px] text-slate-400 hover:text-brand-400 transition cursor-pointer"
                        >
                            Reset defaults
                        </button>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <label className="space-y-1">
                            <span className="block text-[11px] text-slate-400">Focus (1-180m)</span>
                            <input
                                type="number"
                                min={1}
                                max={180}
                                value={draftMins.work}
                                onChange={(e) => setDraftMins((d) => ({ ...d, work: Number(e.target.value) }))}
                                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-brand-500"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="block text-[11px] text-slate-400">Short Break</span>
                            <input
                                type="number"
                                min={1}
                                max={60}
                                value={draftMins.shortBreak}
                                onChange={(e) => setDraftMins((d) => ({ ...d, shortBreak: Number(e.target.value) }))}
                                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-brand-500"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="block text-[11px] text-slate-400">Long Break</span>
                            <input
                                type="number"
                                min={1}
                                max={90}
                                value={draftMins.longBreak}
                                onChange={(e) => setDraftMins((d) => ({ ...d, longBreak: Number(e.target.value) }))}
                                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-brand-500"
                            />
                        </label>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            className="px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                        >
                            <Check className="w-3.5 h-3.5" /> Apply Durations
                        </button>
                    </div>
                </form>
            )}

            {/* Main SVG Radial Timer Container */}
            <div className="relative flex flex-col items-center justify-center my-8">
                {/* Decorative Backlight Glow */}
                <div className="absolute w-72 h-72 md:w-96 md:h-96 rounded-full bg-brand-600/15 blur-3xl glow-effect pointer-events-none" />

                <div className="relative w-72 h-72 md:w-96 md:h-96 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100" aria-hidden="true">
                        {/* Outer Track Circle */}
                        <circle
                            cx="50"
                            cy="50"
                            r="44"
                            stroke="currentColor"
                            strokeWidth="4"
                            className="text-slate-800/80"
                            fill="transparent"
                        />
                        {/* Animated Progress Circle */}
                        <circle
                            cx="50"
                            cy="50"
                            r="44"
                            stroke="url(#timerGradient)"
                            strokeWidth="4"
                            strokeLinecap="round"
                            fill="transparent"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            style={{ transition: 'stroke-dashoffset 0.35s linear, stroke 0.3s ease' }}
                        />

                        <defs>
                            <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="var(--color-brand-400)" />
                                <stop offset="100%" stopColor="var(--color-brand-600)" />
                            </linearGradient>
                        </defs>
                    </svg>

                    {/* Central Display Text */}
                    <div className="absolute flex flex-col items-center text-center px-6">
                        <span className="text-xs uppercase tracking-widest text-brand-400 font-semibold mb-1">
                            {MODE_META[mode].sessionName}
                        </span>
                        <span className="text-5xl md:text-6xl font-bold font-mono tracking-tighter text-white drop-shadow-md tabular-nums">
                            {formatTime(remainingSeconds)}
                        </span>
                        <span className="text-xs text-slate-500 mt-2 font-medium">
                            {statusText}
                        </span>
                    </div>
                </div>

                {/* Timer Interactive Controls */}
                <div className="flex items-center gap-4 mt-8 z-10">
                    <button
                        type="button"
                        onClick={onReset}
                        aria-label="Reset timer"
                        className="w-12 h-12 rounded-2xl glass-card flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-600 transition shadow-lg cursor-pointer"
                    >
                        <RotateCcw className="w-4 h-4" />
                    </button>

                    <button
                        type="button"
                        onClick={isRunning ? onPause : onStart}
                        className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-semibold text-base shadow-xl shadow-brand-500/25 transition transform active:scale-95 flex items-center gap-3 cursor-pointer"
                    >
                        {isRunning ? (
                            <Pause className="w-4 h-4 fill-current" />
                        ) : (
                            <Play className="w-4 h-4 fill-current" />
                        )}
                        <span>{primaryButtonLabel}</span>
                    </button>

                    <button
                        type="button"
                        onClick={onSkip}
                        aria-label="Skip session"
                        className="w-12 h-12 rounded-2xl glass-card flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-600 transition shadow-lg cursor-pointer"
                    >
                        <SkipForward className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Quick Session Tag Bar */}
            <div className="max-w-md mx-auto glass-card p-3 rounded-2xl flex items-center justify-between gap-3 text-xs border border-slate-800/80">
                <span className="text-slate-400 font-medium pl-2 flex items-center gap-2 shrink-0">
                    <Tag className="w-3.5 h-3.5 text-brand-400" /> Current Target:
                </span>
                <span
                    className="font-semibold text-slate-200 bg-slate-800/80 px-3 py-1 rounded-lg border border-slate-700/60 truncate"
                    title={activeTaskTitle || 'High Priority Task'}
                >
                    {activeTaskTitle || 'High Priority Task'}
                </span>
            </div>
        </section>
    );
};
