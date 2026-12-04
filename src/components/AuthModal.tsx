import React, { useEffect, useRef, useState } from 'react';
import { X, ShieldCheck, AlertCircle } from 'lucide-react';
import { decodeGoogleJwt, getGoogleClientId } from '@/core/auth';
import { useStudioStore } from '@/core/store';

interface GoogleAccountsId {
    initialize: (config: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
    }) => void;
    renderButton: (
        parent: HTMLElement,
        options: { theme?: string; size?: string; width?: number; text?: string; shape?: string }
    ) => void;
}

export const AuthModal: React.FC = () => {
    const authModalOpen = useStudioStore((s) => s.authModalOpen);
    const setAuthModalOpen = useStudioStore((s) => s.setAuthModalOpen);
    const signInUser = useStudioStore((s) => s.signInUser);
    const showToast = useStudioStore((s) => s.showToast);

    const googleBtnRef = useRef<HTMLDivElement | null>(null);
    const [gisError, setGisError] = useState<string | null>(null);

    const clientId = getGoogleClientId();

    useEffect(() => {
        if (!authModalOpen || !clientId) return;

        let cancelled = false;

        const renderGoogleButton = () => {
            const gsi = (window as unknown as { google?: { accounts?: { id?: GoogleAccountsId } } })
                .google?.accounts?.id;
            if (!gsi || !googleBtnRef.current || cancelled) return;

            googleBtnRef.current.innerHTML = '';
            gsi.initialize({
                client_id: clientId,
                callback: (response) => {
                    if (!response.credential) {
                        showToast('Sign-In Failed', 'No credential returned from Google.');
                        return;
                    }
                    const parsed = decodeGoogleJwt(response.credential);
                    if (!parsed) {
                        showToast('Sign-In Failed', 'Could not verify Google token payload.');
                        return;
                    }
                    signInUser(parsed);
                },
            });

            gsi.renderButton(googleBtnRef.current, {
                theme: 'filled_black',
                size: 'large',
                width: 320,
                text: 'continue_with',
                shape: 'pill',
            });
        };

        const existingScript = document.querySelector<HTMLScriptElement>(
            'script[src="https://accounts.google.com/gsi/client"]'
        );

        if (existingScript) {
            renderGoogleButton();
        } else {
            const script = document.createElement('script');
            script.src = 'https://accounts.google.com/gsi/client';
            script.async = true;
            script.defer = true;
            script.onload = () => renderGoogleButton();
            script.onerror = () => {
                if (!cancelled) {
                    setGisError('Could not load Google Sign-In script (check internet connection).');
                }
            };
            document.head.appendChild(script);
        }

        return () => {
            cancelled = true;
        };
    }, [authModalOpen, clientId, signInUser, showToast]);

    if (!authModalOpen) return null;

    const handleDemoGoogleSignIn = () => {
        signInUser({
            id: 'demo-google-user',
            name: 'FocusFlow User',
            email: 'focusflow.studio@gmail.com',
            provider: 'demo',
        });
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
            <div className="glass-card w-full max-w-md rounded-3xl border border-slate-700/80 p-6 space-y-5 shadow-2xl relative">
                <button
                    type="button"
                    aria-label="Close sign in dialog"
                    onClick={() => setAuthModalOpen(false)}
                    className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/70 transition cursor-pointer"
                >
                    <X className="w-4 h-4" />
                </button>

                <div className="space-y-1.5">
                    <h2 id="auth-modal-title" className="text-lg font-bold text-white">
                        Sign in to FocusFlow
                    </h2>
                    <p className="text-xs text-slate-400">
                        Connect your Google account while keeping all tasks and sessions stored locally in IndexedDB.
                    </p>
                </div>

                {clientId ? (
                    <div className="space-y-3">
                        <div ref={googleBtnRef} className="flex justify-center min-h-[44px]" />
                        {gisError && (
                            <p className="text-xs text-amber-400 flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{gisError}</span>
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 space-y-1.5">
                            <p className="font-semibold text-brand-400">Google OAuth Client ID not configured</p>
                            <p className="text-slate-400 leading-relaxed">
                                Add <code className="text-slate-200 font-mono">VITE_GOOGLE_CLIENT_ID</code> to a{' '}
                                <code className="text-slate-200 font-mono">.env</code> file to enable live Google Sign-In,
                                or continue with a local demo Google profile below.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={handleDemoGoogleSignIn}
                            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm flex items-center justify-center gap-3 transition shadow-lg cursor-pointer"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                                <path
                                    fill="#4285F4"
                                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                                />
                                <path
                                    fill="#34A853"
                                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                                />
                                <path
                                    fill="#FBBC05"
                                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                                />
                                <path
                                    fill="#EA4335"
                                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                                />
                            </svg>
                            <span>Continue with Demo Google Account</span>
                        </button>
                    </div>
                )}

                <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Offline-first: works even without an internet connection.</span>
                </div>
            </div>
        </div>
    );
};
