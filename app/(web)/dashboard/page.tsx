"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { fetchAuthed, isLineTokenExpiredPayload } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay, toThaiDisplay } from "@/lib/thai-date";

type Overview = {
  groupsTotal: number;
  statusCounts: Record<string, number>;
  usersTotal: number;
  onboardedTotal: number;
  foodToday: number;
  planDate: string;
};

type GroupItem = {
  id: string;
  groupName: string | null;
  status: string;
  plan?: string;
  lineGroupId: string;
  verificationExpiresAt: string | null;
  verifiedAt: string | null;
  createdAt: string;
};

type UserItem = {
  id: string;
  lineUserId: string;
  displayName: string | null;
  onboardingCompleted: boolean;
  currentWeightKg: string | null;
  targetWeightKg: string | null;
};

type FoodItem = {
  id: string;
  foodName: string | null;
  calories: string | null;
  mealType: string | null;
  isConfirmed: boolean;
  loggedAt: string;
  displayName: string | null;
};

function statusBadge(status: string) {
  if (status === "active") return <Badge variant="confirmed">{status}</Badge>;
  if (status === "pending_verification") return <Badge variant="estimate">{status}</Badge>;
  return <Badge variant="muted">{status}</Badge>;
}

export default function AdminDashboardPage() {
  const { ready, error, profile, authHeaders, reLogin } = useLiff();
  const [forbidden, setForbidden] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [cronMsg, setCronMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    setForbidden(false);
    const o = await fetchAuthed("/api/admin/overview", {}, authHeaders, reLogin);
    if (!o) return;
    if (o.status === 403) {
      setForbidden(true);
      return;
    }
    if (!o.ok) {
      const data = await o.json().catch(() => ({}));
      if (isLineTokenExpiredPayload(data)) {
        reLogin();
        return;
      }
      throw new Error((data as { error?: string }).error || `overview ${o.status}`);
    }
    const [g, u, f] = await Promise.all([
      fetchAuthed("/api/admin/groups", {}, authHeaders, reLogin),
      fetchAuthed("/api/admin/users", {}, authHeaders, reLogin),
      fetchAuthed("/api/admin/food-logs", {}, authHeaders, reLogin),
    ]);
    if (!g || !u || !f) return;
    const oData = await o.json();
    const gData = await g.json();
    const uData = await u.json();
    const fData = await f.json();
    setOverview(oData);
    setGroups(gData.items || []);
    setUsers(uData.items || []);
    setFoods(fData.items || []);
  }, [authHeaders, reLogin]);

  useEffect(() => {
    if (!ready) return;
    void load().catch((e) => setLoadError(e instanceof Error ? e.message : "load failed"));
  }, [ready, load]);

  async function runCron(
    job: "daily-plan" | "verify-expiry" | "habit-evening" | "weekly-summary",
  ) {
    setBusy(true);
    setCronMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/admin/cron",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ job }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "cron failed");
      setCronMsg(`${job} เสร็จแล้ว`);
      await load();
    } catch (e) {
      setCronMsg(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  async function setGroupPlan(groupId: string, plan: "free" | "pro") {
    setBusy(true);
    try {
      const res = await fetchAuthed(
        "/api/admin/groups",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ groupId, plan }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "update failed");
      await load();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "update failed");
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 py-10">
        <Alert variant="error">{error}</Alert>
        <p className="text-sm text-stone-600">
          เปิดหน้านี้ใน LINE LIFF หรือเบราว์เซอร์ที่ login LINE ได้ (ต้องมี NEXT_PUBLIC_LIFF_ID)
        </p>
      </main>
    );
  }

  if (!ready) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 py-10">
        <p className="text-stone-500">กำลังเข้าสู่ระบบ LINE…</p>
      </main>
    );
  }

  if (forbidden) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 py-10">
        <h1 className="text-2xl font-semibold text-emerald-900">FitKub Admin</h1>
        <Alert variant="error">ไม่มีสิทธิ์เข้าหน้านี้ (LINE user ไม่อยู่ใน ADMIN_LINE_USER_IDS)</Alert>
        <p className="text-sm text-stone-600">เข้าสู่ระบบเป็น: {profile?.displayName}</p>
        <Link href="/liff/dashboard" className="text-emerald-800 underline">
          ไป LIFF ผู้ใช้
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-[family-name:var(--font-fitkub-display)] text-3xl font-semibold text-emerald-900">
          FitKub Admin
        </h1>
        <p className="text-sm text-stone-600">
          {profile?.displayName} · {overview?.planDate ? isoToThaiDisplay(overview.planDate) : "—"}
        </p>
      </header>

      {loadError && <Alert variant="error">{loadError}</Alert>}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex flex-col gap-1 border-0 bg-[var(--foam)]">
          <CardDescription>กลุ่มทั้งหมด</CardDescription>
          <p className="text-2xl font-semibold">{overview?.groupsTotal ?? "—"}</p>
        </Card>
        <Card className="flex flex-col gap-1">
          <CardDescription>active</CardDescription>
          <p className="text-2xl font-semibold">{overview?.statusCounts?.active ?? 0}</p>
        </Card>
        <Card className="flex flex-col gap-1">
          <CardDescription>ผู้ใช้ / onboarded</CardDescription>
          <p className="text-2xl font-semibold">
            {overview?.usersTotal ?? "—"} / {overview?.onboardedTotal ?? "—"}
          </p>
        </Card>
        <Card className="flex flex-col gap-1">
          <CardDescription>อาหารวันนี้</CardDescription>
          <p className="text-2xl font-semibold">{overview?.foodToday ?? "—"}</p>
        </Card>
      </section>

      <Card className="flex flex-col gap-3">
        <CardTitle>Cron</CardTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button disabled={busy} onClick={() => void runCron("daily-plan")}>
            ยิง daily-plan
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void runCron("verify-expiry")}
          >
            ยิง verify-expiry
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void runCron("habit-evening")}
          >
            ยิง habit-evening
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void runCron("weekly-summary")}
          >
            ยิง weekly-summary
          </Button>
        </div>
        {cronMsg && <p className="text-sm text-stone-700">{cronMsg}</p>}
      </Card>

      <Card className="flex flex-col gap-3">
        <CardTitle>กลุ่มล่าสุด</CardTitle>
        <ul className="flex flex-col gap-2 text-sm">
          {groups.map((g) => (
            <li
              key={g.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-100/80 px-3 py-2.5"
            >
              <div className="flex flex-col gap-0.5">
                <span className="font-medium">{g.groupName || g.lineGroupId}</span>
                <span className="text-xs text-stone-500">
                  {g.lineGroupId} · plan {g.plan || "free"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  className="text-xs text-emerald-800 underline"
                  onClick={() =>
                    void setGroupPlan(g.id, g.plan === "pro" ? "free" : "pro")
                  }
                >
                  {g.plan === "pro" ? "→ free" : "→ pro"}
                </button>
                {statusBadge(g.status)}
              </div>
            </li>
          ))}
          {groups.length === 0 && <p className="text-stone-500">ยังไม่มีกลุ่ม</p>}
        </ul>
      </Card>

      <Card className="flex flex-col gap-3">
        <CardTitle>ผู้ใช้</CardTitle>
        <ul className="flex flex-col gap-2 text-sm">
          {users.map((u) => (
            <li
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-100/80 px-3 py-2.5"
            >
              <div className="flex flex-col gap-0.5">
                <span className="font-medium">{u.displayName || u.lineUserId}</span>
                <span className="text-xs text-stone-500">
                  {u.currentWeightKg ?? "—"} → {u.targetWeightKg ?? "—"} kg
                </span>
              </div>
              <Badge variant={u.onboardingCompleted ? "confirmed" : "estimate"}>
                {u.onboardingCompleted ? "onboarded" : "pending"}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="flex flex-col gap-3">
        <CardTitle>อาหารล่าสุด</CardTitle>
        <ul className="flex flex-col gap-2 text-sm">
          {foods.map((f) => (
            <li
              key={f.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-100/80 px-3 py-2.5"
            >
              <div className="flex flex-col gap-0.5">
                <span className="font-medium">{f.foodName || "…"}</span>
                <span className="text-xs text-stone-500">
                  {f.displayName || "—"} · ~{f.calories ?? "?"} kcal
                  {f.loggedAt ? ` · ${toThaiDisplay(f.loggedAt)}` : ""}
                </span>
              </div>
              <Badge variant={f.isConfirmed ? "confirmed" : "estimate"}>
                {f.isConfirmed ? "ยืนยันแล้ว" : "ประมาณการ"}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="flex flex-col gap-2">
        <CardTitle>ลิงก์ LIFF</CardTitle>
        <div className="flex flex-col gap-2 text-sm">
          <Link className="text-emerald-800 underline" href="/liff/dashboard">
            วันนี้
          </Link>
          <Link className="text-emerald-800 underline" href="/liff/food">
            อาหาร
          </Link>
          <Link className="text-emerald-800 underline" href="/liff/weight">
            น้ำหนัก
          </Link>
          <Link className="text-emerald-800 underline" href="/liff/profile">
            โปรไฟล์
          </Link>
          <Link className="text-emerald-800 underline" href="/api/health">
            /api/health
          </Link>
        </div>
      </Card>
    </main>
  );
}
