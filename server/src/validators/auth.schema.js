import { z } from "zod";

const ALLOWED_EMAIL_DOMAINS = new Set([
    "gmail.com",
    "googlemail.com",
    "outlook.com",
    "hotmail.com",
    "live.com",
    "msn.com",
    "yahoo.com",
    "yahoo.co.in",
    "icloud.com",
    "me.com",
    "proton.me",
    "protonmail.com",
    "zoho.com",
    "aol.com",
    "gmx.com",
]);

const trustedEmailSchema = z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid email address format")
    .refine(
        (email) => {
            const domain = email.split("@")[1];
            return ALLOWED_EMAIL_DOMAINS.has(domain);
        },
        {
            message:
                "Please use a trusted email provider (Gmail, Outlook, Proton, iCloud, Yahoo, or Zoho). Temp emails are blocked.",
        },
    );

export const registerSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "Name must be at least 2 characters")
        .max(60),
    email: trustedEmailSchema,
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(72, "Password cannot exceed 72 characters"),
});

export const loginSchema = z.object({
    email: trustedEmailSchema,
    password: z.string().min(1, "Password is required"),
});

export const setupPreferencesSchema = z.object({
    currencyCode: z.enum(["INR", "USD", "EUR", "GBP"]),
    currencySymbol: z.enum(["₹", "$", "€", "£"]),
    timeFormat: z.enum(["24h", "12h"]),
    monthlyTargetMinor: z
        .number()
        .int("Monthly target must be in integer minor units (paise/cents)")
        .min(0),
});