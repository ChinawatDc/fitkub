import { cn } from "@/lib/utils";
import type { InputHTMLAttributes } from "react";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-2xl border border-emerald-200/80 bg-white px-3 py-2.5 text-base text-stone-900 outline-none focus:border-emerald-600",
        className,
      )}
      {...props}
    />
  );
}

export function Label({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("mb-1 block text-sm font-medium text-stone-700", className)}>
      {children}
    </label>
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full rounded-2xl border border-emerald-200/80 bg-white px-3 py-2.5 text-base text-stone-900 outline-none focus:border-emerald-600",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
