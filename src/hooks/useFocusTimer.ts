import { useState, useEffect, useRef, useCallback } from 'react';
import { db } from '@/core/db';
import { soundEngine } from '@/core/audio';
import { useStudioStore } from '@/core/store';
import { pushMutationToSupabase } from '@/core/supabase';
import type { TimerWorkerCommand, TimerWorkerResponse } from '@/core/timer.worker';
import type { FocusSession } from '@/core/types';

export type TimerMode = 'work' | 'shortBreak' | 'longBreak';

export const DEFAULT_MODE_DURATIONS: Record<TimerMode, number> = {
    work: 1500,       // 25 minutes
    shortBreak: 300,  // 5 minutes
    longBreak: 900,   // 15 minutes
};

const DURATIONS_STORAGE_KEY = 'focusflow_timer_durations';

function loadSavedDurations(): Record<TimerMode, number> {
    try {
        const raw = localStorage.getItem(DURATIONS_STORAGE_KEY);
        if (!raw) return { ...DEFAULT_MODE_DURATIONS };
        const parsed = JSON.parse(raw) as Partial<Record<TimerMode, unknown>>;
        return {
            work: typeof parsed.work === 'number' && parsed.work >= 60 && parsed.work <= 10800
                ? parsed.work
                : DEFAULT_MODE_DURATIONS.work,
            shortBreak: typeof parsed.shortBreak === 'number' && parsed.shortBreak >= 60 && parsed.shortBreak <= 10800
                ? parsed.shortBreak
                : DEFAULT_MODE_DURATIONS.shortBreak,
            longBreak: typeof parsed.longBreak === 'number' && parsed.longBreak >= 60 && parsed.longBreak <= 10800
                ? parsed.longBreak
                : DEFAULT_MODE_DURATIONS.longBreak,
        };
    } catch {
        return { ...DEFAULT_MODE_DURATIONS };
    }
}

