import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../api/client.js";

export function useTransactions(filters = {}) {
    const params = new URLSearchParams();
    if (filters.month) params.set("month", filters.month);
    if (filters.category && filters.category !== "all") {
        params.set("category", filters.category);
    }
    if (filters.search) params.set("search", filters.search);

    const queryString = params.toString();

    return useQuery({
        queryKey: ["transactions", filters],
        queryFn: () =>
            apiFetch(`/transactions${queryString ? `?${queryString}` : ""}`),
    });
}

export function useCreateTransaction() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (newTx) =>
            apiFetch("/transactions", { method: "POST", body: newTx }),

        // 1. Instant 0ms Optimistic UI Update
        onMutate: async (newTx) => {
            await queryClient.cancelQueries({ queryKey: ["transactions"] });

            const previousQueries = queryClient.getQueriesData({
                queryKey: ["transactions"],
            });

            const optimisticTx = {
                _id: `temp-${Date.now()}`,
                ...newTx,
                occurredAt: newTx.occurredAt || new Date().toISOString(),
                isOptimistic: true, // Optional subtle visual indicator
            };

            queryClient.setQueriesData(
                { queryKey: ["transactions"] },
                (old) => {
                    if (!old || !old.transactions) return old;
                    return {
                        ...old,
                        count: old.count + 1,
                        transactions: [optimisticTx, ...old.transactions],
                    };
                },
            );

            return { previousQueries };
        },

        // 2. Rollback cleanly if API call fails
        onError: (_err, _newTx, context) => {
            if (context?.previousQueries) {
                context.previousQueries.forEach(([key, data]) => {
                    queryClient.setQueryData(key, data);
                });
            }
        },

        // 3. Sync real MongoDB _id & refresh analytics + user tags
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ["transactions"] });
            queryClient.invalidateQueries({ queryKey: ["analytics"] });
            queryClient.invalidateQueries({ queryKey: ["me"] });
        },
    });
}

export function useDeleteTransaction() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id) =>
            apiFetch(`/transactions/${id}`, { method: "DELETE" }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["transactions"] });
            queryClient.invalidateQueries({ queryKey: ["analytics"] });
        },
    });
}

export function useAnalytics(period = '1M') {
    return useQuery({
        queryKey: ['analytics', period],
        queryFn: () => apiFetch(`/transactions/analytics?period=${period}`),
    });
}