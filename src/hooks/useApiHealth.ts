import { api } from "@/api/client";
import { useQuery } from "@tanstack/react-query";

export function useApiHealth() {
  return useQuery({
    queryKey: ["api-health"],
    queryFn: async () => {
      const { data } = await api.get<{ status: string }>("/health");
      return data;
    },
    refetchInterval:
      parseInt(import.meta.env.VITE_HEALTH_CHECK_INTERVAL) || 30000,
    retry: 1,
    // Prevent the global error boundary/toasts from firing for this specific check
    meta: { silent: true },
  });
}
