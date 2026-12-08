import { useState, useRef, useEffect } from 'react';
import { parseQuickEntry, getActiveHashtagQuery } from '../utils/parseQuickEntry.js';
import { formatMinorUnits } from '../utils/currency.js';
import { useCreateTransaction } from '../hooks/useTransactions.js';

export function QuickEntryBar({ userTags = [], currencyCode = 'INR' }) {
    const [input, setInput] = useState('');
    const [showCheatsheet, setShowCheatsheet] = useState(false);
    const [fallbackType, setFallbackType] = useState('expense');
    const [fallbackCategory, setFallbackCategory] = useState('dining');
    const [fallbackTime, setFallbackTime] = useState('14:30');

    const inputRef = useRef(null);
    const createTx = useCreateTransaction();

    useEffect(() => {
        function handleKeyDown(e) {
            const tag = document.activeElement?.tagName;
            if (e.key === '/' && tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') {
                e.preventDefault();
                inputRef.current?.focus();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const parsed = parseQuickEntry(input, {
        type: fallbackType,
        category: fallbackCategory,
        time: fallbackTime,
    });

    const activeTagQuery = getActiveHashtagQuery(input);
    const matchingTags =
        activeTagQuery !== null
            ? userTags.filter((t) => t.slug.includes(activeTagQuery))
            : [];

    function handleSelectTag(slug) {
        setInput((prev) => prev.replace(/#([a-zA-Z0-9_-]*)$/, `#${slug} `));
        inputRef.current?.focus();
    }

    function handleSubmit(e) {
        e.preventDefault();
        if (!parsed.isValid) {
            inputRef.current?.focus();
            return;
        }

        createTx.mutate({
            type: parsed.type,
            amountMinor: parsed.amountMinor,
            title: parsed.title,
            category: parsed.category,
            occurredAt: parsed.occurredAt,
        });

        setInput('');
    }

    return (
        <section className="mb-7 relative">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Quick Entry: The Slate Bar
                </span>
                <div className="flex items-center gap-3 text-xs text-muted">
                    <span className="hidden sm:inline">
                        Focus{' '}
                        <kbd className="font-mono tabular-nums px-1.5 py-0.5 border border-line rounded bg-subtle">
                            /
                        </kbd>
                    </span>
                    <button
                        type="button"
                        onClick={() => setShowCheatsheet((prev) => !prev)}
                        className="px-2 py-0.5 border border-line rounded bg-surface text-ink hover:bg-subtle cursor-pointer"
                    >
                        ? Syntax &amp; Tag Guide
                    </button>
                </div>
            </div>

            <form
                onSubmit={handleSubmit}
                className="flex border border-line focus-within:border-ink focus-within:ring-2 focus-within:ring-ink/10 rounded-md bg-surface overflow-hidden transition-all duration-200 ease-apple"
            >
                <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Try: -450 Blue Tokai Coffee #dining @today 14:30  (or type # for tags)"
                    className="flex-1 min-w-0 px-3 sm:px-3.5 py-3 bg-transparent text-base sm:text-sm font-mono tabular-nums outline-none"
                />
                <button
                    type="submit"
                    disabled={!parsed.isValid}
                    className="px-3 sm:px-4 shrink-0 border-l border-line bg-subtle font-mono tabular-nums text-xs font-medium hover:opacity-80 active:scale-[0.97] disabled:opacity-40 transition-all duration-150 ease-apple cursor-pointer"
                >
                    Log [↵]
                </button>
            </form> 

            {matchingTags.length > 0 && (
                <div className="absolute left-0 top-18 w-full sm:w-72 bg-surface border border-line rounded-md shadow-lg z-30 p-1.5">
                    {matchingTags.map((t) => (
                        <button
                            key={t.slug}
                            type="button"
                            onClick={() => handleSelectTag(t.slug)}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded hover:bg-subtle text-left cursor-pointer"
                        >
                            <span className="font-mono tabular-nums font-semibold">#{t.slug}</span>
                            <span className="text-muted truncate ml-2">{t.label}</span>
                        </button>
                    ))}
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 mt-2 px-2.5 py-1.5 rounded bg-subtle border border-line text-xs">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                    <span className="text-muted">Live:</span>
                    <span className={parsed.type === 'income' ? 'text-positive' : 'text-negative'}>
                        {parsed.type === 'income' ? '+Inflow' : '-Expense'}
                    </span>
                    <span>· {formatMinorUnits(parsed.amountMinor, currencyCode)}</span>
                    <span>· #{parsed.category}</span>
                    <span className="text-muted">
                        · @{parsed.previewDateStr} {parsed.previewTimeStr}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <select
                        value={fallbackType}
                        onChange={(e) => setFallbackType(e.target.value)}
                        className="px-2 py-0.5 rounded border border-line bg-surface text-xs"
                    >
                        <option value="expense">- Expense</option>
                        <option value="income">+ Inflow</option>
                    </select>
                    <select
                        value={fallbackCategory}
                        onChange={(e) => setFallbackCategory(e.target.value)}
                        className="px-2 py-0.5 rounded border border-line bg-surface text-xs font-mono tabular-nums"
                    >
                        {userTags.map((t) => (
                            <option key={t.slug} value={t.slug}>
                                #{t.slug}
                            </option>
                        ))}
                    </select>
                    <input
                        type="time"
                        value={fallbackTime}
                        onChange={(e) => setFallbackTime(e.target.value)}
                        className="px-1.5 py-0.5 rounded border border-line bg-surface text-xs font-mono tabular-nums"
                    />
                </div>
            </div>

            {showCheatsheet && (
                <div className="mt-2.5 p-3.5 rounded-md border border-line bg-surface grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                        <code className="font-mono tabular-nums bg-subtle px-1.5 py-0.5 rounded">-450</code> or{' '}
                        <code className="font-mono tabular-nums bg-subtle px-1.5 py-0.5 rounded">+85000</code>
                        <p className="text-muted mt-1">Prefix - for Expense or + for Inflow.</p>
                    </div>
                    <div>
                        <code className="font-mono tabular-nums bg-subtle px-1.5 py-0.5 rounded">#dining</code>
                        <p className="text-muted mt-1">Type # to open tag autocomplete. New tags auto-save.</p>
                    </div>
                    <div>
                        <code className="font-mono tabular-nums bg-subtle px-1.5 py-0.5 rounded">@14:30</code> or{' '}
                        <code className="font-mono tabular-nums bg-subtle px-1.5 py-0.5 rounded">9:15am</code>
                        <p className="text-muted mt-1">Optional exact time. Defaults to current HH:mm.</p>
                    </div>
                    <div>
                        <code className="font-mono tabular-nums bg-subtle px-1.5 py-0.5 rounded">@yesterday</code>
                        <p className="text-muted mt-1">Supports @today, @yesterday, or @YYYY-MM-DD.</p>
                    </div>
                </div>
            )}
        </section>
    );
} 