"use client";

import { usePathname } from "next/navigation";
import { BottomNav } from "@/components/liff/bottom-nav";
import { cn } from "@/lib/utils";

function showBottomNav(pathname: string) {
  if (pathname.startsWith("/liff/verify")) return false;
  if (pathname.startsWith("/liff/onboarding")) return false;
  if (pathname.startsWith("/liff/admin")) return false;
  if (/^\/liff\/food\/[^/]+\/edit/.test(pathname)) return false;
  if (/^\/liff\/exercise\/[^/]+\/edit/.test(pathname)) return false;
  return true;
}

export function LiffShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const withNav = showBottomNav(pathname);
  const isAdmin = pathname.startsWith("/liff/admin");

  return (
    <div
      className={cn(
        "min-h-dvh",
        isAdmin ? "max-w-none px-0" : "mx-auto max-w-md px-4",
        withNav ? "pb-28" : isAdmin ? "pb-0" : "pb-8",
      )}
    >
      {children}
      {withNav ? <BottomNav /> : null}
    </div>
  );
}
