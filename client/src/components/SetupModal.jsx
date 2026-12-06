import { useState } from 'react';
import { useUpdateSetup } from '../hooks/useAuth.js';
import { toMinorUnits } from '../utils/currency.js';

const CURRENCIES = [
    { code: 'INR', symbol: '₹', label: '₹ — Indian Rupee (INR, stored in paise)' },
    { code: 'USD', symbol: '$', label: '$ — US Dollar (USD, stored in cents)' },
    { code: 'EUR', symbol: '€', label: '€ — Euro (EUR, stored in cents)' },
    { code: 'GBP', symbol: '£', label: '£ — British Pound (GBP, stored in pence)' },
];

export function SetupModal({ isOpen, onClose, user }) {
    const currentPrefs = user?.preferences || {};

    const [currencyCode, setCurrencyCode] = useState(
        currentPrefs.currencyCode || 'INR'
    );
    const [timeFormat, setTimeFormat] = useState(
        currentPrefs.timeFormat || '24h'
    );
    const [targetMajor, setTargetMajor] = useState(
        currentPrefs.monthlyTargetMinor
            ? currentPrefs.monthlyTargetMinor / 100
            : 45000
    );

    const updateSetup = useUpdateSetup();

    if (!isOpen) return null;

    function handleSubmit(e) {
        e.preventDefault();
        const selected =
            CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

        updateSetup.mutate(
            {
                currencyCode: selected.code,
                currencySymbol: selected.symbol,
                timeFormat,
                monthlyTargetMinor: toMinorUnits(targetMajor),
            },
            { onSuccess: () => onClose() }
        );
    }

    return (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-surface border border-line rounded-lg p-6 shadow-lg">
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-semibold">
                        {user?.isOnboarded
                            ? 'Slate Preferences'
                            : 'Welcome to MoneySlate — Initial Setup'}
                    </h2>
                    {user?.isOnboarded && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-2 py-0.5 text-xs border border-line rounded hover:bg-subtle cursor-pointer"
                        >
                            ✕
                        </button>
                    )}
                </div>

                <p className="text-xs text-muted mb-5 leading-relaxed">
                    Locks in your base currency symbol and clock format so all integer
                    minor-unit calculations stay consistent across your ledger.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="setup-currency" className="block text-xs font-medium mb-1.5">
                            1. Base Currency Symbol
                        </label>
                        <select
                            id="setup-currency"
                            value={currencyCode}
                            onChange={(e) => setCurrencyCode(e.target.value)}
                            className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-line rounded bg-canvas"
                        >
                            {CURRENCIES.map((c) => (
                                <option key={c.code} value={c.code}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="setup-clock" className="block text-xs font-medium mb-1.5">
                            2. Ledger Timestamp Display
                        </label>
                        <select
                            id="setup-clock"
                            value={timeFormat}
                            onChange={(e) => setTimeFormat(e.target.value)}
                            className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-line rounded bg-canvas"
                        >
                            <option value="24h">24-hour tabular clock (e.g., 04 Dec · 14:30)</option>
                            <option value="12h">12-hour clock (e.g., 04 Dec · 02:30 PM)</option>
                        </select>
                    </div>

                    <div>
                        <label htmlFor="setup-target" className="block text-xs font-medium mb-1.5">
                            3. Monthly Outflow Soft Target
                        </label>
                        <input
                            id="setup-target"
                            type="number"
                            min="0"
                            step="any"
                            value={targetMajor}
                            onChange={(e) => setTargetMajor(e.target.value)}
                            className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-line rounded bg-canvas"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        {user?.isOnboarded && (
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-3.5 py-2 text-xs border border-line rounded bg-surface hover:bg-subtle cursor-pointer"
                            >
                                Cancel
                            </button>
                        )}
                        <button
                            type="submit"
                            disabled={updateSetup.isPending}
                            className="px-4 py-2 text-xs font-medium rounded bg-ink text-canvas hover:opacity-90 disabled:opacity-40 cursor-pointer"
                        >
                            {updateSetup.isPending ? 'Saving...' : 'Save Preferences'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}