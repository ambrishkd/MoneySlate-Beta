export function BrandLogo() {
    return (
        <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-ink shrink-0"
            aria-hidden="true"
        >
            {/* Top Slate Tile */}
            <rect x="3" y="4" width="18" height="7" rx="1.5" />
            {/* Bottom Offset Ledger Tile */}
            <rect x="3" y="14" width="13" height="6" rx="1.5" />
        </svg>
    );
}