/**
 * Parses a natural shorthand string from the MoneySlate Command Bar.
 * Example input: "-450.50 Blue Tokai Coffee #dining @yesterday 14:30"
 *
 * @param {string} rawInput - Text typed by the user
 * @param {object} defaults - Fallback values from mouse pills { type, category, time }
 * @returns {object} { isValid, type, amountMinor, title, category, occurredAt, previewDateStr, previewTimeStr }
 */
export function parseQuickEntry(rawInput = "", defaults = {}) {
    const now = new Date();
    const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    let workingText = rawInput.trim();
    let type = defaults.type || "expense"; // 'expense' | 'income'
    let amountMinor = 0;
    let category = (defaults.category || "untagged").toLowerCase();
    let timeStr = defaults.time || currentHHMM;

    // Target calendar date starts as today (local year, month, day)
    const targetDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
    );

    // 1. Extract Amount & Sign: matches "-450", "+85000", "450.50"
    const amountRegex = /(?:^|\s)([+-])?(\d+(?:\.\d{1,2})?)(?=\s|$)/;
    const amountMatch = workingText.match(amountRegex);

    if (amountMatch) {
        if (amountMatch[1] === "+") type = "income";
        if (amountMatch[1] === "-") type = "expense";

        const majorValue = parseFloat(amountMatch[2]);
        amountMinor = Math.round(majorValue * 100); // Convert to integer paise/cents
        workingText = workingText.replace(amountMatch[0], " ");
    }

    // 2. Extract #category tag: matches "#dining", "#utilities"
    const tagRegex = /#([a-zA-Z0-9_-]+)/;
    const tagMatch = workingText.match(tagRegex);

    if (tagMatch) {
        category = tagMatch[1].toLowerCase();
        workingText = workingText.replace(tagMatch[0], " ");
    }

    // 3. Extract @date token: matches "@today", "@yesterday", or "@YYYY-MM-DD"
    const dateRegex = /@(today|yesterday|\d{4}-\d{2}-\d{2})\b/i;
    const dateMatch = workingText.match(dateRegex);

    if (dateMatch) {
        const token = dateMatch[1].toLowerCase();
        if (token === "yesterday") {
            targetDate.setDate(targetDate.getDate() - 1);
        } else if (token !== "today") {
            const [y, m, d] = token.split("-").map(Number);
            targetDate.setFullYear(y, m - 1, d);
        }
        workingText = workingText.replace(dateMatch[0], " ");
    }

    // 4. Extract Time token: matches "@14:30", "14:30", "@9:15am", "9:15pm"
    const timeRegex = /(?:^|\s)@?(\d{1,2}):(\d{2})(am|pm)?(?=\s|$)/i;
    const timeMatch = workingText.match(timeRegex);

    if (timeMatch) {
        let hours = parseInt(timeMatch[1], 10);
        const minutes = parseInt(timeMatch[2], 10);
        const meridiem = timeMatch[3]?.toLowerCase();

        if (meridiem === "pm" && hours < 12) hours += 12;
        if (meridiem === "am" && hours === 12) hours = 0;

        if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
            timeStr = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
        }
        workingText = workingText.replace(timeMatch[0], " ");
    }

    // 5. Combine targetDate + timeStr into our single occurredAt Date object
    const [hh, mm] = timeStr.split(":").map(Number);
    targetDate.setHours(hh || 0, mm || 0, 0, 0);

    // 6. Whatever text remains is the clean Transaction Title
    const cleanTitle = workingText.replace(/\s+/g, " ").trim();
    const title =
        cleanTitle || (type === "income" ? "Inflow Entry" : "Untitled Expense");

    const previewDateStr = [
        targetDate.getFullYear(),
        String(targetDate.getMonth() + 1).padStart(2, "0"),
        String(targetDate.getDate()).padStart(2, "0"),
    ].join("-");

    return {
        isValid: amountMinor > 0,
        type,
        amountMinor,
        title,
        category,
        occurredAt: targetDate.toISOString(),
        previewDateStr,
        previewTimeStr: timeStr,
    };
}

/**
 * Helper to detect if the user is actively typing a #tag at the end of the input
 * so the UI can pop open the inline autocomplete dropdown.
 */
export function getActiveHashtagQuery(rawInput = "") {
    const match = rawInput.match(/(?:^|\s)#([a-zA-Z0-9_-]*)$/);
    return match ? match[1].toLowerCase() : null;
}