import { useState } from 'react';
import { useLogin, useRegister } from '../hooks/useAuth.js';
import { BrandLogo } from './BrandLogo.jsx';

export function AuthCard() {
    const [mode, setMode] = useState('register');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const loginMutation = useLogin();
    const registerMutation = useRegister();

    const activeMutation = mode === 'register' ? registerMutation : loginMutation;

    function handleSubmit(e) {
        e.preventDefault();
        if (mode === 'register') {
            registerMutation.mutate({ name, email, password });
        } else {
            loginMutation.mutate({ email, password });
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center px-4">
            <div className="w-full max-w-sm bg-surface border border-line rounded-lg p-6">
                <div className="flex items-center gap-2 font-semibold text-sm mb-1">
                    <BrandLogo />
                    <span>MoneySlate</span>
                </div>
                <p className="text-xs text-muted mb-5">
                    Minimalist keyboard-first cashflow ledger.
                </p>

                <div className="grid grid-cols-2 gap-1 bg-subtle p-1 rounded-md border border-line mb-5">
                    <button
                        type="button"
                        onClick={() => setMode('register')}
                        className={`py-1.5 text-xs font-medium rounded cursor-pointer ${mode === 'register'
                                ? 'bg-surface text-ink shadow-xs'
                                : 'text-muted hover:text-ink'
                            }`}
                    >
                        Create Slate
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('login')}
                        className={`py-1.5 text-xs font-medium rounded cursor-pointer ${mode === 'login'
                                ? 'bg-surface text-ink shadow-xs'
                                : 'text-muted hover:text-ink'
                            }`}
                    >
                        Sign In
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5">
                    {mode === 'register' && (
                        <div>
                            <label htmlFor="auth-name" className="block text-xs font-medium mb-1">
                                Name
                            </label>
                            <input
                                id="auth-name"
                                type="text"
                                required
                                minLength={2}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Ambrish Dubey"
                                className="w-full px-3 py-2 text-xs border border-line rounded bg-canvas outline-none focus:border-ink"
                            />
                        </div>
                    )}

                    <div>
                        <label htmlFor="auth-email" className="block text-xs font-medium mb-1">
                            Email
                        </label>
                        <input
                            id="auth-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="ambrish@gmail.com"
                            className="w-full px-3 py-2 text-xs font-mono border border-line rounded bg-canvas outline-none focus:border-ink"
                        />
                    </div>

                    <div>
                        <label htmlFor="auth-pass" className="block text-xs font-medium mb-1">
                            Password
                        </label>
                        <div className="relative flex items-center">
                            <input
                                id="auth-pass"
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={8}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Minimum 8 characters"
                                className="w-full pl-3 pr-9 py-2 text-xs font-mono border border-line rounded bg-canvas outline-none focus:border-ink"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                title={showPassword ? 'Hide password' : 'Show password'}
                                className="absolute right-2.5 text-muted hover:text-ink cursor-pointer p-0.5"
                            >
                                {showPassword ? (
                                    /* Eye-Off SVG */
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                                        <line x1="1" y1="1" x2="23" y2="23" />
                                    </svg>
                                ) : (
                                    /* Eye SVG */
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    {activeMutation.isError && (
                        <div className="p-2.5 rounded border border-negative text-negative text-xs font-mono">
                            {activeMutation.error?.message}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={activeMutation.isPending}
                        className="w-full py-2.5 rounded bg-ink text-canvas text-xs font-medium hover:opacity-90 disabled:opacity-40 cursor-pointer"
                    >
                        {activeMutation.isPending
                            ? 'Please wait...'
                            : mode === 'register'
                                ? 'Create Account'
                                : 'Enter Slate'}
                    </button>
                </form>
            </div>
        </div>
    );
}