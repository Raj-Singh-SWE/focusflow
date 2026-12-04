import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, AlertCircle } from 'lucide-react';
import { decodeGoogleJwt, getGoogleClientId } from '@/core/auth';
import { useStudioStore } from '@/core/store';
import { FocusFlowLogo } from '@/components/FocusFlowLogo';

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

export const LoginPage: React.FC = () => {
    const signInUser = useStudioStore((s) => s.signInUser);
    const showToast = useStudioStore((s) => s.showToast);

    const googleBtnRef = useRef<HTMLDivElement | null>(null);
    const nameInputRef = useRef<HTMLInputElement | null>(null);
    const [gisError, setGisError] = useState<string | null>(null);
    const [nameInput, setNameInput] = useState('');
    const [nameError, setNameError] = useState<string | null>(null);

    const trimmedName = nameInput.trim();
    const nameRef = useRef(trimmedName);
    useEffect(() => {
        nameRef.current = trimmedName;
    }, [trimmedName]);

    const clientId = getGoogleClientId();

    useEffect(() => {
        if (!clientId || !trimmedName) return;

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
                    signInUser({
                        ...parsed,
                        name: nameRef.current || parsed.name,
                    });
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
    }, [clientId, trimmedName, signInUser, showToast]);

    const handleRequireName = () => {
        if (!trimmedName) {
            setNameError('Please enter your name before signing in.');
            nameInputRef.current?.focus();
            return false;
        }
        setNameError(null);
        return true;
    };

    const handleDemoGoogleSignIn = () => {
        if (!handleRequireName()) return;
        signInUser({
            id: 'demo-google-user',
            name: trimmedName,
            email: 'focusflow.studio@gmail.com',
            provider: 'demo',
        });
    };

    return (
        <div className="min-h-screen bg-dark-bg text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
            {/* Ambient Background Glow */}
            <div className="absolute w-96 h-96 rounded-full bg-brand-600/15 blur-3xl glow-effect pointer-events-none" />

            <div className="glass-card w-full max-w-md rounded-3xl border border-slate-800 p-8 space-y-6 shadow-2xl relative z-10">
                {/* Brand Header */}
                <div className="flex flex-col items-center text-center space-y-3">
                    <FocusFlowLogo size="lg" />
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-white">
                            FocusFlow{' '}
                            <span className="text-xs text-brand-400 font-mono px-1.5 py-0.5 rounded bg-brand-900/60 border border-brand-500/30">
                                v2.0
                            </span>
                        </h1>
                        <p className="text-xs text-slate-400 mt-1">
                            Offline-First Productivity Studio
                        </p>
                    </div>
                </div>

                {/* Compulsory Name + Google Login */}
                <div className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="login-name" className="block text-xs font-medium text-slate-300">
                            Your Name <span className="text-rose-400">*</span>
                        </label>
                        <input
                            ref={nameInputRef}
                            id="login-name"
                            type="text"
                            required
                            placeholder="Enter your full name"
                            value={nameInput}
                            onChange={(e) => {
                                setNameInput(e.target.value);
                                if (nameError && e.target.value.trim()) {
                                    setNameError(null);
                                }
                            }}
                            className={`w-full bg-slate-900/90 border rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition ${
                                nameError
                                    ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500'
                                    : 'border-slate-700/80 focus:border-brand-500 focus:ring-brand-500'
                            }`}
                        />
                        {nameError && (
                            <p className="text-[11px] text-rose-400">{nameError}</p>
                        )}
                    </div>

                    {clientId ? (
                        <div className="space-y-3">
                            {trimmedName ? (
                                <div ref={googleBtnRef} className="flex justify-center min-h-[44px]" />
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleRequireName}
                                    className="w-full py-3 px-4 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-400 font-semibold text-sm flex items-center justify-center gap-3 cursor-pointer hover:border-slate-600 transition"
                                >
                                    <span>Enter your name to continue with Google</span>
                                </button>
                            )}
                            {gisError && (
                                <p className="text-xs text-amber-400 flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <span>{gisError}</span>
                                </p>
                            )}
                        </div>
                    ) : (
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
                            <span>Continue with Google</span>
                        </button>
                    )}
                </div>

                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>All tasks &amp; focus sessions stay in local IndexedDB.</span>
                </div>
            </div>
        </div>
    );
};
