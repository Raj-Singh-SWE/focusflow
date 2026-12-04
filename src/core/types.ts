export interface SubtaskItem {
    id: string;
    title: string;
    duration: string;
    completed: boolean;
}

export interface TaskItem {
    id: string;
    title: string;
    tag?: string;
    estimatedMins: number;
    urgency: number; // Scale: 1 (Low) to 5 (Critical)
    dueDate?: string; // ISO Date String
    streakDays?: number;
    completed: boolean;
    tags?: string[];
    subtasks?: SubtaskItem[];
    createdAt: number;
    updatedAt: number;
}

export interface FocusSession {
    id: string;
    taskId?: string;
    durationSeconds: number;
    completedAt: number; // Unix timestamp (ms)
    mode: 'work' | 'shortBreak' | 'longBreak';
}

export interface OutboxMutation {
    id?: number;
    actionType: 'CREATE_TASK' | 'UPDATE_TASK' | 'DELETE_TASK' | 'AI_DECOMPOSE_TASK' | 'LOG_SESSION';
    payload: Record<string, unknown>;
    createdAt: number;
}
