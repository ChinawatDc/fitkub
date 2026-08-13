"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Apple, CalendarDays, Scale, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/liff/dashboard", label: "วันนี้", icon: CalendarDays },
  { href: "/liff/food", label: "อาหาร", icon: Apple },
  { href: "/liff/weight", label: "น้ำหนัก", icon: Scale },
  { href: "/liff/profile", label: "ฉัน", icon: UserRound },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 px-3"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto mb-2 grid h-16 max-w-md grid-cols-4 rounded-3xl border border-emerald-100/80 bg-white/90 shadow-[var(--shadow-soft)] backdrop-blur">
        {items.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                isActive ? "text-emerald-800" : "text-stone-500",
              )}
            >
              <Icon className={cn("size-5", isActive && "stroke-[2.25]")} aria-hidden />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
