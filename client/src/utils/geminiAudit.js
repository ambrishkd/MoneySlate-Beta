import { formatMinorUnits } from "./currency.js";

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const AUDIT_RESPONSE_SCHEMA = {
    type: "OBJECT",
    properties: {
        headline: {
            type: "STRING",
            description:
                "Concise 1-2 sentence factual summary of cashflow and pace vs target.",
        },
        topLeak: {
            type: "STRING",
            description:
                "Specific analysis of the highest outflow #tag category with exact numbers.",
        },
        nextAction: {
            type: "STRING",
            description:
                "One concrete, numbers-first adjustment for the upcoming period.",
        },
    },
    required: ["headline", "topLeak", "nextAction"],
};

/**
 * Sends ONLY anonymized category totals to Gemini 3.5 Flash-Lite directly from the browser.
 * Raw transaction titles never leave the user's device.
 */
export async function generateSlateAudit({
    apiKey,
    periodLabel = "Monthly",
    currencyCode = "INR",
    summary = { inflowMinor: 0, outflowMinor: 0, netMinor: 0 },
    byCategory = [],
    monthlyTargetMinor = 4500000,
}) {
    const cleanKey = apiKey?.trim();
    if (!cleanKey) {
        throw new Error(
            "Please enter your Gemini API Key from Google AI Studio.",
        );
    }

    const safeCategories = Array.isArray(byCategory) ? byCategory : [];

    const inflow = summary.inflowMinor ?? summary.inflow ?? 0;
    const outflow = summary.outflowMinor ?? summary.outflow ?? 0;
    const net = summary.netMinor ?? summary.net ?? 0;

    const sanitizedPayload = {
        periodLabel,
        currencyCode,
        monthlyTargetMinor,
        monthlyTargetFormatted: formatMinorUnits(
            monthlyTargetMinor,
            currencyCode,
        ),
        summary: {
            inflowMinor: inflow,
            inflowFormatted: formatMinorUnits(inflow, currencyCode),
            outflowMinor: outflow,
            outflowFormatted: formatMinorUnits(outflow, currencyCode),
            netMinor: net,
            netFormatted: formatMinorUnits(net, currencyCode),
        },
        byCategory: safeCategories.slice(0, 8).map((c) => {
            const catTotal = c.totalMinor ?? c.total ?? 0;
            return {
                tag: `#${c.category || c.tag || c._id || "general"}`,
                totalMinor: catTotal,
                formatted: formatMinorUnits(catTotal, currencyCode),
                count: c.count ?? 1,
            };
        }),
    };

    const systemPrompt = [
        "You are MoneySlate Audit, a minimalist, numbers-first personal finance analyst.",
        `Analyze the user's ${periodLabel} anonymized cashflow summary and #tag breakdown against their monthlyTargetFormatted.`,
        "Return strictly factual, non-judgmental insights referencing exact formatted currency amounts and #tags.",
        "Do not use emojis or generic motivational fluff.",
    ].join(" ");

    const response = await fetch(
        `${GEMINI_ENDPOINT}?key=${encodeURIComponent(cleanKey)}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": cleanKey,
            },
            body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents: [
                    {
                        role: "user",
                        parts: [{ text: JSON.stringify(sanitizedPayload) }],
                    },
                ],
                generationConfig: {
                    temperature: 0.2,
                    responseMimeType: "application/json",
                    responseSchema: AUDIT_RESPONSE_SCHEMA,
                },
            }),
        },
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data?.error?.message || "Gemini API request failed.");
    }

    const rawJsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJsonText) {
        throw new Error("Unexpected empty response from Gemini API.");
    }

    return JSON.parse(rawJsonText);
}