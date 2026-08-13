import { type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({ className, variant = "primary", ...props }: Props) {
  return (
    <button
      className={cn(
        "inline-flex w-full items-center justify-center rounded-2xl px-4 py-3 text-sm font-medium transition disabled:opacity-50",
        variant === "primary" && "bg-emerald-700 text-white hover:bg-emerald-800",
        variant === "secondary" &&
          "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
        variant === "ghost" && "bg-transparent text-emerald-800 underline",
        className,
      )}
      {...props}
    />
  );
}