export function useFocusTimer(activeTaskId?: string) {
    const [durations, setDurations] = useState<Record<TimerMode, number>>(() => loadSavedDurations());
    const [mode, setModeState] = useState<TimerMode>('work');
    const [remainingSeconds, setRemainingSeconds] = useState<number>(() => loadSavedDurations().work);
    const [isRunning, setIsRunning] = useState<boolean>(false);
    const [hasStarted, setHasStarted] = useState<boolean>(false);

    const workerRef = useRef<Worker | null>(null);
    const modeRef = useRef<TimerMode>(mode);
    const durationsRef = useRef<Record<TimerMode, number>>(durations);
    const remainingRef = useRef<number>(remainingSeconds);

    useEffect(() => {
        modeRef.current = mode;
    }, [mode]);

    useEffect(() => {
        durationsRef.current = durations;
    }, [durations]);

    useEffect(() => {
        remainingRef.current = remainingSeconds;
    }, [remainingSeconds]);

    // Record session to IndexedDB on completion
    const handleSessionComplete = useCallback(async (completedMode: TimerMode, duration: number) => {
        soundEngine.playAlarm();

        const newSession: FocusSession = {
            id: crypto.randomUUID(),
            taskId: activeTaskId,
            durationSeconds: duration,
            completedAt: Date.now(),
            mode: completedMode,
        };

        try {
            await db.focusSessions.add(newSession);
            const { isOnline, user } = useStudioStore.getState();
            const payload = newSession as unknown as Record<string, unknown>;
            const synced = isOnline && user
                ? await pushMutationToSupabase(user.id, 'LOG_SESSION', payload)
                : false;
            if (!synced) {
                await db.outbox.add({
                    actionType: 'LOG_SESSION',
                    payload,
                    createdAt: Date.now(),
                });
            }
        } catch (err) {
            console.error('Failed to log focus session:', err);
        }

        useStudioStore.getState().showToast(
            'Session Complete!',
            completedMode === 'work'
                ? 'Great job! Time to take a short break.'
                : 'Break finished! Ready for your next focus interval.'
        );

        const defaultDuration = durationsRef.current[completedMode];
        workerRef.current?.postMessage({
            type: 'RESET',
            durationSeconds: defaultDuration,
        } as TimerWorkerCommand);
        remainingRef.current = defaultDuration;
        setRemainingSeconds(defaultDuration);
        setHasStarted(false);
    }, [activeTaskId]);

    const onCompleteRef = useRef(handleSessionComplete);
    useEffect(() => {
        onCompleteRef.current = handleSessionComplete;
    }, [handleSessionComplete]);

    useEffect(() => {
        const worker = new Worker(
            new URL('../core/timer.worker.ts', import.meta.url),
            { type: 'module' }
        );
        workerRef.current = worker;
        worker.postMessage({
            type: 'RESET',
            durationSeconds: durationsRef.current[modeRef.current],
        } as TimerWorkerCommand);

        worker.onmessage = (e: MessageEvent<TimerWorkerResponse>) => {
            const response = e.data;

            switch (response.type) {
                case 'TICK':
                    setRemainingSeconds(response.remainingSeconds);
                    break;
                case 'STATUS':
                    setIsRunning(response.isRunning);
                    setRemainingSeconds(response.remainingSeconds);
                    break;
                case 'COMPLETED': {
                    setIsRunning(false);
                    setRemainingSeconds(0);
                    const completedMode = modeRef.current;
                    void onCompleteRef.current(completedMode, durationsRef.current[completedMode]);
                    break;
                }
            }
        };

        return () => {
            worker.terminate();
            workerRef.current = null;
        };
    }, []);

    const startTimer = useCallback(() => {
        const duration = remainingRef.current > 0
            ? remainingRef.current
            : durationsRef.current[modeRef.current];

        workerRef.current?.postMessage({
            type: 'START',
            durationSeconds: duration,
        } as TimerWorkerCommand);
        remainingRef.current = duration;
        setRemainingSeconds(duration);
        setIsRunning(true);
        setHasStarted(true);
    }, []);

    const pauseTimer = useCallback(() => {
        workerRef.current?.postMessage({ type: 'PAUSE' } as TimerWorkerCommand);
        setIsRunning(false);
    }, []);

    const resetTimer = useCallback(() => {
        const defaultDuration = durationsRef.current[modeRef.current];
        workerRef.current?.postMessage({
            type: 'RESET',
            durationSeconds: defaultDuration,
        } as TimerWorkerCommand);
        remainingRef.current = defaultDuration;
        setRemainingSeconds(defaultDuration);
        setIsRunning(false);
        setHasStarted(false);
    }, []);

    const skipTimer = useCallback(() => {
        const defaultDuration = durationsRef.current[modeRef.current];
        workerRef.current?.postMessage({
            type: 'RESET',
            durationSeconds: defaultDuration,
        } as TimerWorkerCommand);
        remainingRef.current = defaultDuration;
        setRemainingSeconds(defaultDuration);
        setIsRunning(false);
        setHasStarted(false);
        useStudioStore.getState().showToast('Session Skipped', 'Timer reset to default duration.');
    }, []);

    const changeMode = useCallback((newMode: TimerMode) => {
        modeRef.current = newMode;
        setModeState(newMode);
        const newDuration = durationsRef.current[newMode];
        remainingRef.current = newDuration;
        setRemainingSeconds(newDuration);
        setIsRunning(false);
        setHasStarted(false);
        workerRef.current?.postMessage({
            type: 'RESET',
            durationSeconds: newDuration,
        } as TimerWorkerCommand);
    }, []);

    const updateDurations = useCallback((nextMinutes: Record<TimerMode, number>) => {
        const clamped: Record<TimerMode, number> = {
            work: Math.min(180, Math.max(1, Math.round(nextMinutes.work || 25))) * 60,
            shortBreak: Math.min(60, Math.max(1, Math.round(nextMinutes.shortBreak || 5))) * 60,
            longBreak: Math.min(90, Math.max(1, Math.round(nextMinutes.longBreak || 15))) * 60,
        };
        durationsRef.current = clamped;
        setDurations(clamped);
        localStorage.setItem(DURATIONS_STORAGE_KEY, JSON.stringify(clamped));

        const activeDuration = clamped[modeRef.current];
        remainingRef.current = activeDuration;
        setRemainingSeconds(activeDuration);
        setIsRunning(false);
        setHasStarted(false);
        workerRef.current?.postMessage({
            type: 'RESET',
            durationSeconds: activeDuration,
        } as TimerWorkerCommand);

        useStudioStore.getState().showToast('Timer Updated', 'Custom session durations saved locally.');
    }, []);

    const resetDefaultDurations = useCallback(() => {
        updateDurations({
            work: DEFAULT_MODE_DURATIONS.work / 60,
            shortBreak: DEFAULT_MODE_DURATIONS.shortBreak / 60,
            longBreak: DEFAULT_MODE_DURATIONS.longBreak / 60,
        });
    }, [updateDurations]);

    return {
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
        totalDuration: durations[mode],
    };
}
