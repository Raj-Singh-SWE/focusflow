import { create } from 'zustand';
import { soundEngine } from '@/core/audio';
import { db } from '@/core/db';
import { AUTH_STORAGE_KEY, loadSavedUser, type AuthUser } from '@/core/auth';
import { applyTheme, loadSavedTheme, type ThemeId } from '@/core/themes';
import { flushOutboxToSupabase } from '@/core/supabase';

export type StudioTab = 'timer' | 'tasks' | 'sounds' | 'analytics';
export type NoiseTrackId = 'white' | 'brown' | 'rain';

interface SoundTrackState {
    playing: boolean;
    volume: number;
}

interface ToastState {
    id: number;
    title: string;
    message: string;
}

const BLOCKED_APPS_STORAGE_KEY = 'focusflow_blocked_apps';

function loadBlockedApps(): string[] {
    try {
        const raw = localStorage.getItem(BLOCKED_APPS_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
        return [];
    }
}

const initialTheme = loadSavedTheme();
if (typeof document !== 'undefined') {
    applyTheme(initialTheme);
}

interface StudioStore {
    activeTab: StudioTab;
    zenMode: boolean;
    isOnline: boolean;
    activeTaskId: string | undefined;
    sounds: Record<NoiseTrackId, SoundTrackState>;
    toast: ToastState | null;
    user: AuthUser | null;
    authModalOpen: boolean;
    blockedApps: string[];
    zenInterruptions: number;
    theme: ThemeId;

    setActiveTab: (tab: StudioTab) => void;
    toggleZenMode: () => void;
    toggleNetworkStatus: () => Promise<void>;
    setActiveTaskId: (taskId: string | undefined) => void;
    toggleSound: (track: NoiseTrackId) => void;
    setSoundVolume: (track: NoiseTrackId, volume: number) => void;
    showToast: (title: string, message: string) => void;
    hideToast: () => void;
    setAuthModalOpen: (open: boolean) => void;
    signInUser: (user: AuthUser) => void;
    signOut: () => void;
    addBlockedApp: (appName: string) => void;
    removeBlockedApp: (appName: string) => void;
    incrementZenInterruption: () => void;
    setTheme: (theme: ThemeId) => void;
}

let toastTimerId: number | null = null;

export const useStudioStore = create<StudioStore>((set, get) => ({
    activeTab: 'timer',
    zenMode: false,
    isOnline: true,
    activeTaskId: undefined,
    sounds: {
        white: { playing: false, volume: 0.5 },
        brown: { playing: false, volume: 0.5 },
        rain: { playing: false, volume: 0.5 },
    },
    toast: null,
    user: loadSavedUser(),
    authModalOpen: false,
    blockedApps: loadBlockedApps(),
    zenInterruptions: 0,
    theme: initialTheme,

    setActiveTab: (tab) => set({ activeTab: tab }),

    toggleZenMode: () =>
        set((state) => {
            const nextZen = !state.zenMode;
            if (nextZen) {
                void document.documentElement.requestFullscreen?.().catch(() => {});
            } else if (document.fullscreenElement) {
                void document.exitFullscreen?.().catch(() => {});
            }
            return {
                zenMode: nextZen,
                activeTab: nextZen ? 'timer' : state.activeTab,
                zenInterruptions: nextZen ? 0 : state.zenInterruptions,
            };
        }),

    toggleNetworkStatus: async () => {
        const nextOnline = !get().isOnline;
        set({ isOnline: nextOnline });

        if (nextOnline) {
            get().showToast('Online Connection Restored', 'Flushing background outbox sync queue...');
            const pendingCount = await db.outbox.count();
            if (pendingCount > 0) {
                const userId = get().user?.id ?? 'anonymous';
                const synced = await flushOutboxToSupabase(userId);
                get().showToast('Sync Completed', `Successfully synced ${synced} pending mutations.`);
            }
        } else {
            get().showToast('Offline Mode Active', 'App will save all changes locally to IndexedDB.');
        }
    },

    setActiveTaskId: (taskId) => set({ activeTaskId: taskId }),

    toggleSound: (track) => {
        const current = get().sounds[track];
        const nextPlaying = !current.playing;

        soundEngine.setNoiseVolume(track, nextPlaying ? current.volume : 0);

        set((state) => ({
            sounds: {
                ...state.sounds,
                [track]: { ...state.sounds[track], playing: nextPlaying },
            },
        }));
    },

    setSoundVolume: (track, volume) => {
        const clamped = Math.max(0, Math.min(1, volume));
        const current = get().sounds[track];

        if (current.playing) {
            soundEngine.setNoiseVolume(track, clamped);
        }

        set((state) => ({
            sounds: {
                ...state.sounds,
                [track]: {
                    ...state.sounds[track],
                    volume: clamped,
                    playing: clamped === 0 ? false : state.sounds[track].playing,
                },
            },
        }));
    },

    showToast: (title, message) => {
        if (toastTimerId !== null) {
            window.clearTimeout(toastTimerId);
        }
        const id = Date.now();
        set({ toast: { id, title, message } });

        toastTimerId = window.setTimeout(() => {
            if (get().toast?.id === id) {
                set({ toast: null });
            }
        }, 3000);
    },

    hideToast: () => set({ toast: null }),

    setAuthModalOpen: (open) => set({ authModalOpen: open }),

    signInUser: (user) => {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
        set({ user, authModalOpen: false });
        get().showToast('Signed In', `Welcome back, ${user.name}!`);
    },

    signOut: () => {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        const gsi = (window as unknown as { google?: { accounts?: { id?: { disableAutoSelect?: () => void } } } })
            .google?.accounts?.id;
        gsi?.disableAutoSelect?.();
        set({ user: null });
        get().showToast('Signed Out', 'Your local data remains safely stored in IndexedDB.');
    },

    addBlockedApp: (appName) =>
        set((state) => {
            const trimmed = appName.trim();
            if (!trimmed) return state;
            const exists = state.blockedApps.some((a) => a.toLowerCase() === trimmed.toLowerCase());
            if (exists) return state;
            const next = [...state.blockedApps, trimmed];
            localStorage.setItem(BLOCKED_APPS_STORAGE_KEY, JSON.stringify(next));
            return { blockedApps: next };
        }),

    removeBlockedApp: (appName) =>
        set((state) => {
            const next = state.blockedApps.filter((a) => a !== appName);
            localStorage.setItem(BLOCKED_APPS_STORAGE_KEY, JSON.stringify(next));
            return { blockedApps: next };
        }),

    incrementZenInterruption: () =>
        set((state) => ({ zenInterruptions: state.zenInterruptions + 1 })),

    setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
    },
}));
