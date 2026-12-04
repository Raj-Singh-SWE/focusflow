export interface AuthUser {
    id: string;
    name: string;
    email: string;
    picture?: string;
    provider: 'google' | 'demo';
}

export const AUTH_STORAGE_KEY = 'focusflow_auth_user';

export function getGoogleClientId(): string {
    return (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';
}

export function loadSavedUser(): AuthUser | null {
    try {
        const raw = localStorage.getItem(AUTH_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<AuthUser>;
        if (!parsed.name || !parsed.email || !parsed.id) return null;
        return {
            id: parsed.id,
            name: parsed.name,
            email: parsed.email,
            picture: parsed.picture,
            provider: parsed.provider === 'google' ? 'google' : 'demo',
        };
    } catch {
        return null;
    }
}

export function decodeGoogleJwt(credential: string): AuthUser | null {
    try {
        const parts = credential.split('.');
        if (parts.length < 2) return null;
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
        const json = decodeURIComponent(
            atob(padded)
                .split('')
                .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
                .join('')
        );
        const payload = JSON.parse(json) as {
            sub?: string;
            name?: string;
            email?: string;
            picture?: string;
        };
        if (!payload.sub || !payload.email) return null;
        return {
            id: payload.sub,
            name: payload.name || payload.email.split('@')[0],
            email: payload.email,
            picture: payload.picture,
            provider: 'google',
        };
    } catch {
        return null;
    }
}
