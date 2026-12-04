import React, { useState } from 'react';
import { Plus, Check, Trash2, Sparkles, CornerDownRight, Target } from 'lucide-react';
import { useTasks } from '@/hooks/useTasks';

interface TaskBoardProps {
    activeTaskId?: string;
    onSelectTask?: (taskId: string | undefined) => void;
}

export const TaskBoard: React.FC<TaskBoardProps> = ({ activeTaskId, onSelectTask }) => {
    const { tasks, loading, addTask, toggleTask, toggleSubtask, deleteTask, flowAiBreakdown } = useTasks();
    const [title, setTitle] = useState('');
    const [tag, setTag] = useState('#Code');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;
        void addTask(title.trim(), tag, 25, 3);
        setTitle('');
    };

    const handleDelete = (id: string) => {
        if (activeTaskId === id && onSelectTask) {
            onSelectTask(undefined);
        }
        void deleteTask(id);
    };

    return (
        <section className="max-w-4xl mx-auto space-y-6">
            {/* Task Header & Input Card */}
            <div className="glass-card p-6 rounded-3xl space-y-4">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-white">Tasks &amp; Flow AI Breakdown</h2>
                        <p className="text-xs text-slate-400">
                            Offline-first task management with AI micro-step decomposition.
                        </p>
                    </div>
                    <span className="text-xs font-mono text-brand-400 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 shrink-0">
                        Local-First Store
                    </span>
                </div>

                {/* Input Bar */}
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
                    <input
                        type="text"
                        placeholder="Enter a major task or goal (e.g. Prepare System Architecture)..."
                        aria-label="New task title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="flex-1 bg-slate-900/90 border border-slate-700/80 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition"
                    />

                    <select
                        aria-label="Task tag"
                        value={tag}
                        onChange={(e) => setTag(e.target.value)}
                        className="bg-slate-900/90 border border-slate-700/80 rounded-xl px-3 py-3 text-xs text-slate-300 focus:outline-none focus:border-brand-500"
                    >
                        <option value="#Code">#Code</option>
                        <option value="#Study">#Study</option>
                        <option value="#Design">#Design</option>
                        <option value="#Planning">#Planning</option>
                    </select>

                    <button
                        type="submit"
                        className="px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition flex items-center justify-center gap-2 shrink-0 shadow-lg shadow-brand-500/20 cursor-pointer"
                    >
                        <Plus className="w-4 h-4" /> Add Task
                    </button>
                </form>
            </div>

            {/* Task List Container */}
            <div className="space-y-3">
                {loading ? (
                    <div className="glass-card p-8 rounded-2xl text-center text-slate-500 text-xs">
                        Loading local tasks...
                    </div>
                ) : tasks.length === 0 ? (
                    <div className="glass-card p-8 rounded-2xl text-center text-slate-500 text-xs">
                        No tasks active. Create one above!
                    </div>
                ) : (
                    tasks.map((task) => {
                        const isActive = activeTaskId === task.id;
                        return (
                            <div
                                key={task.id}
                                className={`glass-card p-4 rounded-2xl border space-y-3 transition ${
                                    isActive
                                        ? 'border-brand-500/60'
                                        : 'border-slate-800 hover:border-slate-700'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <button
                                            type="button"
                                            aria-label={task.completed ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}
                                            onClick={() => void toggleTask(task.id)}
                                            className={`w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition cursor-pointer ${
                                                task.completed
                                                    ? 'bg-brand-600 border-brand-500 text-white'
                                                    : 'border-slate-700 hover:border-brand-500'
                                            }`}
                                        >
                                            {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                        </button>
                                        <span
                                            className={`text-sm font-medium truncate ${
                                                task.completed ? 'line-through text-slate-500' : 'text-slate-200'
                                            }`}
                                        >
                                            {task.title}
                                        </span>
                                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 shrink-0">
                                            {task.tag || '#Code'}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        {onSelectTask && !task.completed && (
                                            <button
                                                type="button"
                                                title={isActive ? 'Clear focus target' : 'Set as timer target'}
                                                aria-label={isActive ? `Clear focus from ${task.title}` : `Focus on ${task.title}`}
                                                onClick={() => onSelectTask(isActive ? undefined : task.id)}
                                                className={`p-1.5 rounded-lg transition cursor-pointer ${
                                                    isActive
                                                        ? 'text-brand-400 bg-brand-500/15 border border-brand-500/30'
                                                        : 'text-slate-500 hover:text-brand-400'
                                                }`}
                                            >
                                                <Target className="w-3.5 h-3.5" />
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => void flowAiBreakdown(task.id)}
                                            className="px-2.5 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/20 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <Sparkles className="w-3.5 h-3.5" />
                                            <span>Flow AI Split</span>
                                        </button>

                                        <button
                                            type="button"
                                            aria-label={`Delete ${task.title}`}
                                            onClick={() => handleDelete(task.id)}
                                            className="p-1.5 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>

                                {/* Subtasks Container */}
                                {task.subtasks && task.subtasks.length > 0 && (
                                    <div className="pl-8 pt-2 space-y-2 border-t border-slate-800/80">
                                        {task.subtasks.map((st) => (
                                            <div key={st.id} className="flex items-center justify-between text-xs text-slate-400">
                                                <button
                                                    type="button"
                                                    onClick={() => void toggleSubtask(task.id, st.id)}
                                                    className="flex items-center gap-2 text-left hover:text-slate-200 transition cursor-pointer"
                                                >
                                                    <CornerDownRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                                                    <span className={st.completed ? 'line-through text-slate-600' : ''}>
                                                        {st.title}
                                                    </span>
                                                </button>
                                                <span className="font-mono text-[10px] text-slate-500 shrink-0 ml-2">
                                                    {st.duration}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </section>
    );
};
