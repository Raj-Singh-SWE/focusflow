import type { TaskItem } from './types';

export function calculatePriorityScore(task: TaskItem): number {
    if (task.completed) return 0;

    const safeMins = Number.isFinite(task.estimatedMins) ? Math.max(task.estimatedMins, 5) : 5;
    const safeUrgency = Number.isFinite(task.urgency) ? task.urgency : 1;
    const urgencyWeight = safeUrgency * 100;
    const durationWeight = Math.round(3000 / safeMins);
    const streakWeight = (task.streakDays || 0) * 15;

    let dueProximityBonus = 0;
    if (task.dueDate) {
        const dueMs = new Date(task.dueDate).getTime();
        if (!Number.isNaN(dueMs)) {
            const hoursRemaining = (dueMs - Date.now()) / (1000 * 60 * 60);
            if (hoursRemaining <= 0) dueProximityBonus = 600;
            else if (hoursRemaining <= 24) dueProximityBonus = 350;
            else if (hoursRemaining <= 72) dueProximityBonus = 150;
        }
    }

    return urgencyWeight + durationWeight + streakWeight + dueProximityBonus;
}

export function sortTasksByPriority(tasks: TaskItem[]): TaskItem[] {
    return [...tasks].sort((a, b) => calculatePriorityScore(b) - calculatePriorityScore(a));
}
