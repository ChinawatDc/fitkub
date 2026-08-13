"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { fetchAuthed, isLineTokenExpiredPayload } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { cn } from "@/lib/utils";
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
  planPeriodEnd?: string | null;
  lineGroupId: string;
  verificationExpiresAt: string | null;
  verifiedAt: string | null;
  createdAt: string;
};

type UserItem = {
  id: string;
  lineUserId: string;
  displayName: string | null;
  isAdmin?: boolean;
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

type SlipItem = {
  id: string;
  groupId: string;
  groupName: string | null;
  lineGroupId: string;
  groupPlan: string;
  userId: string;
  displayName: string | null;
  lineUserId: string;
  requestedPlan: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  imageUrl: string | null;
};

type TabId = "overview" | "groups" | "users" | "food" | "slips" | "tools";

const NAV: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "groups", label: "Groups" },
  { id: "users", label: "Users" },
  { id: "food", label: "Food" },
  { id: "slips", label: "Slips" },
  { id: "tools", label: "Tools" },
];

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
  const [slips, setSlips] = useState<SlipItem[]>([]);
  const [cronMsg, setCronMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [userQ, setUserQ] = useState("");
  const [foodQ, setFoodQ] = useState("");
  const [foodTrash, setFoodTrash] = useState(false);
  const [tab, setTab] = useState<TabId>("overview");
  const [healthOk, setHealthOk] = useState<boolean | null>(null);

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
        const [g, u, f, s] = await Promise.all([
          fetchAuthed("/api/admin/groups", {}, authHeaders, reLogin),
          fetchAuthed(userUrl, {}, authHeaders, reLogin),
          fetchAuthed(foodUrl, {}, authHeaders, reLogin),
          fetchAuthed("/api/admin/payment-slips?status=pending", {}, authHeaders, reLogin),
        ]);
        if (!g || !u || !f || !s) return;
        const oData = await o.json();
        const gData = await g.json();
        const uData = await u.json();
        const fData = await f.json();
        const sData = await s.json();
        setOverview(oData);
        setGroups(gData.items || []);
        setUsers(uData.items || []);
        setFoods(fData.items || []);
        setSlips(sData.items || []);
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
    if (!ready || forbidden) return;
    void load();
  }, [foodTrash]); // eslint-disable-line react-hooks/exhaustive-deps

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

  async function setUserAdmin(userId: string, isAdmin: boolean) {
    setBusy(true);
    try {
      const res = await fetchAuthed(
        "/api/admin/users",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ userId, isAdmin }),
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

  async function reviewSlip(slipId: string, action: "approve" | "reject") {
    let adminNote: string | undefined;
    if (action === "reject") {
      const note = window.prompt("เหตุผลที่ปฏิเสธ");
      if (!note?.trim()) return;
      adminNote = note.trim();
    }
    setBusy(true);
    try {
      const res = await fetchAuthed(
        "/api/admin/payment-slips",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ slipId, action, adminNote }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "review failed");
      setCronMsg(action === "approve" ? "อนุมัติสลิปแล้ว" : "ปฏิเสธสลิปแล้ว");
      await load();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "review failed");
    } finally {
      setBusy(false);
    }
  }

  async function setGroupPlan(groupId: string, plan: "free" | "go" | "plus" | "pro") {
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
        <p className="text-sm text-stone-600">เปิดผ่าน LINE LIFF (path `/liff/admin`)</p>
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
        <Alert variant="error">ไม่มีสิทธิ์ admin (users.is_admin)</Alert>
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
            <p className="text-xs tracking-[0.14em] text-stone-500">BACK OFFICE</p>
            <p className="font-semibold text-emerald-950">FitKub Admin</p>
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
              health
            </span>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2 md:hidden">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium",
                tab === item.id
                  ? "bg-emerald-800 text-white"
                  : "bg-stone-100 text-stone-600",
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <aside className="hidden w-44 shrink-0 md:block">
          <nav className="sticky top-24 flex flex-col gap-1 rounded-2xl border border-stone-200 bg-white p-2">
            {NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "rounded-xl px-3 py-2.5 text-left text-sm font-medium",
                  tab === item.id
                    ? "bg-emerald-800 text-white"
                    : "text-stone-600 hover:bg-stone-50",
                )}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 flex flex-col gap-4">
          {loadError && <Alert variant="error">{loadError}</Alert>}
          {loading && !overview ? <DataLoading label="กำลังโหลดแอดมิน…" /> : null}

          {tab === "overview" ? (
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card className="flex flex-col gap-1 border-stone-200 bg-white">
                <CardDescription>กลุ่ม</CardDescription>
                <p className="text-2xl font-semibold">{overview?.groupsTotal ?? "—"}</p>
              </Card>
              <Card className="flex flex-col gap-1 border-stone-200 bg-white">
                <CardDescription>active</CardDescription>
                <p className="text-2xl font-semibold">{overview?.statusCounts?.active ?? 0}</p>
              </Card>
              <Card className="flex flex-col gap-1 border-stone-200 bg-white">
                <CardDescription>ผู้ใช้ / onboard</CardDescription>
                <p className="text-2xl font-semibold">
                  {overview?.usersTotal ?? "—"} / {overview?.onboardedTotal ?? "—"}
                </p>
              </Card>
              <Card className="flex flex-col gap-1 border-stone-200 bg-white">
                <CardDescription>อาหารวันนี้</CardDescription>
                <p className="text-2xl font-semibold">{overview?.foodToday ?? "—"}</p>
              </Card>
              <p className="col-span-2 text-xs text-stone-500 lg:col-span-4">
                แผนวันที่{" "}
                {overview?.planDate ? isoToThaiDisplay(overview.planDate) : "—"}
              </p>
            </section>
          ) : null}

          {tab === "slips" ? (
            <Card className="flex flex-col gap-3 border-stone-200 bg-white">
              <CardTitle>สลิปรอตรวจ ({slips.length})</CardTitle>
              <CardDescription>อนุมัติแล้วจะตั้งแผนกลุ่มตามที่ขอ (+30 วัน)</CardDescription>
              {cronMsg ? <Alert variant="info">{cronMsg}</Alert> : null}
              <ul className="flex flex-col gap-4">
                {slips.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-col gap-3 rounded-2xl border border-stone-200 p-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-col gap-0.5 text-sm">
                        <span className="font-medium">
                          {s.groupName || s.lineGroupId} → {s.requestedPlan.toUpperCase()}
                        </span>
                        <span className="text-xs text-stone-500">
                          จาก {s.displayName || s.lineUserId} · แผนปัจจุบัน {s.groupPlan}
                          {s.createdAt ? ` · ${isoToThaiDisplay(s.createdAt)}` : ""}
                        </span>
                      </div>
                      <Badge variant="estimate">{s.status}</Badge>
                    </div>
                    {s.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.imageUrl}
                        alt="สลิปโอน"
                        className="max-h-64 w-full rounded-xl object-contain bg-stone-50"
                      />
                    ) : (
                      <p className="text-xs text-stone-500">ไม่มีรูป / โหลดไม่สำเร็จ</p>
                    )}
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        className="text-sm font-medium text-emerald-800 underline"
                        onClick={() => void reviewSlip(s.id, "approve")}
                      >
                        อนุมัติและเปิดแผน
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="text-sm font-medium text-red-700 underline"
                        onClick={() => void reviewSlip(s.id, "reject")}
                      >
                        ปฏิเสธ
                      </button>
                    </div>
                  </li>
                ))}
                {slips.length === 0 ? (
                  <p className="text-sm text-stone-500">ไม่มีสลิปรอตรวจ</p>
                ) : null}
              </ul>
            </Card>
          ) : null}

          {tab === "tools" ? (
            <Card className="flex flex-col gap-3 border-stone-200 bg-white">
              <CardTitle>Cron tools</CardTitle>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Button disabled={busy} onClick={() => void runCron("daily-plan")}>
                  {busy ? "กำลังทำงาน…" : "daily-plan"}
                </Button>
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void runCron("verify-expiry")}
                >
                  verify-expiry
                </Button>
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void runCron("habit-evening")}
                >
                  habit-evening
                </Button>
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void runCron("weekly-summary")}
                >
                  weekly-summary
                </Button>
              </div>
              {cronMsg && <p className="text-sm text-stone-700">{cronMsg}</p>}
            </Card>
          ) : null}

          {tab === "groups" ? (
            <Card className="flex flex-col gap-3 border-stone-200 bg-white">
              <CardTitle>กลุ่ม</CardTitle>
              <ul className="flex flex-col gap-2 text-sm">
                {groups.map((g) => (
                  <li
                    key={g.id}
                    className="flex flex-col gap-2 rounded-2xl border border-stone-200 px-3 py-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium">{g.groupName || g.lineGroupId}</span>
                        <span className="text-xs text-stone-500">plan {g.plan || "free"}</span>
                      </div>
                      {statusBadge(g.status)}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-xs text-stone-500">ตั้งแผน</label>
                      <select
                        className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
                        disabled={busy}
                        value={g.plan || "free"}
                        onChange={(e) =>
                          void setGroupPlan(
                            g.id,
                            e.target.value as "free" | "go" | "plus" | "pro",
                          )
                        }
                      >
                        <option value="free">free</option>
                        <option value="go">go</option>
                        <option value="plus">plus</option>
                        <option value="pro">pro</option>
                      </select>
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
          ) : null}

          {tab === "users" ? (
            <Card className="flex flex-col gap-3 border-stone-200 bg-white">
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
                    className="flex flex-col gap-2 rounded-2xl border border-stone-200 px-3 py-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium">{u.displayName || u.lineUserId}</span>
                        <span className="text-xs text-stone-500">
                          {u.currentWeightKg ?? "—"} → {u.targetWeightKg ?? "—"} kg
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {u.isAdmin ? <Badge variant="confirmed">admin</Badge> : null}
                        <Badge variant={u.onboardingCompleted ? "confirmed" : "estimate"}>
                          {u.onboardingCompleted ? "onboarded" : "pending"}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        className="text-left text-xs text-emerald-800 underline"
                        onClick={() => void setUserAdmin(u.id, !u.isAdmin)}
                      >
                        {u.isAdmin ? "ถอด admin" : "ตั้งเป็น admin"}
                      </button>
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
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {tab === "food" ? (
            <Card className="flex flex-col gap-3 border-stone-200 bg-white">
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
                  onClick={() => setFoodTrash((v) => !v)}
                >
                  {foodTrash ? "ดูรายการปกติ" : "ถังขยะ"}
                </Button>
              </div>
              <ul className="flex flex-col gap-2 text-sm">
                {foods.map((f) => (
                  <li
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 px-3 py-2.5"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{f.foodName || "…"}</span>
                      <span className="text-xs text-stone-500">
                        {f.displayName || "—"} · ~{f.calories ?? "?"} แคลอรี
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
          ) : null}
        </main>
      </div>
    </div>
  );
}
