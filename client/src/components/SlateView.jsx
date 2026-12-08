import { useState } from 'react';
import { QuickEntryBar } from './QuickEntryBar.jsx';
import { useTransactions, useDeleteTransaction } from '../hooks/useTransactions.js';
import { formatMinorUnits } from '../utils/currency.js';

export function SlateView({ user }) {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('all');

    const currencyCode = user?.preferences?.currencyCode || 'INR';
    const timeFormat = user?.preferences?.timeFormat || '24h';
    const userTags = user?.tags || [];

    const { data, isLoading } = useTransactions({ search, category });
    const deleteTx = useDeleteTransaction();

    const transactions = data?.transactions || [];

    let inflowMinor = 0;
    let outflowMinor = 0;
    for (const tx of transactions) {
        if (tx.type === 'income') inflowMinor += tx.amountMinor;
        else outflowMinor += tx.amountMinor;
    }
    const netMinor = inflowMinor - outflowMinor;
    const saveRate = inflowMinor > 0 ? Math.round((netMinor / inflowMinor) * 100) : 0;

    function formatRowDateTime(isoString, compact = false) {
        const d = new Date(isoString);
        const datePart = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        const timePart = d.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: timeFormat === '12h',
        });
        return compact ? `${datePart}·${timePart}` : `${datePart} · ${timePart}`;
    }

    return (
        <main>
            <QuickEntryBar userTags={userTags} currencyCode={currencyCode} />

            <section className="grid grid-cols-1 sm:grid-cols-3 border border-line rounded-md bg-surface mb-7 divide-y sm:divide-y-0 sm:divide-x divide-line">
                <div className="p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                        Inflow
                    </div>
                    <div className="text-xl font-semibold font-mono tabular-nums">
                        {formatMinorUnits(inflowMinor, currencyCode)}
                    </div>
                </div>

                <div className="p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                        Outflow
                    </div>
                    <div className="text-xl font-semibold font-mono tabular-nums">
                        {formatMinorUnits(outflowMinor, currencyCode)}
                    </div>
                </div>

                <div className="p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                        Net Slate
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span
                            className={`text-xl font-semibold font-mono tabular-nums ${netMinor > 0 ? 'text-positive' : netMinor < 0 ? 'text-negative' : ''
                                }`}
                        >
                            {netMinor >= 0 ? '+' : '-'}
                            {formatMinorUnits(Math.abs(netMinor), currencyCode)}
                        </span>
                        <span className="text-xs font-mono tabular-nums text-muted">
                            ({saveRate}%)
                        </span>
                    </div>
                </div>
            </section>

            <section>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Transactions (<span className="font-mono tabular-nums">{transactions.length}</span>)
                    </span>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search title..."
                            className="flex-1 sm:flex-none min-w-0 px-2.5 py-1.5 text-xs border border-line rounded bg-surface"
                        />
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="px-2.5 py-1.5 text-xs border border-line rounded bg-surface font-mono tabular-nums shrink-0"
                        >
                            <option value="all">All Categories</option>
                            {userTags.map((t) => (
                                <option key={t.slug} value={t.slug}>
                                    #{t.slug}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="border border-line rounded-md bg-surface overflow-x-auto">
                    {isLoading ? (
                        <div className="p-8 text-center text-xs text-muted font-mono tabular-nums">
                            Loading slate...
                        </div>
                    ) : transactions.length === 0 ? (
                        <div className="p-9 text-center text-xs text-muted">
                            No transactions found. Press{' '}
                            <kbd className="font-mono tabular-nums px-1 border border-line rounded">/</kbd> above to log your first entry.
                        </div>
                    ) : (
                        <>
                            {/* Mobile Compact Ledger List (Zero Horizontal Scroll) */}
                            <ul className="sm:hidden divide-y divide-line">
                                {transactions.map((tx) => (
                                    <li
                                        key={tx._id}
                                        className={`px-3.5 py-3 hover:bg-subtle ${tx.isOptimistic ? 'opacity-70' : ''}`}
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="text-sm font-medium truncate">
                                                    {tx.title}
                                                </div>
                                                <div className="flex items-center gap-1.5 mt-1 min-w-0">
                                                    <span className="font-mono tabular-nums text-[11px] tracking-tight text-muted shrink-0">
                                                        {formatRowDateTime(tx.occurredAt, true)}
                                                    </span>
                                                    <span className="font-mono tabular-nums text-[10px] leading-tight px-1.5 py-0.5 rounded border border-line bg-subtle truncate">
                                                        #{tx.category}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <span
                                                    className={`font-mono tabular-nums text-sm font-medium ${tx.type === 'income' ? 'text-positive' : ''
                                                        }`}
                                                >
                                                    {tx.type === 'income' ? '+' : '-'}
                                                    {formatMinorUnits(tx.amountMinor, currencyCode)}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteTx.mutate(tx._id)}
                                                    className="text-xs text-muted hover:text-negative p-1 cursor-pointer"
                                                    title="Delete entry"
                                                    aria-label="Delete entry"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>

                            {/* Desktop 5-Column Ledger Table */}
                            <table className="hidden sm:table w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-line bg-subtle text-xs font-semibold uppercase tracking-wider text-muted">
                                        <th className="py-2.5 px-3.5 w-40">Date &amp; Time</th>
                                        <th className="py-2.5 px-3.5">Description</th>
                                        <th className="py-2.5 px-3.5 w-32">Category</th>
                                        <th className="py-2.5 px-3.5 w-36 text-right">Amount</th>
                                        <th className="py-2.5 px-3.5 w-12"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line text-sm">
                                    {transactions.map((tx) => (
                                        <tr
                                            key={tx._id}
                                            className={`hover:bg-subtle ${tx.isOptimistic ? 'opacity-70' : ''}`}
                                        >
                                            <td className="py-2.5 px-3.5 font-mono tabular-nums text-xs text-muted">
                                                {formatRowDateTime(tx.occurredAt)}
                                            </td>
                                            <td className="py-2.5 px-3.5 font-medium">{tx.title}</td>
                                            <td className="py-2.5 px-3.5">
                                                <span className="font-mono tabular-nums text-xs px-2 py-0.5 rounded border border-line bg-subtle">
                                                    #{tx.category}
                                                </span>
                                            </td>
                                            <td
                                                className={`py-2.5 px-3.5 font-mono tabular-nums text-right font-medium ${tx.type === 'income' ? 'text-positive' : ''
                                                    }`}
                                            >
                                                {tx.type === 'income' ? '+' : '-'}
                                                {formatMinorUnits(tx.amountMinor, currencyCode)}
                                            </td>
                                            <td className="py-2.5 px-3.5 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => deleteTx.mutate(tx._id)}
                                                    className="text-xs text-muted hover:text-negative px-1.5 py-0.5 cursor-pointer"
                                                    title="Delete entry"
                                                >
                                                    ✕
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </>
                    )}
                </div>
            </section>
        </main>
    );
}