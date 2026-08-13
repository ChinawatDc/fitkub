import { cn } from "@/lib/utils";

type Variant = "info" | "warning" | "error";

export function Alert({
  className,
  variant = "info",
  children,
}: {
  className?: string;
  variant?: Variant;
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-2xl border px-4 py-3 text-sm",
        variant === "info" && "border-emerald-200 bg-emerald-50 text-emerald-950",
        variant === "warning" && "border-amber-200 bg-amber-50 text-amber-950",
        variant === "error" && "border-red-200 bg-red-50 text-red-800",
        className,
      )}
    >
      {children}
    </div>
  );
}
