"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Apple,
  CalendarDays,
  ClipboardList,
  Dumbbell,
  Scale,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/liff/dashboard", label: "วันนี้", icon: CalendarDays },
  { href: "/liff/plans", label: "แผน", icon: ClipboardList, matchPrefix: true },
  { href: "/liff/food", label: "อาหาร", icon: Apple },
  { href: "/liff/exercise", label: "ออกกำลัง", icon: Dumbbell, matchPrefix: true },
  { href: "/liff/weight", label: "น้ำหนัก", icon: Scale },
  { href: "/liff/profile", label: "ฉัน", icon: UserRound },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 px-2"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto mb-2 grid h-16 max-w-md grid-cols-6 rounded-3xl border border-emerald-100/80 bg-white/90 shadow-[var(--shadow-soft)] backdrop-blur">
        {items.map((item) => {
          const { href, label, icon: Icon } = item;
          const matchPrefix = "matchPrefix" in item && item.matchPrefix;
          const isActive = matchPrefix ? pathname.startsWith(href) : pathname === href;

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 px-0.5 text-[9px] font-medium leading-tight",
                isActive ? "text-emerald-800" : "text-stone-500",
              )}
            >
              <Icon className={cn("size-4", isActive && "stroke-[2.25]")} aria-hidden />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
