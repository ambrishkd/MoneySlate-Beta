import { isDemoMode, handleDemoApi } from "../utils/demoStore.js";

const BASE_URL = import.meta.env.VITE_API_URL || "/api/v1";

export async function apiFetch(endpoint, options = {}) {
    if (isDemoMode()) {
        return handleDemoApi(endpoint, options);
    }
    
    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        credentials: "include", // Sends HTTP-Only JWT cookie automatically
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}