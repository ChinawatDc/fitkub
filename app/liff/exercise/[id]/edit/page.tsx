"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";

export default function ExerciseEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ready, error, authHeaders, reLogin } = useLiff();
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    activityName: "",
    activityType: "other",
    durationMin: "",
    distanceKm: "",
    caloriesBurned: "",
    imageUrl: null as string | null,
  });

  const [lightbox, setLightbox] = useState(false);

  useEffect(() => {
    if (!ready || !id) return;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchAuthed(
          `/api/exercise-logs/${id}`,
          { headers: authHeaders() },
          authHeaders,
          reLogin,
        );
        if (!res) return;
        const data = await res.json();
        if (!res.ok) {
          setMsg(data.error || "load failed");
          return;
        }
        const item = data.item;
        setForm({
          activityName: item.activityName || "",
          activityType: item.activityType || "other",
          durationMin: item.durationMin || "",
          distanceKm: item.distanceKm || "",
          caloriesBurned: item.caloriesBurned || "",
          imageUrl: item.imageUrl,
        });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [ready, id, authHeaders, reLogin]);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        `/api/exercise-logs/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({
            activityName: form.activityName,
            activityType: form.activityType,
            durationMin: form.durationMin ? Number(form.durationMin) : null,
            distanceKm: form.distanceKm ? Number(form.distanceKm) : null,
            caloriesBurned: Number(form.caloriesBurned),
          }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "save failed");
      setMsg("บันทึกแล้ว");
      router.push("/liff/exercise");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("ลบบันทึกออกกำลังนี้?")) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        `/api/exercise-logs/${id}`,
        { method: "DELETE", headers: authHeaders() },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "delete failed");
      router.push("/liff/exercise");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <Alert variant="error">{error}</Alert>
      </main>
    );
  }
  if (!ready || loading) {
    return (
      <main className="flex flex-col gap-6 py-6">
        {!ready ? <LiffInitLoading /> : <DataLoading label="กำลังโหลด…" />}
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="รายละเอียดออกกำลัง" subtitle="ค่าจากรูปเป็นประมาณการ — แก้ให้ตรงจริง" />
      {form.imageUrl ? (
        <>
          <button
            type="button"
            className="pressable overflow-hidden rounded-2xl border border-emerald-100/80"
            onClick={() => setLightbox(true)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={form.imageUrl}
              alt=""
              className="max-h-56 w-full object-cover"
            />
            <p className="bg-[var(--foam)] px-3 py-2 text-center text-xs text-stone-500">
              แตะเพื่อขยายรูป
            </p>
          </button>
          {lightbox ? (
            <button
              type="button"
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
              onClick={() => setLightbox(false)}
              aria-label="ปิดรูปขยาย"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={form.imageUrl}
                alt=""
                className="max-h-[90dvh] max-w-full object-contain"
                onClick={(e) => e.stopPropagation()}
              />
            </button>
          ) : null}
        </>
      ) : null}
      <div className="flex flex-col gap-4">
        <div>
          <Label>ชื่อกิจกรรม</Label>
          <Input
            value={form.activityName}
            onChange={(e) => setForm({ ...form, activityName: e.target.value })}
          />
        </div>
        <div>
          <Label>ประเภท</Label>
          <Select
            value={form.activityType}
            onChange={(e) => setForm({ ...form, activityType: e.target.value })}
          >
            <option value="run">วิ่ง</option>
            <option value="walk">เดิน</option>
            <option value="bike">ปั่น</option>
            <option value="strength">แรงต้าน</option>
            <option value="other">อื่นๆ</option>
          </Select>
        </div>
        <div>
          <Label>ระยะเวลา (นาที)</Label>
          <Input
            inputMode="decimal"
            value={form.durationMin}
            onChange={(e) => setForm({ ...form, durationMin: e.target.value })}
          />
        </div>
        <div>
          <Label>ระยะทาง (กม.)</Label>
          <Input
            inputMode="decimal"
            value={form.distanceKm}
            onChange={(e) => setForm({ ...form, distanceKm: e.target.value })}
          />
        </div>
        <div>
          <Label>แคลอรีที่เผา (kcal)</Label>
          <Input
            inputMode="decimal"
            value={form.caloriesBurned}
            onChange={(e) => setForm({ ...form, caloriesBurned: e.target.value })}
          />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Button type="button" disabled={busy} onClick={() => void save()}>
          {busy ? "กำลังบันทึก…" : "บันทึก"}
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void remove()}>
          ลบ
        </Button>
        {msg ? <p className="text-sm text-stone-700">{msg}</p> : null}
      </div>
    </main>
  );
}
