import { useApiHealth } from "@/hooks/useApiHealth";

export function ApiHealthIndicator() {
  const { data, isError } = useApiHealth();

  const isOk = !isError && data?.status === "ok";

  return (
    <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-background border text-[10px] font-bold uppercase tracking-wider">
      <span className="relative flex h-2 w-2">
        {/* Pulsing effect for online status */}
        {isOk && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00d9c0] opacity-75"></span>
        )}
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${
            isError ? "bg-destructive" : isOk ? "bg-[#00d9c0]" : "bg-slate-300"
          }`}
        ></span>
      </span>
      <span className="text-muted-foreground">
        API: {isError ? "Offline" : isOk ? "Online" : "Checking..."}
      </span>
    </div>
  );
}
