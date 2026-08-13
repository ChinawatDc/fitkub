"use client";

import { usePathname } from "next/navigation";
import { BottomNav } from "@/components/liff/bottom-nav";
import { cn } from "@/lib/utils";

function showBottomNav(pathname: string) {
  if (pathname.startsWith("/liff/verify")) return false;
  if (pathname.startsWith("/liff/onboarding")) return false;
  if (pathname.startsWith("/liff/admin")) return false;
  if (/^\/liff\/food\/[^/]+\/edit/.test(pathname)) return false;
  return true;
}

export function LiffShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const withNav = showBottomNav(pathname);

  return (
    <div className={cn("mx-auto min-h-dvh max-w-md px-4", withNav ? "pb-28" : "pb-8")}>
      {children}
      {withNav ? <BottomNav /> : null}
    </div>
  );
}
