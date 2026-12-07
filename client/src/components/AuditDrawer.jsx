import { useState, useEffect } from 'react';
import { useAnalytics } from '../hooks/useTransactions.js';
import { generateSlateAudit } from '../utils/geminiAudit.js';

const STORAGE_KEY = 'moneyslate_gemini_key';

const HORIZONS = [
    { code: '7D', label: 'Weekly' },
    { code: '1M', label: 'Monthly' },
    { code: '3M', label: 'Quarterly' },
    { code: '1Y', label: 'Yearly' },
];

export function AuditDrawer({ isOpen, onClose, user }) {
    const [apiKey, setApiKey] = useState(
        () => localStorage.getItem(STORAGE_KEY) || ''
    );
    const [period, setPeriod] = useState('1M');
    const [auditResult, setAuditResult] = useState(null);
    const [error, setError] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    const { data } = useAnalytics(period);

    useEffect(() => {
        if (!isOpen) return;
        function handleKeyDown(e) {
            if (e.key === 'Escape') onClose();
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const currencyCode = user?.preferences?.currencyCode || 'INR';
    const monthlyTargetMinor = user?.preferences?.monthlyTargetMinor || 4500000;
    const activeHorizon =
        HORIZONS.find((h) => h.code === period)?.label || 'Monthly';

    function handleKeyChange(e) {
        const value = e.target.value;
        setApiKey(value);
        if (value.trim()) {
            localStorage.setItem(STORAGE_KEY, value.trim());
        } else {
            localStorage.removeItem(STORAGE_KEY);
        }
    }

    async function handleRunAudit() {
        setError('');
        setIsGenerating(true);

        try {
            const result = await generateSlateAudit({
                apiKey,
                periodLabel: activeHorizon,
                currencyCode,
                summary: data?.summary || {
                    inflowMinor: 0,
                    outflowMinor: 0,
                    netMinor: 0,
                },
                byCategory: data?.byCategory || [],
                monthlyTargetMinor,
            });
            setAuditResult(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsGenerating(false);
        }
    }

    return (
        <div onClick={onClose} className="fixed inset-0 bg-black/40 z-50 flex justify-end">
            <aside onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-surface border-l border-line h-full p-6 flex flex-col justify-between overflow-y-auto">
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                                On-Demand Reflection
                            </span>
                            <h2 className="text-base font-semibold">BYOK Gemini Slate Audit</h2>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-2.5 py-1 text-xs border border-line rounded bg-surface hover:bg-subtle cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    <p className="text-xs text-muted mb-5 leading-relaxed">
                        Your Gemini API key stays strictly in your browser&apos;s localStorage.
                        Only aggregated category totals are sent—never raw transaction titles.
                    </p>

                    {/* BYOK API Key Input */}
                    <div className="mb-4">
                        <div className="flex items-center justify-between mb-1.5">
                            <label htmlFor="gemini-key" className="text-xs font-medium">
                                Gemini API Key (Free Tier)
                            </label>
                            {apiKey && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setApiKey('');
                                        localStorage.removeItem(STORAGE_KEY);
                                    }}
                                    className="text-xs text-muted hover:text-negative cursor-pointer"
                                >
                                    Clear Saved Key
                                </button>
                            )}
                        </div>
                        <input
                            id="gemini-key"
                            type="password"
                            value={apiKey}
                            onChange={handleKeyChange}
                            placeholder="AQ.Ab8..."
                            className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-line rounded bg-canvas outline-none focus:border-ink"
                        />
                    </div>

                    {/* Horizon Selector (Weekly / Monthly / Quarterly / Yearly) */}
                    <div className="mb-4">
                        <span className="block text-xs font-medium mb-1.5">Audit Horizon</span>
                        <div className="grid grid-cols-4 gap-1 bg-subtle p-1 rounded-md border border-line">
                            {HORIZONS.map((h) => (
                                <button
                                    key={h.code}
                                    type="button"
                                    onClick={() => setPeriod(h.code)}
                                    className={`py-1.5 text-xs font-medium rounded cursor-pointer ${period === h.code
                                            ? 'bg-surface text-ink shadow-xs'
                                            : 'text-muted hover:text-ink'
                                        }`}
                                >
                                    {h.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleRunAudit}
                        disabled={isGenerating || !apiKey.trim()}
                        className="w-full py-2.5 px-4 rounded bg-ink text-canvas text-xs font-medium hover:opacity-90 disabled:opacity-40 cursor-pointer"
                    >
                        {isGenerating
                            ? 'Auditing Ledger...'
                            : `Generate ${activeHorizon} Slate Audit`}
                    </button>

                    {/* Error Banner */}
                    {error && (
                        <div className="mt-4 p-3 rounded border border-negative text-negative text-xs font-mono tabular-nums">
                            {error}
                        </div>
                    )}

                    {/* Structured 3-Card Output */}
                    {auditResult && (
                        <div className="mt-5 space-y-3">
                            <div className="p-3.5 rounded border border-line bg-subtle">
                                <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                                    1. Period Headline
                                </div>
                                <p className="text-xs leading-relaxed">{auditResult.headline}</p>
                            </div>

                            <div className="p-3.5 rounded border border-line bg-subtle">
                                <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                                    2. Top Category Leak
                                </div>
                                <p className="text-xs leading-relaxed">{auditResult.topLeak}</p>
                            </div>

                            <div className="p-3.5 rounded border border-line bg-subtle">
                                <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                                    3. Recommended Next Action
                                </div>
                                <p className="text-xs leading-relaxed font-medium">
                                    {auditResult.nextAction}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="pt-4 border-t border-line text-xs font-mono tabular-nums text-muted">
                    Model: gemini-3.5-flash-lite · Client-Side BYOK · Zero PII
                </div>
            </aside>
        </div>
    );
}