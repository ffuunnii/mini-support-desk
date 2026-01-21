import { signal } from "@preact/signals-react";

export type toastType = "success" | "error" | "warning";
export type Toast = { message: string; type: toastType } | null;
export const toastSignal = signal<Toast>(null);
export const lastSearchSignal = signal<string>("");

export const updateLastSearch = (search: string) => {
  lastSearchSignal.value = search;
};

export const showToast = (message: string, type: toastType = "success") => {
  toastSignal.value = { message, type };
  setTimeout(() => {
    toastSignal.value = null;
  }, 3000);
};

// Form draft signal - persists even if user navigates away
export const ticketDraftSignal = signal({
  title: "",
  description: "",
  priority: 1 as 0 | 1 | 2,
});
