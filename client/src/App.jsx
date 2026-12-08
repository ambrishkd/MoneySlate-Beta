import { useQueryClient } from '@tanstack/react-query';
import { enterDemoMode } from './utils/demoStore.js';
import { useState, useEffect } from 'react';
import { useMe, useLogout } from './hooks/useAuth.js';
import { SlateView } from './components/SlateView.jsx';
import { AnalyticsView } from './components/AnalyticsView.jsx';
import { AuditDrawer } from './components/AuditDrawer.jsx';
import { SetupModal } from './components/SetupModal.jsx';
import { AuthCard } from './components/AuthCard.jsx';
import { BrandLogo } from './components/BrandLogo.jsx';

export default function App() {
    const [activeView, setActiveView] = useState('slate');
    const [isAuditOpen, setIsAuditOpen] = useState(false);
    const [isSetupOpen, setIsSetupOpen] = useState(false);
    const [theme, setTheme] = useState('light');

    const { data, isLoading } = useMe();
    const logout = useLogout();
    const queryClient = useQueryClient();

    function handleEnterDemo() {
        enterDemoMode();
        queryClient.invalidateQueries({ queryKey: ['me'] });
    }
    const user = data?.user;

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
    }, [theme]);

    // 1. Show a clean loading state while checking if the HTTP-Only cookie exists
    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center text-xs font-mono text-muted">
                Loading MoneySlate...
            </div>
        );
    }

    // 2. If not logged in, show the Minimalist Login / Register Card
    if (!user) {
        return <AuthCard onEnterDemo={handleEnterDemo} />;
    }

    // 3. If logged in for the very first time, auto-open the Setup Modal
    const showSetupModal = isSetupOpen || !user.isOnboarded;
    const currencySymbol = user?.preferences?.currencySymbol || '₹';
    const currencyCode = user?.preferences?.currencyCode || 'INR';

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-16">
            {user.isDemo && (
                <div className="mt-3 px-3 py-2 rounded-md border border-line bg-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-muted">
                        <strong className="text-ink font-medium">Guest Demo Mode</strong> — changes stay in memory and reset on exit.
                    </span>
                    <button
                        type="button"
                        onClick={() => logout.mutate()}
                        className="font-medium text-ink underline underline-offset-2 cursor-pointer"
                    >
                        Create Free Slate →
                    </button>
                </div> 
            )}
            <header className="flex flex-wrap items-center justify-between gap-3 py-3 sm:py-4 border-b border-line mb-5 sm:mb-7">
                <div className="flex items-center gap-2.5 font-semibold text-sm tracking-tight">
                    <BrandLogo />
                    <span>MoneySlate</span>
                </div>

                <nav className="relative grid grid-cols-2 bg-subtle p-1 rounded-md border border-line w-full sm:w-64 order-3 sm:order-0">
                    {/* Sliding Apple-style pill */}
                    <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded bg-surface shadow-xs transition-transform duration-200 ease-apple ${
                            activeView === 'analytics' ? 'translate-x-full' : 'translate-x-0'
                        }`}
                    />
                    <button
                        type="button"
                        onClick={() => setActiveView('slate')}
                        className={`relative z-10 px-3 py-1 text-xs font-medium rounded transition-colors duration-200 cursor-pointer ${
                            activeView === 'slate' ? 'text-ink' : 'text-muted hover:text-ink'
                        }`}
                    >
                        The Slate
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveView('analytics')}
                        className={`relative z-10 px-3 py-1 text-xs font-medium rounded transition-colors duration-200 cursor-pointer ${
                            activeView === 'analytics' ? 'text-ink' : 'text-muted hover:text-ink'
                        }`}
                    >
                        Flow &amp; Rhythm
                    </button>
                </nav>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <button
                        type="button"
                        onClick={() => setIsAuditOpen(true)}
                        className="px-2.5 py-1.5 text-xs font-medium border border-line rounded bg-surface hover:bg-subtle cursor-pointer"
                    >
                        ✦ Slate Audit
                    </button>

                    <button
                        type="button"
                        onClick={() => setIsSetupOpen(true)}
                        className="px-2.5 py-1.5 text-xs font-mono tabular-nums border border-line rounded bg-surface hover:bg-subtle cursor-pointer"
                    >
                        {currencySymbol} {currencyCode}
                    </button>

                    <button
                        type="button"
                        onClick={() =>
                            setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
                        }
                        className="px-2.5 py-1.5 text-xs border border-line rounded bg-surface hover:bg-subtle cursor-pointer"
                    >
                        {theme === 'light' ? 'Dark Slate' : 'Light Slate'}
                    </button>

                    {/* Clean Log Out Button */}
                    <button
                        type="button"
                        onClick={() => logout.mutate()}
                        disabled={logout.isPending}
                        className="px-2.5 py-1.5 text-xs text-muted hover:text-negative border border-line rounded bg-surface hover:bg-subtle cursor-pointer"
                    >
                        Log Out
                    </button>
                </div>
            </header>
            
            <div key={activeView} className="animate-slate-enter">
                {activeView === 'slate' ? (
                    <SlateView user={user} />
                ) : (
                    <AnalyticsView user={user} />
                )}
            </div>

            <AuditDrawer
                isOpen={isAuditOpen}
                onClose={() => setIsAuditOpen(false)}
                user={user}
            />

            <SetupModal
                isOpen={Boolean(showSetupModal)}
                onClose={() => setIsSetupOpen(false)}
                user={user}
            />
        </div>
    );
}