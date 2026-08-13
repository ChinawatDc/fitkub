import { cn } from "@/lib/utils";

type Variant = "default" | "estimate" | "confirmed" | "muted";

export function Badge({
  className,
  variant = "default",
  children,
}: {
  className?: string;
  variant?: Variant;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-xl px-2.5 py-0.5 text-xs font-medium",
        variant === "default" && "bg-emerald-100 text-emerald-900",
        variant === "estimate" && "bg-amber-100 text-amber-900",
        variant === "confirmed" && "bg-emerald-100 text-emerald-800",
        variant === "muted" && "bg-stone-100 text-stone-600",
        className,
      )}
    >
      {children}
    </span>
  );
}
