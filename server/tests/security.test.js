import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";

let server;
let baseUrl;

before(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";
    await new Promise((resolve) => {
        server = app.listen(0, "127.0.0.1", () => {
            const { port } = server.address();
            baseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });
});

after(async () => {
    await new Promise((resolve) => server.close(resolve));
});

describe("API Security & Core Guards", () => {
    it("GET /api/health returns 200 ok", async () => {
        const res = await fetch(`${baseUrl}/api/health`);
        const body = await res.json();

        assert.equal(res.status, 200);
        assert.equal(body.status, "ok");
        assert.equal(body.service, "moneyslate-api");
    });

    it("blocks unauthenticated access to /api/v1/transactions with 401", async () => {
        const res = await fetch(`${baseUrl}/api/v1/transactions`);
        assert.equal(res.status, 401);
    });

    it("rejects forged JWT cookie on /api/v1/auth/me with 401", async () => {
        const res = await fetch(`${baseUrl}/api/v1/auth/me`, {
            headers: { Cookie: "moneyslate_token=forged.invalid.token" },
        });
        assert.equal(res.status, 401);
    });

    it("returns 404 JSON for unknown routes", async () => {
        const res = await fetch(`${baseUrl}/api/v1/does-not-exist`);
        const body = await res.json();

        assert.equal(res.status, 404);
        assert.equal(body.status, "error");
    });

    it("enforces authLimiter (429) after 10 requests to /api/v1/auth/login", async () => {
        let lastStatus = 0;

        // 11th request triggers 429; invalid payload fails Zod before hitting DB
        for (let i = 0; i < 11; i++) {
            const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: "bad", password: "" }),
            });
            lastStatus = res.status;
        }

        assert.equal(lastStatus, 429);
    });
});