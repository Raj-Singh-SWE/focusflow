export type ThemeId = 'indigo' | 'emerald' | 'cyan' | 'amber' | 'rose';

export interface StudioTheme {
    id: ThemeId;
    label: string;
    swatch: string;
    vars: {
        brand50: string;
        brand400: string;
        brand500: string;
        brand600: string;
        brand900: string;
        darkBg: string;
    };
}

export const STUDIO_THEMES: StudioTheme[] = [
    {
        id: 'indigo',
        label: 'Indigo Studio',
        swatch: '#6366f1',
        vars: {
            brand50: '#eef2ff',
            brand400: '#818cf8',
            brand500: '#6366f1',
            brand600: '#4f46e5',
            brand900: '#1e1b4b',
            darkBg: '#090d16',
        },
    },
    {
        id: 'emerald',
        label: 'Emerald Focus',
        swatch: '#10b981',
        vars: {
            brand50: '#ecfdf5',
            brand400: '#34d399',
            brand500: '#10b981',
            brand600: '#059669',
            brand900: '#064e3b',
            darkBg: '#06110e',
        },
    },
    {
        id: 'cyan',
        label: 'Ocean Cyan',
        swatch: '#06b6d4',
        vars: {
            brand50: '#ecfeff',
            brand400: '#22d3ee',
            brand500: '#06b6d4',
            brand600: '#0891b2',
            brand900: '#164e63',
            darkBg: '#061016',
        },
    },
    {
        id: 'amber',
        label: 'Amber Sunset',
        swatch: '#f59e0b',
        vars: {
            brand50: '#fffbeb',
            brand400: '#fbbf24',
            brand500: '#f59e0b',
            brand600: '#d97706',
            brand900: '#78350f',
            darkBg: '#120d06',
        },
    },
    {
        id: 'rose',
        label: 'Rose Cyber',
        swatch: '#f43f5e',
        vars: {
            brand50: '#fff1f2',
            brand400: '#fb7185',
            brand500: '#f43f5e',
            brand600: '#e11d48',
            brand900: '#881337',
            darkBg: '#12080d',
        },
    },
];

const THEME_STORAGE_KEY = 'focusflow_theme';

export function loadSavedTheme(): ThemeId {
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
        if (saved && STUDIO_THEMES.some((t) => t.id === saved)) {
            return saved;
        }
    } catch {
        // Ignore storage errors
    }
    return 'indigo';
}

export function applyTheme(themeId: ThemeId): void {
    const theme = STUDIO_THEMES.find((t) => t.id === themeId) ?? STUDIO_THEMES[0];
    const root = document.documentElement;
    root.style.setProperty('--color-brand-50', theme.vars.brand50);
    root.style.setProperty('--color-brand-400', theme.vars.brand400);
    root.style.setProperty('--color-brand-500', theme.vars.brand500);
    root.style.setProperty('--color-brand-600', theme.vars.brand600);
    root.style.setProperty('--color-brand-900', theme.vars.brand900);
    root.style.setProperty('--color-dark-bg', theme.vars.darkBg);
    try {
        localStorage.setItem(THEME_STORAGE_KEY, theme.id);
    } catch {
        // Ignore storage errors
    }
}
