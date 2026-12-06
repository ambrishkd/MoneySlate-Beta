import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../api/client.js";

export function useMe() {
    return useQuery({
        queryKey: ["me"],
        queryFn: () => apiFetch("/auth/me"),
        retry: false,
    });
}

export function useRegister() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload) =>
            apiFetch("/auth/register", { method: "POST", body: payload }),
        onSuccess: (data) => {
            queryClient.setQueryData(["me"], data);
        },
    });
}

export function useLogin() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload) =>
            apiFetch("/auth/login", { method: "POST", body: payload }),
        onSuccess: (data) => {
            queryClient.setQueryData(["me"], data);
        },
    });
}

export function useLogout() {
    const queryClient = useQueryClient();
    
    return useMutation({
        mutationFn: () => apiFetch("/auth/logout", { method: "POST" }),
        onSuccess: () => {
            queryClient.setQueryData(["me"], null);
            queryClient.clear();
        },
    });
}

export function useUpdateSetup() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (preferences) =>
            apiFetch("/auth/setup", { method: "PATCH", body: preferences }),
        onSuccess: (data) => {
            queryClient.setQueryData(["me"], data);
            queryClient.invalidateQueries({ queryKey: ["analytics"] });
        },
    });
}