import { toastSignal } from "@/store";
import { effect } from "@preact/signals-react";
import { useEffect, useState } from "react";

export function GlobalToast() {
  const [toast, setToast] = useState(toastSignal.peek());

  useEffect(() => {
    const dispose = effect(() => {
      setToast(toastSignal.value);
    });
    return dispose;
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      if (e.matches) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    };

    handleChange(mediaQuery);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  if (!toast) return null;

  const bg = toast.type === "error" ? "bg-destructive" : "bg-primary";

  return (
    <div
      className={`fixed bottom-4 right-4 px-6 py-3 rounded-md shadow-2xl text-white dark:text-black z-[100] animate-in fade-in slide-in-from-bottom-5 ${bg}`}
    >
      <div className="flex items-center gap-2">
        <span className="font-medium">{toast.message}</span>
      </div>
    </div>
  );
}
