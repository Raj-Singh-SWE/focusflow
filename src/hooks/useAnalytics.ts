import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { db } from '@/core/db';
import type { FocusSession } from '@/core/types';

export interface WeeklyBar {
    day: string;
    minutes: number;
    isToday: boolean;
}

export interface AnalyticsSummary {
    totalFocusHours: string;
    completedSessions: number;
    avgSessionMins: number;
    activeStreak: number;
    weeklyBars: WeeklyBar[];
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toLocalDayKey(timestampMs: number): string {
    const d = new Date(timestampMs);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function computeAnalytics(sessions: FocusSession[]): AnalyticsSummary {
    const workSessions = sessions.filter((s) => s.mode === 'work');
    const totalSeconds = workSessions.reduce((sum, s) => sum + s.durationSeconds, 0);
    const totalFocusHours = (totalSeconds / 3600).toFixed(1);
    const completedSessions = workSessions.length;
    const avgSessionMins = completedSessions > 0
        ? Math.round(totalSeconds / 60 / completedSessions)
        : 25;

    const activeDays = new Set(workSessions.map((s) => toLocalDayKey(s.completedAt)));
    let activeStreak = 0;
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    if (!activeDays.has(toLocalDayKey(cursor.getTime()))) {
        cursor.setDate(cursor.getDate() - 1);
    }
    while (activeDays.has(toLocalDayKey(cursor.getTime()))) {
        activeStreak += 1;
        cursor.setDate(cursor.getDate() - 1);
    }

    const now = new Date();
    const jsDay = now.getDay();
    const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() + mondayOffset);
    const todayIndex = jsDay === 0 ? 6 : jsDay - 1;

    const weekBuckets = [0, 0, 0, 0, 0, 0, 0];
    for (const session of workSessions) {
        const sessionDate = new Date(session.completedAt);
        sessionDate.setHours(0, 0, 0, 0);
        const diffDays = Math.round((sessionDate.getTime() - monday.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays < 7) {
            weekBuckets[diffDays] += Math.round(session.durationSeconds / 60);
        }
    }

    const weeklyBars: WeeklyBar[] = DAY_LABELS.map((day, idx) => ({
        day,
        minutes: weekBuckets[idx],
        isToday: idx === todayIndex,
    }));

    return {
        totalFocusHours,
        completedSessions,
        avgSessionMins,
        activeStreak,
        weeklyBars,
    };
}

const INITIAL_SUMMARY: AnalyticsSummary = {
    totalFocusHours: '0.0',
    completedSessions: 0,
    avgSessionMins: 25,
    activeStreak: 0,
    weeklyBars: DAY_LABELS.map((day) => ({ day, minutes: 0, isToday: false })),
};

export function useAnalytics(): AnalyticsSummary {
    const [summary, setSummary] = useState<AnalyticsSummary>(() => computeAnalytics([]));

    useEffect(() => {
        const subscription = liveQuery(() => db.focusSessions.toArray()).subscribe({
            next: (data) => setSummary(computeAnalytics(data)),
            error: (err) => console.error('Analytics query error:', err),
        });

        return () => subscription.unsubscribe();
    }, []);

    return summary ?? INITIAL_SUMMARY;
}
