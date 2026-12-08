import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    registerSchema,
    setupPreferencesSchema,
} from "../src/validators/auth.schema.js";
import { createTxSchema } from "../src/validators/tx.schema.js";

describe("Auth & Setup Validators", () => {
    it("accepts a valid registration with a trusted email domain", () => {
        const result = registerSchema.safeParse({
            name: "Ambrish Dubey",
            email: "Ambrish@Gmail.com",
            password: "strongpassword123",
        });

        assert.equal(result.success, true);
        assert.equal(result.data.email, "ambrish@gmail.com");
    });

    it("blocks disposable/temp-mail domains", () => {
        const result = registerSchema.safeParse({
            name: "Temp User",
            email: "spam@mailinator.com",
            password: "strongpassword123",
        });

        assert.equal(result.success, false);
    });

    it("rejects passwords shorter than 8 characters", () => {
        const result = registerSchema.safeParse({
            name: "Ambrish",
            email: "ambrish@proton.me",
            password: "short",
        });

        assert.equal(result.success, false);
    });

    it("rejects floating-point monthlyTargetMinor in setupPreferencesSchema", () => {
        const result = setupPreferencesSchema.safeParse({
            currencyCode: "INR",
            currencySymbol: "₹",
            timeFormat: "24h",
            monthlyTargetMinor: 45000.5,
        });

        assert.equal(result.success, false);
    });
});

describe("Transaction Validator (createTxSchema)", () => {
    it("accepts valid integer minor-unit transaction and defaults category", () => {
        const result = createTxSchema.safeParse({
            type: "expense",
            amountMinor: 45050,
            title: "Blue Tokai Coffee",
        });

        assert.equal(result.success, true);
        assert.equal(result.data.category, "untagged");
    });

    it("rejects floating-point or zero amountMinor", () => {
        const floatRes = createTxSchema.safeParse({
            type: "expense",
            amountMinor: 450.5,
            title: "Coffee",
        });
        const zeroRes = createTxSchema.safeParse({
            type: "expense",
            amountMinor: 0,
            title: "Coffee",
        });

        assert.equal(floatRes.success, false);
        assert.equal(zeroRes.success, false);
    });

    it("rejects invalid category characters", () => {
        const result = createTxSchema.safeParse({
            type: "expense",
            amountMinor: 1000,
            title: "Lunch",
            category: "dining out!",
        });

        assert.equal(result.success, false);
    });
});