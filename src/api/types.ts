import type { components } from "./schema";

export const PRIORITY_MAP = {
  0: { label: "Low", className: "bg-slate-100 text-slate-700" },
  1: { label: "Medium", className: "bg-blue-100 text-blue-700" },
  2: { label: "High", className: "bg-red-100 text-red-700" },
} as const;

export const STATUS_MAP = {
  0: { label: "Open", className: "bg-emerald-100 text-emerald-700" },
  1: { label: "In Progress", className: "bg-amber-100 text-amber-700" },
  2: { label: "Closed", className: "bg-slate-100 text-slate-700" },
  3: { label: "Archived", className: "bg-purple-100 text-purple-700" },
} as const;

// Aliases for Enums
export type Priority = components["schemas"]["TicketPriority"]; // 0 | 1 | 2
export type Status = components["schemas"]["TicketStatus"]; // 0 | 1 | 2 | 3

// Interfaces
export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  createdAt: string;
  comments?: TicketComment[];
}

export interface TicketComment {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
