const DEMO_FLAG_KEY = "moneyslate_demo_mode";

const DEFAULT_DEMO_TAGS = [
    { slug: "dining", label: "Coffee, restaurants & takeout", type: "expense" },
    {
        slug: "groceries",
        label: "Supermarket & daily essentials",
        type: "expense",
    },
    {
        slug: "transport",
        label: "Uber, metro, fuel & commute",
        type: "expense",
    },
    {
        slug: "utilities",
        label: "Electricity, internet & phone",
        type: "expense",
    },
    { slug: "rent", label: "Monthly housing & maintenance", type: "expense" },
    { slug: "shopping", label: "Hardware, books & apparel", type: "expense" },
    { slug: "salary", label: "Primary paycheck inflow", type: "income" },
    {
        slug: "freelance",
        label: "Side project & consulting inflow",
        type: "income",
    },
];

function daysAgoIso(days, hh = 10, mm = 30) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hh, mm, 0, 0);
    return d.toISOString();
}

function createInitialState() {
    return {
        user: {
            id: "demo-user",
            name: "Guest Explorer",
            email: "guest@moneyslate.demo",
            isOnboarded: true,
            isDemo: true,
            preferences: {
                currencyCode: "INR",
                currencySymbol: "₹",
                timeFormat: "24h",
                monthlyTargetMinor: 4500000,
            },
            tags: DEFAULT_DEMO_TAGS.map((t) => ({ ...t })),
        },
        transactions: [
            {
                _id: "demo-1",
                type: "income",
                amountMinor: 8500000,
                title: "Monthly Salary",
                category: "salary",
                occurredAt: daysAgoIso(12, 9, 0),
            },
            {
                _id: "demo-2",
                type: "expense",
                amountMinor: 1800000,
                title: "Apartment Rent",
                category: "rent",
                occurredAt: daysAgoIso(10, 11, 15),
            },
            {
                _id: "demo-3",
                type: "expense",
                amountMinor: 325000,
                title: "Weekly Groceries",
                category: "groceries",
                occurredAt: daysAgoIso(6, 18, 40),
            },
            {
                _id: "demo-4",
                type: "expense",
                amountMinor: 149900,
                title: "Fiber Broadband",
                category: "utilities",
                occurredAt: daysAgoIso(4, 10, 5),
            },
            {
                _id: "demo-5",
                type: "expense",
                amountMinor: 45000,
                title: "Blue Tokai Coffee",
                category: "dining",
                occurredAt: daysAgoIso(2, 14, 30),
            },
            {
                _id: "demo-6",
                type: "expense",
                amountMinor: 28000,
                title: "Metro & Auto Commute",
                category: "transport",
                occurredAt: daysAgoIso(1, 9, 20),
            },
            {
                _id: "demo-7",
                type: "income",
                amountMinor: 1200000,
                title: "UI Consulting Sprint",
                category: "freelance",
                occurredAt: daysAgoIso(1, 17, 0),
            },
        ],
    };
}

let state = createInitialState();

export function isDemoMode() {
    return sessionStorage.getItem(DEMO_FLAG_KEY) === "1";
}

export function enterDemoMode() {
    state = createInitialState();
    sessionStorage.setItem(DEMO_FLAG_KEY, "1");
}

export function exitDemoMode() {
    sessionStorage.removeItem(DEMO_FLAG_KEY);
    state = createInitialState();
}

export async function handleDemoApi(endpoint, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const [path, queryStr = ""] = endpoint.split("?");
    const params = new URLSearchParams(queryStr);

    if (path === "/auth/me" && method === "GET") {
        return { status: "ok", user: state.user };
    }

    if (path === "/auth/logout" && method === "POST") {
        exitDemoMode();
        return { status: "ok", message: "Exited demo" };
    }

    if (path === "/auth/setup" && method === "PATCH") {
        state.user = {
            ...state.user,
            isOnboarded: true,
            preferences: { ...state.user.preferences, ...options.body },
        };
        return { status: "ok", user: state.user };
    }

    if (path === "/transactions/analytics" && method === "GET") {
        const period = params.get("period") || "1M";
        const daysMap = { "7D": 7, "1M": 30, "3M": 90, "1Y": 365 };
        const cutoff = new Date();
        cutoff.setUTCDate(cutoff.getUTCDate() - (daysMap[period] || 30));
        cutoff.setUTCHours(0, 0, 0, 0);

        const scoped = state.transactions.filter(
            (tx) => new Date(tx.occurredAt) >= cutoff,
        );

        let inflowMinor = 0;
        let outflowMinor = 0;
        const catMap = new Map();
        const dayMap = new Map();

        for (const tx of scoped) {
            if (tx.type === "income") {
                inflowMinor += tx.amountMinor;
            } else {
                outflowMinor += tx.amountMinor;
                const c = catMap.get(tx.category) || {
                    totalMinor: 0,
                    txCount: 0,
                };
                c.totalMinor += tx.amountMinor;
                c.txCount += 1;
                catMap.set(tx.category, c);

                const dayKey = new Date(tx.occurredAt)
                    .toISOString()
                    .slice(0, 10);
                dayMap.set(dayKey, (dayMap.get(dayKey) || 0) + tx.amountMinor);
            }
        }

        const byCategory = Array.from(catMap.entries())
            .map(([category, v]) => ({
                category,
                totalMinor: v.totalMinor,
                txCount: v.txCount,
                sharePercent:
                    outflowMinor > 0
                        ? Math.round((v.totalMinor / outflowMinor) * 100)
                        : 0,
            }))
            .sort((a, b) => b.totalMinor - a.totalMinor);

        const dailySeries = Array.from(dayMap.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, dailyOutflowMinor]) => ({
                date,
                outflowMinor: dailyOutflowMinor,
            }));

        return {
            status: "ok",
            period,
            summary: {
                inflowMinor,
                outflowMinor,
                netMinor: inflowMinor - outflowMinor,
            },
            byCategory,
            dailySeries,
        };
    }

    if (path === "/transactions" && method === "GET") {
        const category = params.get("category");
        const search = params.get("search")?.trim().toLowerCase();

        const filtered = state.transactions
            .filter((tx) => {
                if (category && category !== "all" && tx.category !== category)
                    return false;
                if (search && !tx.title.toLowerCase().includes(search))
                    return false;
                return true;
            })
            .sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt));

        return { status: "ok", count: filtered.length, transactions: filtered };
    }

    if (path === "/transactions" && method === "POST") {
        const {
            type,
            amountMinor,
            title,
            category = "untagged",
            occurredAt,
        } = options.body;
        const tx = {
            _id: `demo-${Date.now()}`,
            type,
            amountMinor,
            title,
            category,
            occurredAt: occurredAt || new Date().toISOString(),
        };
        state.transactions = [tx, ...state.transactions];

        if (!state.user.tags.some((t) => t.slug === category)) {
            state.user = {
                ...state.user,
                tags: [
                    ...state.user.tags,
                    { slug: category, label: "Custom tag", type },
                ],
            };
        }
        return { status: "ok", transaction: tx };
    }

    if (path.startsWith("/transactions/") && method === "DELETE") {
        const id = path.replace("/transactions/", "");
        state.transactions = state.transactions.filter((tx) => tx._id !== id);
        return { status: "ok", deletedId: id };
    }

    throw new Error(`Demo endpoint not supported: ${method} ${path}`);
}