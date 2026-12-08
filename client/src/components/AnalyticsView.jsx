import { useState } from 'react';
import { useAnalytics } from '../hooks/useTransactions.js';
import { formatMinorUnits } from '../utils/currency.js';

const PERIODS = ['7D', '1M', '3M', '1Y'];
const BAR_PALETTE = ['#111111', '#52524E', '#787872', '#A1A1AA', '#B45309'];

/**
 * Converts daily outflows into SVG polyline points (800x160 coordinate space)
 */
function buildVelocityPolyline(dailySeries = [], targetMinor = 4500000) {
    if (dailySeries.length === 0) return '0,150 800,150';

    const maxScale = Math.max(
        targetMinor,
        dailySeries.reduce((acc, d) => acc + d.outflowMinor, 0),
        1
    );

    let runningMinor = 0;
    const points = ['0,150'];

    dailySeries.forEach((day, index) => {
        runningMinor += day.outflowMinor;
        const x = Math.round(((index + 1) / dailySeries.length) * 800);
        const y = Math.max(16, Math.round(150 - (runningMinor / maxScale) * 130));
        points.push(`${x},${y}`);
    });

    return points.join(' ');
}

export function AnalyticsView({ user }) {
    const [period, setPeriod] = useState('1M');
    const { data, isLoading } = useAnalytics(period);

    const currencyCode = user?.preferences?.currencyCode || 'INR';
    const monthlyTargetMinor = user?.preferences?.monthlyTargetMinor || 4500000;

    const inflowMinor = data?.summary?.inflowMinor || 0;
    const outflowMinor = data?.summary?.outflowMinor || 0;
    const netMinor = data?.summary?.netMinor || 0;
    const byCategory = data?.byCategory || [];
    const dailySeries = data?.dailySeries || [];

    const allocationBase = Math.max(inflowMinor, outflowMinor, 1);
    const polylinePoints = buildVelocityPolyline(dailySeries, monthlyTargetMinor);
    const targetRatioPct = Math.round((outflowMinor / monthlyTargetMinor) * 100);

    return (
        <section className="space-y-5">
            {/* Header & Period Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Flow &amp; Rhythm — High-Signal Visuals
                    </h2>
                    <p className="text-xs text-muted mt-0.5">
                        Computed in a single pass via MongoDB $facet aggregation.
                    </p>
                </div>

                <div className="flex items-center gap-1 bg-subtle p-1 rounded-md border border-line">
                    {PERIODS.map((p) => (
                        <button
                            key={p}
                            type="button"
                            onClick={() => setPeriod(p)}
                            className={`px-3 py-1 text-xs font-mono tabular-nums rounded cursor-pointer ${period === p ? 'bg-surface text-ink font-semibold shadow-xs' : 'text-muted hover:text-ink'
                                }`}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            </div>

            {isLoading ? (
                <div className="p-10 text-center text-xs font-mono tabular-nums text-muted border border-line rounded-md bg-surface">
                    Computing aggregation pipeline...
                </div>
            ) : (
                <>
                    {/* Visual 1: Income-to-Outflow Allocation Bar */}
                    <div className="p-4 border border-line rounded-md bg-surface">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div>
                                <h3 className="text-sm font-semibold">1. Income-to-Outflow Allocation</h3>
                                <p className="text-xs text-muted">
                                    Where your inflow went across categories vs. net retained
                                </p>
                            </div>
                            <span className="text-xs font-mono tabular-nums">
                                Inflow: {formatMinorUnits(inflowMinor, currencyCode)} · Outflow:{' '}
                                {formatMinorUnits(outflowMinor, currencyCode)}
                            </span>
                        </div>

                        <div className="h-6 w-full rounded bg-subtle border border-line overflow-hidden flex mb-3">
                            {byCategory.map((item, idx) => {
                                const widthPct = Math.max(2, Math.round((item.totalMinor / allocationBase) * 100));
                                const bg = BAR_PALETTE[idx % BAR_PALETTE.length];
                                return (
                                    <div
                                        key={item.category}
                                        style={{ width: `${widthPct}%`, backgroundColor: bg }}
                                        title={`#${item.category}: ${formatMinorUnits(item.totalMinor, currencyCode)}`}
                                        className="h-full transition-all"
                                    />
                                );
                            })}
                            {netMinor > 0 && (
                                <div
                                    style={{ width: `${Math.round((netMinor / allocationBase) * 100)}%` }}
                                    className="h-full bg-positive transition-all"
                                    title={`Net Retained: ${formatMinorUnits(netMinor, currencyCode)}`}
                                />
                            )}
                        </div>

                        <div className="flex flex-wrap gap-4 text-xs">
                            {byCategory.map((item, idx) => (
                                <div key={item.category} className="flex items-center gap-1.5">
                                    <span
                                        className="w-2.5 h-2.5 rounded-xs inline-block"
                                        style={{ backgroundColor: BAR_PALETTE[idx % BAR_PALETTE.length] }}
                                    />
                                    <span className="font-mono tabular-nums">#{item.category}</span>
                                    <span className="text-muted font-mono tabular-nums">
                                        ({formatMinorUnits(item.totalMinor, currencyCode)})
                                    </span>
                                </div>
                            ))}
                            {netMinor > 0 && (
                                <div className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-xs inline-block bg-positive" />
                                    <span className="font-mono tabular-nums text-positive">Net Retained</span>
                                    <span className="text-muted font-mono tabular-nums">
                                        ({formatMinorUnits(netMinor, currencyCode)})
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Visual 2: Cumulative Spend Velocity SVG */}
                    <div className="p-4 border border-line rounded-md bg-surface">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div>
                                <h3 className="text-sm font-semibold">2. Cumulative Spend Velocity</h3>
                                <p className="text-xs text-muted">
                                    Cumulative outflow curve (solid) compared against soft target pace (dashed)
                                </p>
                            </div>
                            <span className="text-xs font-mono tabular-nums text-muted">
                                Target Used: {targetRatioPct}% of{' '}
                                {formatMinorUnits(monthlyTargetMinor, currencyCode)}
                            </span>
                        </div>

                        <div className="h-40 w-full">
                            <svg
                                width="100%"
                                height="160"
                                viewBox="0 0 800 160"
                                preserveAspectRatio="none"
                                className="overflow-visible"
                            >
                                {/* Dashed Baseline Target Pace */}
                                <line
                                    x1="0"
                                    y1="150"
                                    x2="800"
                                    y2="25"
                                    stroke="var(--muted)"
                                    strokeWidth="1.5"
                                    strokeDasharray="5,5"
                                />
                                {/* Solid Cumulative Spend Curve */}
                                <polyline
                                    fill="none"
                                    stroke="var(--ink)"
                                    strokeWidth="2.5"
                                    points={polylinePoints}
                                />
                            </svg>
                        </div>
                    </div>

                    {/* Visual 3: Category Outflow Breakdown Table */}
                    <div className="p-4 border border-line rounded-md bg-surface">
                        <div className="mb-3">
                            <h3 className="text-sm font-semibold">3. Category Outflow Breakdown</h3>
                            <p className="text-xs text-muted">Ranked by highest share of period spend</p>
                        </div>

                        <div className="border border-line rounded-md overflow-hidden">
                            {byCategory.length === 0 ? (
                                <div className="py-6 text-center text-xs text-muted">
                                    No expenses logged in this period yet.
                                </div>
                            ) : (
                                <>
                                    {/* Mobile Compact Category List (Zero Horizontal Scroll) */}
                                    <ul className="sm:hidden divide-y divide-line">
                                        {byCategory.map((item) => (
                                            <li
                                                key={item.category}
                                                className="px-3.5 py-3 hover:bg-subtle flex items-center justify-between gap-3"
                                            >
                                                <div className="min-w-0">
                                                    <span className="inline-block font-mono tabular-nums text-xs px-1.5 py-0.5 rounded border border-line bg-subtle truncate max-w-full">
                                                        #{item.category}
                                                    </span>
                                                    <div className="text-[11px] font-mono tabular-nums text-muted mt-1">
                                                        {item.txCount} {item.txCount === 1 ? 'tx' : 'txs'} · {item.sharePercent}% of spend
                                                    </div>
                                                </div>

                                                <div className="font-mono tabular-nums text-sm font-medium shrink-0">
                                                    {formatMinorUnits(item.totalMinor, currencyCode)}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>

                                    {/* Desktop 4-Column Category Breakdown Table */}
                                    <table className="hidden sm:table w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-line bg-subtle text-xs font-semibold uppercase tracking-wider text-muted">
                                                <th className="py-2.5 px-3.5">Category Tag</th>
                                                <th className="py-2.5 px-3.5">Transactions</th>
                                                <th className="py-2.5 px-3.5">Share of Outflow</th>
                                                <th className="py-2.5 px-3.5 text-right">Total Spent</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-line text-sm">
                                            {byCategory.map((item) => (
                                                <tr key={item.category} className="hover:bg-subtle">
                                                    <td className="py-2.5 px-3.5">
                                                        <span className="font-mono tabular-nums text-xs px-2 py-0.5 rounded border border-line bg-subtle">
                                                            #{item.category}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-3.5 font-mono tabular-nums text-xs">
                                                        {item.txCount}
                                                    </td>
                                                    <td className="py-2.5 px-3.5 font-mono tabular-nums text-xs text-muted">
                                                        {item.sharePercent}%
                                                    </td>
                                                    <td className="py-2.5 px-3.5 font-mono tabular-nums text-right font-medium">
                                                        {formatMinorUnits(item.totalMinor, currencyCode)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </>
                            )}
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
