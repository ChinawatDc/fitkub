"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/liff/empty-state";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";
import { bangkokDateKey } from "@/lib/utils";

type ExerciseItem = {
  id: string;
  activityName: string | null;
  activityType: string | null;
  caloriesBurned: string | null;
  durationMin: string | null;
  loggedAt: string;
  isConfirmed: boolean;
};

export default function LiffExercisePage() {
  const router = useRouter();
  const { ready, error, authHeaders, reLogin } = useLiff();
  const [items, setItems] = useState<ExerciseItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAuthed(
        "/api/exercise-logs?days=14",
        { headers: authHeaders() },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "load failed");
      setItems(data.items || []);
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "load failed");
    } finally {
      setLoading(false);
    }
  }, [authHeaders, reLogin]);

  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  const byDay = useMemo(() => {
    const map = new Map<string, ExerciseItem[]>();
    for (const item of items) {
      const day = bangkokDateKey(item.loggedAt);
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(item);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [items]);

  async function onFileChange(file: File | null) {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetchAuthed(
        "/api/exercise-logs/upload",
        { method: "POST", headers: authHeaders(), body },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปโหลดไม่สำเร็จ");
      if (data.id) {
        router.push(`/liff/exercise/${data.id}/edit`);
        return;
      }
      await load();
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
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

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader
        title="ออกกำลัง"
        subtitle="อัปโหลดรูปจอเครื่อง หรือส่งในแชทส่วนตัว · แตะการ์ดเพื่อดู"
      />

      <Card className="flex flex-col gap-3 border-0 bg-[var(--foam)] p-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void onFileChange(e.target.files?.[0] ?? null)}
        />
        <Button type="button" disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? "กำลังวิเคราะห์รูป…" : "อัปโหลดรูปออกกำลัง"}
        </Button>
        {uploadError && <Alert variant="error">{uploadError}</Alert>}
      </Card>

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading && items.length === 0 ? <DataLoading label="กำลังโหลด…" /> : null}

      {items.length === 0 && !loading ? (
        <EmptyState
          title="ยังไม่มีบันทึกออกกำลัง"
          description="กดอัปโหลดรูปด้านบน หรือในแชทส่วนตัวพิมพ์ /ออกกำลังรูป แล้วส่งรูปจอ"
        />
      ) : (
        <div className="flex flex-col gap-8">
          {byDay.map(([day, dayItems]) => (
            <section key={day} className="flex flex-col gap-3">
              <h2 className="text-sm font-semibold tracking-wide text-emerald-900">
                {isoToThaiDisplay(day)}
              </h2>
              <ul className="flex flex-col gap-2">
                {dayItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/liff/exercise/${item.id}/edit`}
                      className="pressable block rounded-2xl border border-emerald-100/80 bg-white/90 px-4 py-3 shadow-[var(--shadow-soft)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-stone-900">
                            {item.activityName || "กำลังวิเคราะห์…"}
                          </p>
                          <p className="mt-1 text-sm text-stone-600">
                            เผา ~{item.caloriesBurned ?? "?"} แคลอรี
                            {item.durationMin ? ` · ${item.durationMin} นาที` : ""}
                          </p>
                        </div>
                        <Badge variant={item.isConfirmed ? "confirmed" : "estimate"}>
                          {item.isConfirmed ? "ยืนยันแล้ว" : "ประมาณการ"}
                        </Badge>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
