"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/field";
import { DataLoading } from "@/components/liff/page-loading";
import { groupStatusLabel, planLabel } from "@/lib/admin/labels";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";

type Profile = {
  birthDate: string | null;
  gender: string | null;
  heightCm: string | null;
  startingWeightKg: string | null;
  currentWeightKg: string | null;
  targetWeightKg: string | null;
  activityLevel: string | null;
  onboardingCompleted: boolean;
};

type Detail = {
  user: {
    id: string;
    lineUserId: string;
    displayName: string | null;
    isAdmin: boolean;
  };
  profile: Profile | null;
  groups: Array<{
    id: string;
    groupName: string | null;
    status: string;
    plan: string;
    role: string;
  }>;
};

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { authHeaders, reLogin } = useLiff();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    heightCm: "",
    currentWeightKg: "",
    targetWeightKg: "",
    startingWeightKg: "",
    birthDate: "",
    gender: "",
    activityLevel: "",
  });

  const load = useCallback(async () => {
    setError(null);
    const res = await fetchAuthed(`/api/admin/users/${id}`, {}, authHeaders, reLogin);
    if (!res) return;
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "โหลดไม่สำเร็จ");
      setLoading(false);
      return;
    }
    setDetail(data);
    const p = data.profile as Profile | null;
    setForm({
      heightCm: p?.heightCm ? String(Number(p.heightCm)) : "",
      currentWeightKg: p?.currentWeightKg ? String(Number(p.currentWeightKg)) : "",
      targetWeightKg: p?.targetWeightKg ? String(Number(p.targetWeightKg)) : "",
      startingWeightKg: p?.startingWeightKg ? String(Number(p.startingWeightKg)) : "",
      birthDate: p?.birthDate || "",
      gender: p?.gender || "",
      activityLevel: p?.activityLevel || "",
    });
    setLoading(false);
  }, [id, authHeaders, reLogin]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveProfile() {
    setBusy(true);
    setMsg(null);
    setError(null);
    try {
      const res = await fetchAuthed(
        `/api/admin/users/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({
            heightCm: form.heightCm ? Number(form.heightCm) : null,
            currentWeightKg: form.currentWeightKg ? Number(form.currentWeightKg) : null,
            targetWeightKg: form.targetWeightKg ? Number(form.targetWeightKg) : null,
            startingWeightKg: form.startingWeightKg ? Number(form.startingWeightKg) : null,
            birthDate: form.birthDate || undefined,
            gender: form.gender || null,
            activityLevel: form.activityLevel || null,
          }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "บันทึกไม่สำเร็จ");
      setMsg("บันทึกโปรไฟล์แล้ว");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function toggleAdmin() {
    if (!detail) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetchAuthed(
        `/api/admin/users/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ isAdmin: !detail.user.isAdmin }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปเดตไม่สำเร็จ");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "อัปเดตไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function pushPlan() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/admin/cron",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ job: "daily-plan-user", userId: id }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ส่งแผนไม่สำเร็จ");
      setMsg("ส่งแผนวันนี้ในแชทส่วนตัวแล้ว");
    } catch (e) {
      setError(e instanceof Error ? e.message : "ส่งแผนไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="flex flex-col gap-4">
        <DataLoading label="กำลังโหลดผู้ใช้…" />
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-4">
      <Link href="/liff/admin/users" className="text-sm text-emerald-800 underline">
        กลับรายการผู้ใช้
      </Link>
      {error ? <Alert variant="error">{error}</Alert> : null}
      {msg ? <Alert variant="info">{msg}</Alert> : null}

      {detail ? (
        <Card className="flex flex-col gap-2 border-stone-200 bg-white">
          <CardTitle>{detail.user.displayName || detail.user.lineUserId}</CardTitle>
          <CardDescription>LINE ID: {detail.user.lineUserId}</CardDescription>
          <div className="flex flex-wrap gap-2">
            {detail.user.isAdmin ? <Badge variant="confirmed">ผู้ดูแล</Badge> : null}
            <Badge variant={detail.profile?.onboardingCompleted ? "confirmed" : "estimate"}>
              {detail.profile?.onboardingCompleted ? "ตั้งโปรไฟล์แล้ว" : "ยังไม่ครบ"}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              disabled={busy}
              className="text-sm text-emerald-800 underline"
              onClick={() => void toggleAdmin()}
            >
              {detail.user.isAdmin ? "ถอดสิทธิ์ผู้ดูแล" : "ตั้งเป็นผู้ดูแล"}
            </button>
            {detail.profile?.onboardingCompleted ? (
              <button
                type="button"
                disabled={busy}
                className="text-sm text-emerald-800 underline"
                onClick={() => void pushPlan()}
              >
                ส่งแผนวันนี้ (แชทส่วนตัว)
              </button>
            ) : null}
          </div>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3 border-stone-200 bg-white">
        <CardTitle>แก้โปรไฟล์</CardTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label>ส่วนสูง (ซม.)</Label>
            <Input
              inputMode="decimal"
              value={form.heightCm}
              onChange={(e) => setForm((f) => ({ ...f, heightCm: e.target.value }))}
            />
          </div>
          <div>
            <Label>น้ำหนักปัจจุบัน (กก.)</Label>
            <Input
              inputMode="decimal"
              value={form.currentWeightKg}
              onChange={(e) => setForm((f) => ({ ...f, currentWeightKg: e.target.value }))}
            />
          </div>
          <div>
            <Label>น้ำหนักเริ่มต้น (กก.)</Label>
            <Input
              inputMode="decimal"
              value={form.startingWeightKg}
              onChange={(e) => setForm((f) => ({ ...f, startingWeightKg: e.target.value }))}
            />
          </div>
          <div>
            <Label>น้ำหนักเป้า (กก.)</Label>
            <Input
              inputMode="decimal"
              value={form.targetWeightKg}
              onChange={(e) => setForm((f) => ({ ...f, targetWeightKg: e.target.value }))}
            />
          </div>
          <div>
            <Label>วันเกิด (ค.ศ. YYYY-MM-DD)</Label>
            <Input
              value={form.birthDate}
              onChange={(e) => setForm((f) => ({ ...f, birthDate: e.target.value }))}
            />
          </div>
          <div>
            <Label>เพศ</Label>
            <Input
              value={form.gender}
              onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2">
            <Label>กิจกรรม</Label>
            <select
              className="w-full rounded-2xl border border-emerald-200/80 bg-white px-3 py-2.5"
              value={form.activityLevel}
              onChange={(e) => setForm((f) => ({ ...f, activityLevel: e.target.value }))}
            >
              <option value="">—</option>
              <option value="sedentary">นั่งทำงานเป็นหลัก</option>
              <option value="light">ออกกำลังเบา ๆ</option>
              <option value="moderate">ปานกลาง</option>
              <option value="active">หนัก</option>
              <option value="very_active">หนักมาก</option>
            </select>
          </div>
        </div>
        <Button type="button" disabled={busy} onClick={() => void saveProfile()}>
          {busy ? "กำลังบันทึก…" : "บันทึกโปรไฟล์"}
        </Button>
      </Card>

      <Card className="flex flex-col gap-2 border-stone-200 bg-white">
        <CardTitle>กลุ่มที่สังกัด</CardTitle>
        <ul className="flex flex-col gap-2">
          {detail?.groups.map((g) => (
            <li key={g.id}>
              <Link
                href={`/liff/admin/groups/${g.id}`}
                className="flex items-center justify-between rounded-xl border border-stone-200 px-3 py-2 text-sm hover:bg-stone-50"
              >
                <span>{g.groupName || g.id}</span>
                <span className="text-xs text-stone-500">
                  {groupStatusLabel(g.status)} · {planLabel(g.plan)} ·{" "}
                  {g.role === "owner" ? "เจ้าของกลุ่ม" : "สมาชิก"}
                </span>
              </Link>
            </li>
          ))}
          {detail && detail.groups.length === 0 ? (
            <p className="text-sm text-stone-500">ยังไม่ได้อยู่ในกลุ่ม</p>
          ) : null}
        </ul>
      </Card>
    </main>
  );
}
