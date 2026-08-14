"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { DataLoading } from "@/components/liff/page-loading";
import { groupStatusLabel, planLabel } from "@/lib/admin/labels";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";

type Member = {
  userId: string;
  role: string;
  displayName: string | null;
  lineUserId: string;
  onboardingCompleted: boolean;
};

type GroupDetail = {
  id: string;
  groupName: string | null;
  lineGroupId: string;
  status: string;
  plan: string;
  planPeriodEnd: string | null;
  verifiedAt: string | null;
  memberLimit: number;
};

type UserHit = {
  id: string;
  displayName: string | null;
  lineUserId: string;
};

export default function AdminGroupDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { authHeaders, reLogin } = useLiff();
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<UserHit[]>([]);

  const load = useCallback(async () => {
    setError(null);
    const res = await fetchAuthed(`/api/admin/groups/${id}`, {}, authHeaders, reLogin);
    if (!res) return;
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "โหลดไม่สำเร็จ");
      setLoading(false);
      return;
    }
    setGroup(data.group);
    setMembers(data.members || []);
    setLoading(false);
  }, [id, authHeaders, reLogin]);

  useEffect(() => {
    void load();
  }, [load]);

  async function searchUsers() {
    const res = await fetchAuthed(
      `/api/admin/users?q=${encodeURIComponent(q.trim())}`,
      {},
      authHeaders,
      reLogin,
    );
    if (!res) return;
    const data = await res.json();
    setHits(data.items || []);
  }

  async function setPlan(plan: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/admin/groups",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ groupId: id, plan }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "เปลี่ยนแผนไม่สำเร็จ");
      setMsg("เปลี่ยนแผนแล้ว");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "เปลี่ยนแผนไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function groupAction(action: "leave" | "reject") {
    const ok = window.confirm(
      action === "leave" ? "ให้ออกจากกลุ่ม LINE นี้?" : "ปฏิเสธกลุ่มนี้?",
    );
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetchAuthed(
        "/api/admin/groups",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ groupId: id, action }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ทำรายการไม่สำเร็จ");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ทำรายการไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function addMember(userId: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        `/api/admin/groups/${id}/members`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ userId }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "เพิ่มสมาชิกไม่สำเร็จ");
      setMsg("เพิ่มสมาชิกแล้ว");
      setHits([]);
      setQ("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "เพิ่มสมาชิกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(userId: string, name: string) {
    const lastOwner =
      members.filter((m) => m.role === "owner").length === 1 &&
      members.find((m) => m.userId === userId)?.role === "owner";
    const warn = lastOwner
      ? `คนนี้เป็นเจ้าของกลุ่มคนเดียว — ยืนยันถอด ${name}?`
      : `ถอด ${name} ออกจากกลุ่ม?`;
    if (!window.confirm(warn)) return;
    setBusy(true);
    try {
      const res = await fetchAuthed(
        `/api/admin/groups/${id}/members`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ userId }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ถอดสมาชิกไม่สำเร็จ");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ถอดสมาชิกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="flex flex-col gap-4">
        <DataLoading label="กำลังโหลดกลุ่ม…" />
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-4">
      <Link href="/liff/admin/groups" className="text-sm text-emerald-800 underline">
        กลับรายการกลุ่ม
      </Link>
      {error ? <Alert variant="error">{error}</Alert> : null}
      {msg ? <Alert variant="info">{msg}</Alert> : null}

      {group ? (
        <Card className="flex flex-col gap-3 border-stone-200 bg-white">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>{group.groupName || group.lineGroupId}</CardTitle>
              <CardDescription className="mt-1">LINE ID: {group.lineGroupId}</CardDescription>
            </div>
            <Badge variant={group.status === "active" ? "confirmed" : "estimate"}>
              {groupStatusLabel(group.status)}
            </Badge>
          </div>
          <p className="text-sm text-stone-600">
            แผน {planLabel(group.plan)} · สมาชิก {members.length}/{group.memberLimit}
            {group.planPeriodEnd
              ? ` · หมดอายุ ${isoToThaiDisplay(group.planPeriodEnd)}`
              : ""}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm text-stone-600">เปลี่ยนแผน</label>
            <select
              className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-sm"
              disabled={busy}
              value={group.plan || "free"}
              onChange={(e) => void setPlan(e.target.value)}
            >
              <option value="free">Free</option>
              <option value="go">Go</option>
              <option value="plus">Plus</option>
              <option value="pro">Pro</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              className="text-sm text-amber-800 underline"
              onClick={() => void groupAction("leave")}
            >
              ให้ออกจากกลุ่ม
            </button>
            <button
              type="button"
              disabled={busy}
              className="text-sm text-red-700 underline"
              onClick={() => void groupAction("reject")}
            >
              ปฏิเสธกลุ่ม
            </button>
          </div>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3 border-stone-200 bg-white">
        <CardTitle>สมาชิก</CardTitle>
        <ul className="flex flex-col gap-2">
          {members.map((m) => (
            <li
              key={m.userId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 px-3 py-2.5"
            >
              <div className="flex flex-col">
                <Link
                  href={`/liff/admin/users/${m.userId}`}
                  className="font-medium text-emerald-900 underline"
                >
                  {m.displayName || m.lineUserId}
                </Link>
                <span className="text-xs text-stone-500">
                  {m.role === "owner" ? "เจ้าของกลุ่ม" : "สมาชิก"}
                  {m.onboardingCompleted ? " · ตั้งโปรไฟล์แล้ว" : " · ยังไม่ครบ"}
                </span>
              </div>
              <button
                type="button"
                disabled={busy}
                className="text-xs text-red-700 underline"
                onClick={() => void removeMember(m.userId, m.displayName || m.lineUserId)}
              >
                ถอดออก
              </button>
            </li>
          ))}
          {members.length === 0 ? (
            <p className="text-sm text-stone-500">ยังไม่มีสมาชิก</p>
          ) : null}
        </ul>
      </Card>

      <Card className="flex flex-col gap-3 border-stone-200 bg-white">
        <CardTitle>เพิ่มสมาชิก</CardTitle>
        <CardDescription>ค้นผู้ใช้ที่มีในระบบแล้วเพิ่มเข้ากลุ่ม</CardDescription>
        <div className="flex gap-2">
          <Input
            placeholder="ค้นหาชื่อหรือ LINE ID"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Button
            type="button"
            className="w-auto shrink-0 px-4"
            disabled={busy || !q.trim()}
            onClick={() => void searchUsers()}
          >
            ค้นหา
          </Button>
        </div>
        <ul className="flex flex-col gap-2">
          {hits.map((u) => (
            <li
              key={u.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm"
            >
              <span>{u.displayName || u.lineUserId}</span>
              <button
                type="button"
                disabled={busy}
                className="text-emerald-800 underline"
                onClick={() => void addMember(u.id)}
              >
                เพิ่ม
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
