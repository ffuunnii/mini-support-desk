import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { Ticket, PaginatedResponse, TicketComment } from "@/api/types";
import type { Params } from "react-router-dom";

// List Hook with Caching
export function useTickets(params: Params) {
  return useQuery({
    queryKey: ["tickets", params],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Ticket>>("/tickets", {
        params,
      });
      return data;
    },
    staleTime: import.meta.env.VITE_STALE_TIME_MS || 1000 * 60, // 1 minute - This keeps data in memory
    throwOnError: true,
  });
}

// Detail Hook with ETag capturing
export function useTicketDetail(id: string | undefined) {
  return useQuery({
    queryKey: ["tickets", id],
    queryFn: async () => {
      if (!id) throw new Error("ID required");

      // Fetch ticket and comments in parallel
      const [ticketRes, commentsRes] = await Promise.all([
        api.get<Ticket>(`/tickets/${id}`),
        api.get<TicketComment[]>(`/tickets/${id}/comments`),
      ]);

      return {
        data: ticketRes.data,
        comments: commentsRes.data,
        etag: ticketRes.headers["etag"] || ticketRes.headers["ETag"],
      };
    },
    staleTime: import.meta.env.VITE_STALE_TIME_MS || 1000 * 60, // 1 minute - This keeps data in memory
    enabled: !!id,
  });
}
