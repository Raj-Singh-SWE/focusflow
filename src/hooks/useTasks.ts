import { useState, useEffect, useCallback } from 'react';
import { liveQuery } from 'dexie';
import { db } from '@/core/db';
import { sortTasksByPriority } from '@/core/priority';
import { useStudioStore } from '@/core/store';
import { pushMutationToSupabase } from '@/core/supabase';
import type { TaskItem, SubtaskItem } from '@/core/types';

const SEEDED_KEY = 'focusflow_v2_seeded';

const INITIAL_DEMO_TASKS: Omit<TaskItem, 'createdAt' | 'updatedAt'>[] = [
    {
        id: 'demo-task-1',
        title: 'Refactor Core Focus Flow Engine',
        tag: '#Code',
        estimatedMins: 35,
        urgency: 4,
        completed: false,
        subtasks: [
            { id: '1-1', title: 'Setup Web Worker interval loop', duration: '15m', completed: true },
            { id: '1-2', title: 'Integrate IndexedDB offline queue', duration: '20m', completed: false },
        ],
    },
    {
        id: 'demo-task-2',
        title: 'Design Dark Modern UI Tokens',
        tag: '#Design',
        estimatedMins: 25,
        urgency: 2,
        completed: true,
        subtasks: [],
    },
];

async function queueMutationIfOffline(
    actionType: 'CREATE_TASK' | 'UPDATE_TASK' | 'DELETE_TASK' | 'AI_DECOMPOSE_TASK',
    payload: Record<string, unknown>
) {
    const { isOnline, user } = useStudioStore.getState();
    if (isOnline && user) {
        const ok = await pushMutationToSupabase(user.id, actionType, payload);
        if (ok) return;
    }
    await db.outbox.add({
        actionType,
        payload,
        createdAt: Date.now(),
    });
}

export function useTasks() {
    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        let cancelled = false;

        async function seedIfFirstVisit() {
            if (localStorage.getItem(SEEDED_KEY)) return;
            const existing = await db.tasks.count();
            if (existing === 0 && !cancelled) {
                const now = Date.now();
                await db.tasks.bulkAdd(
                    INITIAL_DEMO_TASKS.map((t, idx) => ({
                        ...t,
                        createdAt: now - idx * 1000,
                        updatedAt: now - idx * 1000,
                    }))
                );
            }
            localStorage.setItem(SEEDED_KEY, '1');
        }

        void seedIfFirstVisit();

        // Reactive Dexie observable - updates UI whenever IndexedDB changes
        const subscription = liveQuery(() => db.tasks.toArray()).subscribe({
            next: (data) => {
                const sorted = sortTasksByPriority(data);
                setTasks(sorted);
                setLoading(false);
            },
            error: (err) => {
                console.error('IndexedDB query error:', err);
                setLoading(false);
            },
        });

        return () => {
            cancelled = true;
            subscription.unsubscribe();
        };
    }, []);

    const addTask = useCallback(async (
        title: string,
        tag = '#Code',
        estimatedMins = 25,
        urgency = 3,
        dueDate?: string
    ) => {
        const newTask: TaskItem = {
            id: crypto.randomUUID(),
            title,
            tag,
            estimatedMins,
            urgency,
            dueDate,
            streakDays: 0,
            completed: false,
            subtasks: [],
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

        await db.transaction('rw', db.tasks, db.outbox, async () => {
            await db.tasks.add(newTask);
            await queueMutationIfOffline('CREATE_TASK', newTask as unknown as Record<string, unknown>);
        });

        useStudioStore.getState().showToast('Task Saved Locally', 'Added to IndexedDB storage engine.');
    }, []);

    const toggleTask = useCallback(async (id: string) => {
        await db.transaction('rw', db.tasks, db.outbox, async () => {
            const task = await db.tasks.get(id);
            if (!task) return;

            const updated = {
                ...task,
                completed: !task.completed,
                updatedAt: Date.now(),
            };

            await db.tasks.put(updated);
            await queueMutationIfOffline('UPDATE_TASK', { id, completed: updated.completed });
        });
    }, []);

    const toggleSubtask = useCallback(async (taskId: string, subtaskId: string) => {
        await db.transaction('rw', db.tasks, db.outbox, async () => {
            const task = await db.tasks.get(taskId);
            if (!task || !task.subtasks) return;

            const updatedSubtasks = task.subtasks.map((st) =>
                st.id === subtaskId ? { ...st, completed: !st.completed } : st
            );
            const updated: TaskItem = {
                ...task,
                subtasks: updatedSubtasks,
                updatedAt: Date.now(),
            };

            await db.tasks.put(updated);
            await queueMutationIfOffline('UPDATE_TASK', { id: taskId, subtasks: updatedSubtasks });
        });
    }, []);

    const deleteTask = useCallback(async (id: string) => {
        await db.transaction('rw', db.tasks, db.outbox, async () => {
            await db.tasks.delete(id);
            await queueMutationIfOffline('DELETE_TASK', { id });
        });

        useStudioStore.getState().showToast('Task Deleted', 'Removed from local database.');
    }, []);

    const flowAiBreakdown = useCallback(async (taskId: string) => {
        const task = await db.tasks.get(taskId);
        if (!task) return;

        const { showToast } = useStudioStore.getState();
        showToast('Flow AI Engine', 'Decomposing task into focus intervals...');

        await new Promise((resolve) => window.setTimeout(resolve, 500));

        const generatedSubtasks: SubtaskItem[] = [
            {
                id: `${taskId}-1`,
                title: `Scope & architecture plan for ${task.title.slice(0, 22)}${task.title.length > 22 ? '...' : ''}`,
                duration: '15m',
                completed: false,
            },
            {
                id: `${taskId}-2`,
                title: 'Execute primary implementation sprint',
                duration: '25m',
                completed: false,
            },
            {
                id: `${taskId}-3`,
                title: 'Run validation & review checklist',
                duration: '10m',
                completed: false,
            },
        ];

        await db.transaction('rw', db.tasks, db.outbox, async () => {
            const current = await db.tasks.get(taskId);
            if (!current) return;

            await db.tasks.put({
                ...current,
                subtasks: generatedSubtasks,
                updatedAt: Date.now(),
            });
            await queueMutationIfOffline('AI_DECOMPOSE_TASK', {
                id: taskId,
                subtasks: generatedSubtasks,
            });
        });

        showToast('Task Decomposed', 'Flow AI generated 3 micro-step focus targets.');
    }, []);

    return {
        tasks,
        loading,
        addTask,
        toggleTask,
        toggleSubtask,
        deleteTask,
        flowAiBreakdown,
    };
}
