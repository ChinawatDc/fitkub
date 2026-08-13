export function PageLoading({
  title = "กำลังโหลด…",
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="anim-in flex flex-col gap-4 py-2" role="status" aria-live="polite">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-emerald-900">{title}</p>
        {subtitle ? <p className="text-xs text-stone-500">{subtitle}</p> : null}
      </div>
      <div className="fk-skeleton h-8 w-2/3 rounded-xl" />
      <div className="fk-skeleton h-28 w-full rounded-2xl" />
      <div className="fk-skeleton h-16 w-full rounded-2xl" />
      <div className="fk-skeleton h-16 w-full rounded-2xl" />
    </div>
  );
}

export function LiffInitLoading() {
  return (
    <PageLoading
      title="กำลังเข้าสู่ระบบ LINE…"
      subtitle="รอสักครู่ — ระบบไม่ได้ค้าง กำลังเชื่อมต่อ LIFF"
    />
  );
}

export function DataLoading({ label = "กำลังโหลดข้อมูล…" }: { label?: string }) {
  return <PageLoading title={label} subtitle="โปรดรอ ไม่ต้องปิดหน้านี้" />;
}
