import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-6 py-16">
      <p className="text-sm tracking-wide text-emerald-800">LINE × Nutrition</p>
      <h1
        className="text-5xl font-semibold text-emerald-950"
        style={{ fontFamily: "var(--font-fitkub-display), 'Mali', sans-serif" }}
      >
        FitKub
      </h1>
      <p className="text-lg text-stone-700">
        ส่งรูปอาหารในกลุ่ม LINE — ได้ประมาณการแคลอรี่ และแผนเช้าทุกวัน
      </p>
      <div className="flex flex-col gap-3">
        <Link
          href="/liff/dashboard"
          className="rounded-2xl bg-emerald-700 px-4 py-3 text-center text-white"
        >
          เปิดแอป (LIFF)
        </Link>
        <Link
          href="/dashboard"
          className="rounded-2xl border border-emerald-800/20 px-4 py-3 text-center text-emerald-900"
        >
          Dashboard เว็บ
        </Link>
      </div>
    </main>
  );
}
