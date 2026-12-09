import { useState, useEffect } from 'react';
import { useLogin, useRegister } from '../hooks/useAuth.js';
import { BrandLogo } from './BrandLogo.jsx';
import { parseQuickEntry } from '../utils/parseQuickEntry.js';
import { formatMinorUnits } from '../utils/currency.js';

const SAMPLE_PROMPTS = [
    '-450 Blue Tokai Coffee #dining @today 14:30',
    '+85000 Monthly Salary #salary @yesterday 09:00',
    '-18000 Apartment Rent #rent @2026-12-01',
];

export function AuthCard({ onEnterDemo }) {
    const [mode, setMode] = useState('register');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [previewInput, setPreviewInput] = useState(SAMPLE_PROMPTS[0]);
    const [mobileAuthOpen, setMobileAuthOpen] = useState(false);
    const [slowWake, setSlowWake] = useState(false);

    const loginMutation = useLogin();
    const registerMutation = useRegister();

    const activeMutation = mode === 'register' ? registerMutation : loginMutation;
    const parsedPreview = parseQuickEntry(previewInput);

    useEffect(() => {
        if (!mobileAuthOpen) return;
        function handleKeyDown(e) {
            if (e.key === 'Escape') setMobileAuthOpen(false);
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [mobileAuthOpen]);

    // Silently pre-warm Render free-tier backend while visitor reads the page
    useEffect(() => {
        fetch('/api/health').catch(() => {});
    }, []);

    // Show a reassuring status if auth takes > 3s (cold-start boot)
    useEffect(() => {
        if (!activeMutation.isPending) {
            setSlowWake(false);
            return;
        }
        const timer = setTimeout(() => setSlowWake(true), 3000);
        return () => clearTimeout(timer);
    }, [activeMutation.isPending]);

    function openMobileAuth(targetMode) {
        setMode(targetMode);
        setMobileAuthOpen(true);
    }

    function handleSubmit(e) {
        e.preventDefault();
        if (mode === 'register') {
            registerMutation.mutate({ name, email, password });
        } else {
            loginMutation.mutate({ email, password });
        }
    }

    // Shared Auth Card JSX (rendered inline on desktop, inside blurred modal on mobile)
    const authCardContent = (
        <div className="w-full max-w-sm bg-surface border border-line rounded-lg p-6 shadow-sm relative">
            {/* Close button (mobile modal only) */}
            {mobileAuthOpen && (
                <button
                    type="button"
                    onClick={() => setMobileAuthOpen(false)}
                    aria-label="Close authentication modal"
                    className="lg:hidden absolute top-4 right-4 text-xs text-muted hover:text-ink px-1.5 py-0.5 rounded hover:bg-subtle cursor-pointer"
                >
                    ✕
                </button>
            )}

            <div className="flex items-center gap-2 font-semibold text-sm mb-1">
                <BrandLogo />
                <span>MoneySlate</span>
            </div>
            <p className="text-xs text-muted mb-5">
                Minimalist keyboard-first cashflow ledger.
            </p>

            {/* Sliding Apple-style segmented pill */}
            <div className="relative grid grid-cols-2 bg-subtle p-1 rounded-md border border-line mb-5">
                <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded bg-surface shadow-xs transition-transform duration-200 ease-apple ${
                        mode === 'login' ? 'translate-x-full' : 'translate-x-0'
                    }`}
                />
                <button
                    type="button"
                    onClick={() => setMode('register')}
                    className={`relative z-10 py-1.5 text-xs font-medium rounded transition-colors duration-200 cursor-pointer ${
                        mode === 'register' ? 'text-ink' : 'text-muted hover:text-ink'
                    }`}
                >
                    Create Slate
                </button>
                <button
                    type="button"
                    onClick={() => setMode('login')}
                    className={`relative z-10 py-1.5 text-xs font-medium rounded transition-colors duration-200 cursor-pointer ${
                        mode === 'login' ? 'text-ink' : 'text-muted hover:text-ink'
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
                            className="w-full px-3 py-2 text-xs border border-line rounded bg-canvas outline-none focus:border-ink transition-colors"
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
                        className="w-full px-3 py-2 text-xs font-mono border border-line rounded bg-canvas outline-none focus:border-ink transition-colors"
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
                            className="w-full pl-3 pr-9 py-2 text-xs font-mono border border-line rounded bg-canvas outline-none focus:border-ink transition-colors"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            title={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 text-muted hover:text-ink cursor-pointer p-0.5"
                        >
                            {showPassword ? (
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                                    <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                            ) : (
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
                    className="w-full py-2.5 rounded bg-ink text-canvas text-xs font-medium hover:opacity-90 active:scale-[0.98] disabled:opacity-40 transition-all duration-150 ease-apple cursor-pointer"
                >
                    {activeMutation.isPending
                        ? slowWake
                            ? 'Waking up server...'
                            : 'Please wait...'
                        : mode === 'register'
                            ? 'Create Account'
                            : 'Enter Slate'}
                </button>
            </form>
        </div>
    );

    return (
        <div className="min-h-screen flex flex-col">
            {/* Mobile Top Navbar (< 1024px) */}
            <header className="lg:hidden sticky top-0 z-30 bg-canvas/90 backdrop-blur-sm border-b border-line px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-sm tracking-tight">
                    <BrandLogo />
                    <span>MoneySlate</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => openMobileAuth('login')}
                        className="px-2.5 py-1.5 rounded border border-line bg-surface text-xs font-medium hover:bg-subtle cursor-pointer"
                    >
                        Sign In
                    </button>
                    <button
                        type="button"
                        onClick={() => openMobileAuth('register')}
                        className="px-2.5 py-1.5 rounded bg-ink text-canvas text-xs font-medium hover:opacity-90 cursor-pointer"
                    >
                        Create Slate
                    </button>
                </div>
            </header>

            {/* Main Split-Screen Container */}
            <main className="flex-1 flex items-center justify-center px-4 py-8 lg:py-10">
                <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center animate-slate-enter">
                    {/* Left Column: Pitch + Interactive / Syntax Preview + Guest Demo */}
                    <div className="space-y-6">
                        <div>
                            <div className="hidden lg:flex items-center gap-2.5 font-semibold text-base tracking-tight mb-3">
                                <BrandLogo />
                                <span>MoneySlate</span>
                                <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-line bg-subtle text-muted">
                                    v1.0
                                </span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-snug">
                                Personal finance at the speed of a command line.
                            </h1>
                            <p className="text-sm text-muted mt-2.5 leading-relaxed">
                                Press{' '}
                                <kbd className="font-mono px-1.5 py-0.5 text-xs border border-line rounded bg-subtle">
                                    /
                                </kbd>
                                , log expenses in natural shorthand with{' '}
                                <span className="font-mono text-ink">0ms</span> optimistic UI,
                                exact integer minor-unit math, and privacy-first BYOK Gemini audits.
                            </p>
                        </div>

                        {/* Interactive Live Parser Preview */}
                        <div className="p-4 rounded-lg border border-line bg-surface space-y-3">
                            <div className="flex items-center justify-between text-xs text-muted">
                                <span className="font-semibold uppercase tracking-wider">
                                    Try the / Shorthand Parser
                                </span>
                                <span className="font-mono">Live</span>
                            </div>

                            <input
                                type="text"
                                value={previewInput}
                                onChange={(e) => setPreviewInput(e.target.value)}
                                className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-line rounded bg-canvas outline-none focus:border-ink transition-colors"
                            />

                            <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums px-2.5 py-1.5 rounded bg-subtle border border-line">
                                <span className={parsedPreview.type === 'income' ? 'text-positive' : 'text-negative'}>
                                    {parsedPreview.type === 'income' ? '+Inflow' : '-Expense'}
                                </span>
                                <span>· {formatMinorUnits(parsedPreview.amountMinor, 'INR')}</span>
                                <span>· {parsedPreview.title}</span>
                                <span>· #{parsedPreview.category}</span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                {SAMPLE_PROMPTS.map((sample) => (
                                    <button
                                        key={sample}
                                        type="button"
                                        onClick={() => setPreviewInput(sample)}
                                        className="text-[11px] font-mono px-2 py-1 rounded border border-line bg-canvas hover:bg-subtle text-muted hover:text-ink cursor-pointer truncate max-w-full"
                                    >
                                        {sample.split(' ').slice(0, 3).join(' ')}...
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Guest Demo CTA */}
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={onEnterDemo}
                                className="w-full sm:w-auto px-4 py-2.5 rounded border border-line bg-surface hover:bg-subtle active:scale-[0.98] transition-all duration-150 ease-apple text-xs font-medium cursor-pointer"
                            >
                                Try Interactive Guest Demo →
                            </button>
                            <span className="text-xs text-muted">
                                Pre-loaded ledger · 100% client-side · No sign-up required
                            </span>
                        </div>
                    </div>

                    {/* Right Column: Inline Auth Card (Desktop only >= 1024px) */}
                    <div className="hidden lg:flex lg:justify-end">
                        {authCardContent}
                    </div>
                </div>
            </main>

            {/* Mobile Blurred-Backdrop Auth Modal (< 1024px) */}
            {mobileAuthOpen && (
                <div
                    onClick={() => setMobileAuthOpen(false)}
                    className="lg:hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-sm animate-slate-enter"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-sm"
                    >
                        {authCardContent}
                    </div>
                </div>
            )}
        </div>
    );
}