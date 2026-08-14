"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";

export default function FoodEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ready, error, authHeaders, reLogin } = useLiff();
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    foodName: "",
    mealType: "lunch",
    calories: "",
    proteinG: "",
    carbsG: "",
    fatG: "",
    imageUrl: null as string | null,
  });

  useEffect(() => {
    if (!ready || !id) return;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchAuthed(
          `/api/food-logs/${id}`,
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
          foodName: item.foodName || "",
          mealType: item.mealType || "lunch",
          calories: item.calories || "",
          proteinG: item.proteinG || "",
          carbsG: item.carbsG || "",
          fatG: item.fatG || "",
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
        `/api/food-logs/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({
            foodName: form.foodName,
            mealType: form.mealType,
            calories: Number(form.calories),
            proteinG: Number(form.proteinG),
            carbsG: Number(form.carbsG),
            fatG: Number(form.fatG),
          }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "save failed");
      setMsg("บันทึกแล้ว (ยืนยันค่าแล้ว)");
      router.push("/liff/food");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("ลบมื้อนี้ออกจากระบบ? แคลอรี/วันจะอัปเดตตาม")) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        `/api/food-logs/${id}`,
        { method: "DELETE", headers: authHeaders() },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "delete failed");
      router.push("/liff/food");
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
  if (!ready) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <LiffInitLoading />
      </main>
    );
  }
  if (loading) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <DataLoading label="กำลังโหลดมื้ออาหาร…" />
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-6 py-6">
      <div className="flex flex-col gap-3">
        <PageHeader
          title="แก้ไขค่าประมาณการ"
          subtitle="มื้อตั้งจากเวลาที่ส่งรูป (ไทย) — ปรับให้ตรงจริงแล้วกดยืนยัน"
        />
        <Badge variant="estimate">ประมาณการจาก AI</Badge>
      </div>

      <Alert variant="info">
        ค่าจาก AI เป็นประมาณการเท่านั้น — แก้แคลอรีและ macros ให้ตรงจริงได้
      </Alert>

      {form.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={form.imageUrl} alt="food" className="max-h-48 w-full rounded-xl object-cover" />
      )}

      <div className="flex flex-col gap-4">
        <div>
          <Label>ชื่ออาหาร</Label>
          <Input
            value={form.foodName}
            onChange={(e) => setForm({ ...form, foodName: e.target.value })}
          />
        </div>
        <div>
          <Label>มื้อ</Label>
          <Select
            value={form.mealType}
            onChange={(e) => setForm({ ...form, mealType: e.target.value })}
          >
            <option value="breakfast">เช้า</option>
            <option value="lunch">กลางวัน</option>
            <option value="dinner">เย็น</option>
            <option value="snack">ดึก / ของว่าง</option>
          </Select>
        </div>
        <div>
          <Label>แคลอรี</Label>
          <Input
            inputMode="decimal"
            value={form.calories}
            onChange={(e) => setForm({ ...form, calories: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label>Protein</Label>
            <Input
              value={form.proteinG}
              onChange={(e) => setForm({ ...form, proteinG: e.target.value })}
            />
          </div>
          <div>
            <Label>Carbs</Label>
            <Input
              value={form.carbsG}
              onChange={(e) => setForm({ ...form, carbsG: e.target.value })}
            />
          </div>
          <div>
            <Label>Fat</Label>
            <Input value={form.fatG} onChange={(e) => setForm({ ...form, fatG: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Button disabled={busy} onClick={() => void save()}>
          {busy ? "กำลังบันทึก…" : "บันทึกและยืนยัน"}
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => router.push("/liff/food")}>
          ยกเลิก
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          className="border-red-200 text-red-800"
          onClick={() => void remove()}
        >
          {busy ? "กำลังลบ…" : "ลบมื้อนี้"}
        </Button>
        {msg && <p className="text-sm text-stone-800">{msg}</p>}
      </div>
    </main>
  );
}
