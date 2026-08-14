"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { ADMIN_NAV } from "@/lib/admin/labels";
import { fetchAuthed, isLineTokenExpiredPayload } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { cn } from "@/lib/utils";

function navActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { ready, error, profile, authHeaders, reLogin } = useLiff();
  const [forbidden, setForbidden] = useState(false);
  const [checking, setChecking] = useState(true);
  const [healthOk, setHealthOk] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/health")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setHealthOk(Boolean(d?.ok));
      })
      .catch(() => {
        if (!cancelled) setHealthOk(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function gate() {
      setChecking(true);
      const res = await fetchAuthed("/api/admin/overview", {}, authHeaders, reLogin);
      if (!res || cancelled) return;
      if (res.status === 403) {
        setForbidden(true);
        setChecking(false);
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (isLineTokenExpiredPayload(data)) {
          reLogin();
          return;
        }
      }
      if (!cancelled) {
        setForbidden(false);
        setChecking(false);
      }
    }
    void gate();
    return () => {
      cancelled = true;
    };
  }, [ready, authHeaders, reLogin]);

  if (error) {
    return (
      <main className="flex flex-col gap-6 p-6">
        <Alert variant="error">{error}</Alert>
        <p className="text-sm text-stone-600">เปิดผ่าน LINE LIFF ที่ `/liff/admin`</p>
      </main>
    );
  }
  if (!ready) {
    return (
      <main className="flex flex-col gap-6 p-6">
        <LiffInitLoading />
      </main>
    );
  }
  if (checking) {
    return (
      <main className="flex flex-col gap-6 p-6">
        <DataLoading label="กำลังตรวจสิทธิ์ผู้ดูแล…" />
      </main>
    );
  }
  if (forbidden) {
    return (
      <main className="flex flex-col gap-6 p-6">
        <Alert variant="error">ไม่มีสิทธิ์ผู้ดูแล</Alert>
        <Link href="/liff/dashboard" className="text-emerald-800 underline">
          กลับหน้าผู้ใช้
        </Link>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-stone-100 text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xs tracking-[0.14em] text-stone-500">หลังบ้าน</p>
            <p className="font-semibold text-emerald-950">ฟิตครับ</p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-stone-600 sm:inline">{profile?.displayName}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-2.5 py-1 text-xs">
              <span
                className={cn(
                  "size-2 rounded-full",
                  healthOk === true && "bg-emerald-500",
                  healthOk === false && "bg-red-500",
                  healthOk === null && "bg-stone-300",
                )}
              />
              สถานะระบบ
            </span>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2 md:hidden">
          {ADMIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium",
                navActive(pathname, item.href, item.exact)
                  ? "bg-emerald-800 text-white"
                  : "bg-stone-100 text-stone-600",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <aside className="hidden w-44 shrink-0 md:block">
          <nav className="sticky top-24 flex flex-col gap-1 rounded-2xl border border-stone-200 bg-white p-2">
            {ADMIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-xl px-3 py-2.5 text-left text-sm font-medium",
                  navActive(pathname, item.href, item.exact)
                    ? "bg-emerald-800 text-white"
                    : "text-stone-600 hover:bg-stone-50",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
