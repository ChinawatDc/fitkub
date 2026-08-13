import Link from "next/link";

type HomeProps = {
  searchParams?: Promise<{ admin?: string }>;
};

export default async function HomePage({ searchParams }: HomeProps) {
  const params = searchParams ? await searchParams : undefined;
  const showAdmin = params?.admin === "1";

  return (
    <main className="relative min-h-dvh overflow-x-hidden">
      <section className="relative flex min-h-[88dvh] flex-col justify-end px-6 pb-16 pt-24 md:px-10 md:pb-24">
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          aria-hidden
          style={{
            background:
              "radial-gradient(ellipse 900px 520px at 12% 0%, rgba(16,185,129,0.28), transparent 55%), radial-gradient(ellipse 700px 420px at 100% 20%, rgba(253,238,230,0.95), transparent 50%), linear-gradient(180deg, #fff 0%, var(--foam) 55%, var(--peach-soft) 100%)",
          }}
        />
        <div className="anim-in mx-auto w-full max-w-5xl">
          <p className="text-sm tracking-[0.18em] text-emerald-800/80">ฟิตกับ</p>
          <p
            className="mt-2 text-5xl font-semibold tracking-tight text-emerald-950 md:text-7xl"
            style={{ fontFamily: "var(--font-fitkub-display), 'Mali', sans-serif" }}
          >
            FitKub
          </p>
          <p className="mt-3 max-w-2xl text-lg text-stone-700 md:text-xl">
            ส่งรูปอาหารในแชทส่วนตัว — ได้ประมาณการแคลอรี และแผนเช้าทุกวัน
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/liff/dashboard"
              className="pressable rounded-2xl bg-emerald-800 px-6 py-3.5 text-center text-base font-medium text-white"
            >
              เปิดแอป
            </Link>
            <a
              href="#how"
              className="pressable rounded-2xl border border-emerald-900/20 bg-white/70 px-6 py-3.5 text-center text-base font-medium text-emerald-950"
            >
              ดูวิธีใช้
            </a>
          </div>
        </div>
      </section>

      <section id="how" className="anim-in mx-auto w-full max-w-5xl px-6 py-24 md:px-10 md:py-32">
        <h2
          className="text-3xl font-semibold text-emerald-950 md:text-4xl"
          style={{ fontFamily: "var(--font-fitkub-display), 'Mali', sans-serif" }}
        >
          ใช้งานยังไง
        </h2>
        <p className="mt-3 max-w-xl text-stone-600">
          กลุ่ม LINE ใช้ยืนยันคู่ — บันทึกและแผนอยู่ในแชทส่วนตัวกับบอท
        </p>
        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-emerald-900/10 bg-emerald-900/10 md:grid-cols-3">
          {[
            {
              step: "01",
              t: "ยืนยันกลุ่ม",
              d: "เชิญบอทเข้ากลุ่มคู่ แล้วกดยืนยันใน LIFF ภายในเวลาที่กำหนด",
            },
            {
              step: "02",
              t: "แอดเพื่อน + ตั้งโปรไฟล์",
              d: "เพิ่มเพื่อน FitKub แล้วตั้งโปรไฟล์ในแชทส่วนตัวเพื่อรับแคลอรี/วัน",
            },
            {
              step: "03",
              t: "ส่งรูป + รับแผนเช้า",
              d: "ส่งรูปอาหารหรือออกกำลังใน 1:1 — แก้ค่าในแอป และรับแผนมื้อทุกเช้า",
            },
          ].map((item) => (
            <div key={item.step} className="bg-[var(--foam)] p-6 md:p-8">
              <p className="font-mono text-xs tracking-widest text-emerald-800/70">{item.step}</p>
              <p className="mt-2 text-xl font-semibold text-emerald-950">{item.t}</p>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{item.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="anim-in mx-auto w-full max-w-5xl px-6 pb-24 md:px-10">
        <div className="rounded-3xl border border-emerald-900/10 bg-emerald-900 px-6 py-10 text-white md:px-10">
          <h2
            className="text-2xl font-semibold md:text-3xl"
            style={{ fontFamily: "var(--font-fitkub-display), 'Mali', sans-serif" }}
          >
            พร้อมเริ่มกับคู่ของคุณ
          </h2>
          <p className="mt-3 max-w-xl text-emerald-50/90">
            ค่าโภชนาการเป็นประมาณการเสมอ — แก้ได้ใน LIFF และขอรายงาน PDF ได้
          </p>
          <Link
            href="/liff/dashboard"
            className="pressable mt-8 inline-flex rounded-2xl bg-white px-6 py-3.5 text-base font-medium text-emerald-950"
          >
            เปิดแอป
          </Link>
        </div>
      </section>

      <footer className="border-t border-emerald-900/10 px-6 py-8 text-center text-sm text-stone-500 md:px-10">
        ฟิตกับ · FitKub
        {showAdmin ? (
          <>
            ·{" "}
            <Link href="/liff/admin" className="text-emerald-800 underline">
              Admin
            </Link>
          </>
        ) : null}
      </footer>
    </main>
  );
}
