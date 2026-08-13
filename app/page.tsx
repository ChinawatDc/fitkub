import Image from "next/image";
import Link from "next/link";

type HomeProps = {
  searchParams?: Promise<{ admin?: string }>;
};

export default async function HomePage({ searchParams }: HomeProps) {
  const params = searchParams ? await searchParams : undefined;
  const showAdmin = params?.admin === "1";

  return (
    <main className="relative min-h-dvh overflow-x-hidden bg-emerald-950">
      <section className="relative flex min-h-dvh flex-col justify-end px-6 pb-16 pt-24 md:px-10 md:pb-24">
        <Image
          src="/brand/fitkub-line-oa-cover.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-emerald-950 via-emerald-950/55 to-emerald-950/25"
          aria-hidden
        />
        <div className="anim-in relative z-10 mx-auto w-full max-w-5xl">
          <p
            className="text-5xl font-semibold tracking-tight text-white md:text-7xl"
            style={{ fontFamily: "var(--font-fitkub-display), 'Mali', sans-serif" }}
          >
            ฟิตครับ
          </p>
          <p className="mt-2 text-sm tracking-[0.2em] text-emerald-100/80">FitKub</p>
          <p className="mt-4 max-w-2xl text-lg text-emerald-50/95 md:text-xl">
            ส่งรูปอาหารในแชทส่วนตัว — ได้ประมาณการแคลอรี และแผนเช้าทุกวัน
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/liff/dashboard"
              className="pressable rounded-2xl bg-white px-6 py-3.5 text-center text-base font-medium text-emerald-950"
            >
              เปิดแอป
            </Link>
            <a
              href="#how"
              className="pressable rounded-2xl border border-white/35 bg-white/10 px-6 py-3.5 text-center text-base font-medium text-white backdrop-blur-sm"
            >
              ดูวิธีใช้
            </a>
          </div>
        </div>
      </section>

      <section id="how" className="anim-in relative z-10 mx-auto w-full max-w-5xl px-6 py-24 md:px-10 md:py-32">
        <h2
          className="text-3xl font-semibold text-white md:text-4xl"
          style={{ fontFamily: "var(--font-fitkub-display), 'Mali', sans-serif" }}
        >
          ใช้งานยังไง
        </h2>
        <p className="mt-3 max-w-xl text-emerald-100/75">
          กลุ่ม LINE ใช้ยืนยันคู่ — บันทึกและแผนอยู่ในแชทส่วนตัวกับบอท
        </p>
        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-3">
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
            <div key={item.step} className="bg-emerald-950/80 p-6 backdrop-blur-sm md:p-8">
              <p className="font-mono text-xs tracking-widest text-emerald-200/70">{item.step}</p>
              <p className="mt-2 text-xl font-semibold text-white">{item.t}</p>
              <p className="mt-2 text-sm leading-relaxed text-emerald-50/70">{item.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="anim-in relative z-10 mx-auto w-full max-w-5xl px-6 pb-24 md:px-10">
        <div className="border-t border-white/15 pt-12">
          <h2
            className="text-2xl font-semibold text-white md:text-3xl"
            style={{ fontFamily: "var(--font-fitkub-display), 'Mali', sans-serif" }}
          >
            พร้อมเริ่มกับคู่ของคุณ
          </h2>
          <p className="mt-3 max-w-xl text-emerald-50/80">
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

      <footer className="relative z-10 border-t border-white/10 px-6 py-8 text-center text-sm text-emerald-100/50 md:px-10">
        ฟิตครับ · FitKub
        {showAdmin ? (
          <>
            ·{" "}
            <Link href="/liff/admin" className="text-emerald-200 underline">
              Admin
            </Link>
          </>
        ) : null}
      </footer>
    </main>
  );
}
