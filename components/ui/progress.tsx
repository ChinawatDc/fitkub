import { cn } from "@/lib/utils";

export function Progress({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const over = value > 100;
  return (
    <div
      className={cn("h-2.5 w-full overflow-hidden rounded-full bg-stone-200", className)}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full transition-all", over ? "bg-amber-600" : "bg-emerald-600")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
