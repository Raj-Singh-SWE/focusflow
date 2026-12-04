import Dexie, { type Table } from 'dexie';
import type { TaskItem, FocusSession, OutboxMutation } from './types';

export class FocusFlowDatabase extends Dexie {
    tasks!: Table<TaskItem, string>;
    focusSessions!: Table<FocusSession, string>;
    outbox!: Table<OutboxMutation, number>;

    constructor() {
        super('FocusFlowDB_v2');

        this.version(1).stores({
            tasks: 'id, completed, urgency, dueDate, createdAt',
            focusSessions: 'id, taskId, completedAt, mode',
            outbox: '++id, actionType, createdAt',
        });
    }
}

export const db = new FocusFlowDatabase();