/**
 * Converts a user-typed major amount (e.g., "450.50" or 450.5)
 * into safe integer minor units (e.g., 45050 paise/cents).
 */
export function toMinorUnits(majorAmount) {
    const parsed = Number(majorAmount);
    if (!Number.isFinite(parsed) || parsed < 0) {
        return 0;
    }
    return Math.round(parsed * 100);
}

/**
 * Converts integer minor units (e.g., 45050) back to a formatted
 * display string at the UI boundary (e.g., "₹450.50").
 */
export function formatMinorUnits(minorUnits = 0, currencyCode = "INR") {
    const safeMinor = Number.isFinite(minorUnits) ? minorUnits : 0;
    const majorAmount = safeMinor / 100;
    const locale = currencyCode === "INR" ? "en-IN" : "en-US";

    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(majorAmount);
}