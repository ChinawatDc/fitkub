"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useLiff } from "@/lib/line/liff";

function ReportInner() {
  const { ready, error } = useLiff();
  const params = useSearchParams();
  const url = params.get("url") || "";
  const locale = params.get("locale") === "en" ? "en" : "th";
  const year = params.get("year");
  const month = params.get("month");

  const title = useMemo(() => {
    if (locale === "en") return "Monthly report";
    return "รายงานรายเดือน";
  }, [locale]);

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
    <main className="flex flex-col gap-4 py-6">
      <PageHeader
        title={title}
        subtitle={year && month ? `${month}/${year}` : undefined}
      />
      {!url ? (
        <Alert variant="error">
          {locale === "en" ? "Missing report URL" : "ไม่พบลิงก์รายงาน — ขอใหม่จากโปรไฟล์"}
        </Alert>
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-emerald-900/10 bg-white">
            <iframe title={title} src={url} className="h-[70dvh] w-full" />
          </div>
          <a href={url} download className="block">
            <Button type="button" className="pressable w-full">
              {locale === "en" ? "Download PDF" : "ดาวน์โหลด PDF"}
            </Button>
          </a>
        </>
      )}
    </main>
  );
}

export default function MonthlyReportPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-col gap-6 py-6">
          <DataLoading label="…" />
        </main>
      }
    >
      <ReportInner />
    </Suspense>
  );
}
