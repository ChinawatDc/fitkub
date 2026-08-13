"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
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

export default function LiffAdminPage() {
  const { ready, error, profile, authHeaders, reLogin } = useLiff();
  const [forbidden, setForbidden] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [cronMsg, setCronMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [userQ, setUserQ] = useState("");
  const [foodQ, setFoodQ] = useState("");
  const [foodTrash, setFoodTrash] = useState(false);

  const load = useCallback(
    async (opts?: { userQ?: string; foodQ?: string }) => {
      setLoadError(null);
      setForbidden(false);
      setLoading(true);
      try {
        const uq = opts?.userQ ?? userQ;
        const fq = opts?.foodQ ?? foodQ;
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
        const userUrl = uq
          ? `/api/admin/users?q=${encodeURIComponent(uq)}`
          : "/api/admin/users";
        const foodUrl = (() => {
          const p = new URLSearchParams();
          if (fq) p.set("q", fq);
          if (foodTrash) p.set("trash", "1");
          const qs = p.toString();
          return qs ? `/api/admin/food-logs?${qs}` : "/api/admin/food-logs";
        })();
        const [g, u, f] = await Promise.all([
          fetchAuthed("/api/admin/groups", {}, authHeaders, reLogin),
          fetchAuthed(userUrl, {}, authHeaders, reLogin),
          fetchAuthed(foodUrl, {}, authHeaders, reLogin),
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
      } finally {
        setLoading(false);
      }
    },
    [authHeaders, reLogin, userQ, foodQ, foodTrash],
  );

  useEffect(() => {
    if (!ready) return;
    void load().catch((e) => {
      setLoadError(e instanceof Error ? e.message : "load failed");
      setLoading(false);
    });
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

  async function pushPlanForUser(userId: string) {
    setBusy(true);
    setCronMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/admin/cron",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ job: "daily-plan-user", userId }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "push failed");
      setCronMsg("ส่งแผน 1:1 แล้ว");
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

  async function groupAction(groupId: string, action: "leave" | "reject") {
    const label = action === "leave" ? "ออกจากกลุ่ม" : "reject กลุ่ม";
    if (!window.confirm(`ยืนยัน${label}?`)) return;
    setBusy(true);
    try {
      const res = await fetchAuthed(
        "/api/admin/groups",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ groupId, action }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "action failed");
      await load();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "action failed");
    } finally {
      setBusy(false);
    }
  }

  async function deleteFood(id: string) {
    if (!window.confirm(foodTrash ? "ลบถาวร (รวมรูป R2)?" : "ย้ายมื้อนี้ไปถังขยะ?")) return;
    setBusy(true);
    try {
      const res = await fetchAuthed(
        "/api/admin/food-logs",
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ id, purge: foodTrash }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "delete failed");
      await load();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "delete failed");
    } finally {
      setBusy(false);
    }
  }

  async function restoreFood(id: string) {
    setBusy(true);
    try {
      const res = await fetchAuthed(
        "/api/admin/food-logs",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ id, action: "restore" }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "restore failed");
      await load();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "restore failed");
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <Alert variant="error">{error}</Alert>
        <p className="text-sm text-stone-600">
          เปิดผ่าน LINE LIFF (path `/liff/admin`) — ต้องมี NEXT_PUBLIC_LIFF_ID
        </p>
      </main>
    );
  }
  if (!ready) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <LiffInitLoading />
      </main>
    );
  }

  if (forbidden) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <PageHeader title="FitKub Admin" subtitle={profile?.displayName} />
        <Alert variant="error">ไม่มีสิทธิ์ (ไม่อยู่ใน ADMIN_LINE_USER_IDS)</Alert>
        <Link href="/liff/dashboard" className="text-emerald-800 underline">
          ไป LIFF ผู้ใช้
        </Link>
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader
        title="FitKub Admin"
        subtitle={`${profile?.displayName ?? ""} · ${overview?.planDate ? isoToThaiDisplay(overview.planDate) : "—"}`}
      />

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading && !overview ? <DataLoading label="กำลังโหลดแอดมิน…" /> : null}

      {!loading || overview ? (
        <>
          <section className="grid grid-cols-2 gap-3">
            <Card className="flex flex-col gap-1 border-0 bg-[var(--foam)]">
              <CardDescription>กลุ่ม</CardDescription>
              <p className="text-2xl font-semibold">{overview?.groupsTotal ?? "—"}</p>
            </Card>
            <Card className="flex flex-col gap-1">
              <CardDescription>active</CardDescription>
              <p className="text-2xl font-semibold">{overview?.statusCounts?.active ?? 0}</p>
            </Card>
            <Card className="flex flex-col gap-1">
              <CardDescription>ผู้ใช้ / onboard</CardDescription>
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
            <div className="grid gap-3 grid-cols-1">
              <Button disabled={busy} onClick={() => void runCron("daily-plan")}>
                {busy ? "กำลังทำงาน…" : "ยิง daily-plan (ทุกคน)"}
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
            <CardTitle>กลุ่ม</CardTitle>
            <ul className="flex flex-col gap-2 text-sm">
              {groups.map((g) => (
                <li
                  key={g.id}
                  className="flex flex-col gap-2 rounded-2xl border border-emerald-100/80 px-3 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{g.groupName || g.lineGroupId}</span>
                      <span className="text-xs text-stone-500">
                        plan {g.plan || "free"}
                      </span>
                    </div>
                    {statusBadge(g.status)}
                  </div>
                  <div className="flex flex-wrap gap-2">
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
                    <button
                      type="button"
                      disabled={busy}
                      className="text-xs text-amber-800 underline"
                      onClick={() => void groupAction(g.id, "leave")}
                    >
                      leave
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="text-xs text-red-700 underline"
                      onClick={() => void groupAction(g.id, "reject")}
                    >
                      reject
                    </button>
                  </div>
                </li>
              ))}
              {groups.length === 0 && <p className="text-stone-500">ยังไม่มีกลุ่ม</p>}
            </ul>
          </Card>

          <Card className="flex flex-col gap-3">
            <CardTitle>ผู้ใช้</CardTitle>
            <div className="flex gap-2">
              <Input
                placeholder="ค้นหาชื่อ / LINE id"
                value={userQ}
                onChange={(e) => setUserQ(e.target.value)}
              />
              <Button
                type="button"
                className="w-auto shrink-0 px-4"
                disabled={busy}
                onClick={() => void load({ userQ })}
              >
                ค้น
              </Button>
            </div>
            <ul className="flex flex-col gap-2 text-sm">
              {users.map((u) => (
                <li
                  key={u.id}
                  className="flex flex-col gap-2 rounded-2xl border border-emerald-100/80 px-3 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{u.displayName || u.lineUserId}</span>
                      <span className="text-xs text-stone-500">
                        {u.currentWeightKg ?? "—"} → {u.targetWeightKg ?? "—"} kg
                      </span>
                    </div>
                    <Badge variant={u.onboardingCompleted ? "confirmed" : "estimate"}>
                      {u.onboardingCompleted ? "onboarded" : "pending"}
                    </Badge>
                  </div>
                  {u.onboardingCompleted ? (
                    <button
                      type="button"
                      disabled={busy}
                      className="text-left text-xs text-emerald-800 underline"
                      onClick={() => void pushPlanForUser(u.id)}
                    >
                      ส่งแผนวันนี้ (1:1)
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col gap-3">
            <CardTitle>{foodTrash ? "ถังขยะอาหาร" : "อาหารล่าสุด"}</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Input
                placeholder="ค้นหาชื่ออาหาร / คน"
                value={foodQ}
                onChange={(e) => setFoodQ(e.target.value)}
              />
              <Button
                type="button"
                className="w-auto shrink-0 px-4"
                disabled={busy}
                onClick={() => void load({ foodQ })}
              >
                ค้น
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="w-auto shrink-0 px-4"
                disabled={busy}
                onClick={() => {
                  setFoodTrash((v) => !v);
                }}
              >
                {foodTrash ? "ดูรายการปกติ" : "ถังขยะ"}
              </Button>
            </div>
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
                  <div className="flex items-center gap-2">
                    <Badge variant={f.isConfirmed ? "confirmed" : "estimate"}>
                      {f.isConfirmed ? "ยืนยัน" : "ประมาณ"}
                    </Badge>
                    {foodTrash ? (
                      <button
                        type="button"
                        disabled={busy}
                        className="text-xs text-emerald-800 underline"
                        onClick={() => void restoreFood(f.id)}
                      >
                        กู้คืน
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={busy}
                      className="text-xs text-red-700 underline"
                      onClick={() => void deleteFood(f.id)}
                    >
                      {foodTrash ? "ลบถาวร" : "ลบ"}
                    </button>
                  </div>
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
              <Link className="text-emerald-800 underline" href="/api/health">
                /api/health
              </Link>
            </div>
          </Card>
        </>
      ) : null}
    </main>
  );
}
