"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { useLiff } from "@/lib/line/liff";

export default function FoodEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ready, error, authHeaders } = useLiff();
  const [busy, setBusy] = useState(false);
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
      const res = await fetch(`/api/food-logs/${id}`, { headers: authHeaders() });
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
    }
    void load();
  }, [ready, id, authHeaders]);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/food-logs/${id}`, {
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
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "save failed");
      setMsg("บันทึกแล้ว (ยืนยันค่าแล้ว)");
      router.push("/liff/dashboard");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <main className="p-6 text-red-600">{error}</main>;
  if (!ready) return <main className="p-6">Loading…</main>;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-3 px-4 py-8">
      <h1 className="text-2xl font-semibold text-emerald-900">แก้ไขค่าประมาณการ</h1>
      <p className="text-sm text-stone-600">ค่าจาก AI เป็นประมาณการ — ปรับให้ตรงจริงได้</p>
      {form.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={form.imageUrl} alt="food" className="max-h-48 w-full rounded-xl object-cover" />
      )}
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
          <option value="breakfast">breakfast</option>
          <option value="lunch">lunch</option>
          <option value="dinner">dinner</option>
          <option value="snack">snack</option>
        </Select>
      </div>
      <div>
        <Label>แคลอรี่</Label>
        <Input
          inputMode="decimal"
          value={form.calories}
          onChange={(e) => setForm({ ...form, calories: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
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
      <Button disabled={busy} onClick={() => void save()}>
        {busy ? "กำลังบันทึก…" : "บันทึก"}
      </Button>
      {msg && <p className="text-sm">{msg}</p>}
    </main>
  );
}
