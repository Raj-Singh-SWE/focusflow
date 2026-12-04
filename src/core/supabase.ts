import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { db } from '@/core/db';
import type { OutboxMutation, TaskItem, FocusSession } from '@/core/types';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const supabase: SupabaseClient | null =
    supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export function isSupabaseConfigured(): boolean {
    return supabase !== null;
}

export async function pushMutationToSupabase(
    userId: string,
    actionType: OutboxMutation['actionType'],
    payload: Record<string, unknown>
): Promise<boolean> {
    if (!supabase) return true;

    try {
        switch (actionType) {
            case 'CREATE_TASK': {
                const task = payload as unknown as TaskItem;
                const { error } = await supabase.from('tasks').upsert({
                    id: task.id,
                    user_id: userId,
                    title: task.title,
                    tag: task.tag ?? '#Code',
                    estimated_mins: task.estimatedMins,
                    urgency: task.urgency,
                    completed: task.completed,
                    subtasks: task.subtasks ?? [],
                    created_at: task.createdAt,
                    updated_at: task.updatedAt,
                });
                return !error;
            }
            case 'UPDATE_TASK':
            case 'AI_DECOMPOSE_TASK': {
                const id = payload.id as string;
                const updates: Record<string, unknown> = { updated_at: Date.now() };
                if ('completed' in payload) updates.completed = payload.completed;
                if ('subtasks' in payload) updates.subtasks = payload.subtasks;
                const { error } = await supabase
                    .from('tasks')
                    .update(updates)
                    .eq('id', id)
                    .eq('user_id', userId);
                return !error;
            }
            case 'DELETE_TASK': {
                const id = payload.id as string;
                const { error } = await supabase
                    .from('tasks')
                    .delete()
                    .eq('id', id)
                    .eq('user_id', userId);
                return !error;
            }
            case 'LOG_SESSION': {
                const session = payload as unknown as FocusSession;
                const { error } = await supabase.from('focus_sessions').upsert({
                    id: session.id,
                    user_id: userId,
                    task_id: session.taskId ?? null,
                    duration_seconds: session.durationSeconds,
                    completed_at: session.completedAt,
                    mode: session.mode,
                });
                return !error;
            }
        }
    } catch {
        return false;
    }
}

export async function flushOutboxToSupabase(userId: string): Promise<number> {
    const items = await db.outbox.orderBy('createdAt').toArray();
    if (items.length === 0) return 0;

    if (!supabase) {
        await db.outbox.clear();
        return items.length;
    }

    let synced = 0;
    for (const item of items) {
        const ok = await pushMutationToSupabase(userId, item.actionType, item.payload);
        if (ok && item.id !== undefined) {
            await db.outbox.delete(item.id);
            synced += 1;
        }
    }
    return synced;
}
