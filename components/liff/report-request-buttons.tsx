"use client";

import { useMemo, useState } from "react";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

type Locale = "th" | "en";

export function ReportRequestButtons({ compact = false }: { compact?: boolean }) {
  const { authHeaders, reLogin } = useLiff();
  const now = useMemo(() => new Date(), []);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function request(locale: Locale, mode: "preview" | "download") {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/export/monthly",
        {
          method: "POST",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ year, month, locale, format: "pdf" }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "export failed");
      const url =
        mode === "preview"
          ? `/liff/report/monthly?year=${year}&month=${month}&locale=${locale}&url=${encodeURIComponent(data.downloadUrl || data.url)}`
          : data.downloadUrl || data.url;
      if (!url) throw new Error("missing url");
      if (mode === "preview") {
        window.location.href = url;
      } else {
        window.open(data.downloadUrl || data.url, "_blank");
      }
      setMsg(locale === "th" ? "สร้างรายงานแล้ว" : "Report ready");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`flex flex-col gap-3 ${compact ? "" : "rounded-2xl border border-emerald-900/12 bg-white/70 p-4"}`}>
      <p className="font-mono text-[11px] tracking-[0.14em] text-emerald-800/70 uppercase">
        ขอรายงานรายเดือน
      </p>
      <div className="flex flex-wrap gap-2">
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <span>เดือน</span>
          <input
            type="number"
            min={1}
            max={12}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="w-16 rounded-lg border border-emerald-900/15 bg-white px-2 py-1"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <span>ปี</span>
          <input
            type="number"
            min={2020}
            max={2100}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-20 rounded-lg border border-emerald-900/15 bg-white px-2 py-1"
          />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" disabled={busy} variant="secondary" onClick={() => void request("th", "preview")}>
          เปิด (ไทย)
        </Button>
        <Button type="button" disabled={busy} variant="secondary" onClick={() => void request("en", "preview")}>
          Open (EN)
        </Button>
        <Button type="button" disabled={busy} onClick={() => void request("th", "download")}>
          ดาวน์โหลด PDF ไทย
        </Button>
        <Button type="button" disabled={busy} onClick={() => void request("en", "download")}>
          Download PDF EN
        </Button>
      </div>
      {msg ? <Alert variant="info">{msg}</Alert> : null}
    </div>
  );
}
