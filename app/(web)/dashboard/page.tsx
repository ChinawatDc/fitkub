import Link from "next/link";

export default function WebDashboardPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl font-semibold text-emerald-900">FitKub Dashboard</h1>
      <p className="text-stone-600">เวอร์ชัน MVP ใช้งานหลักผ่าน LINE LIFF บนมือถือ</p>
      <ul className="flex flex-col gap-3 text-stone-800">
        <li>
          <Link className="text-emerald-800 underline" href="/liff/dashboard">
            วันนี้
          </Link>
        </li>
        <li>
          <Link className="text-emerald-800 underline" href="/liff/food">
            อาหาร
          </Link>
        </li>
        <li>
          <Link className="text-emerald-800 underline" href="/liff/weight">
            น้ำหนัก
          </Link>
        </li>
        <li>
          <Link className="text-emerald-800 underline" href="/liff/profile">
            ฉัน / โปรไฟล์
          </Link>
        </li>
        <li>
          <Link className="text-emerald-800 underline" href="/liff/onboarding">
            Onboarding
          </Link>
        </li>
        <li>
          <Link className="text-emerald-800 underline" href="/liff/verify">
            Verify กลุ่ม
          </Link>
        </li>
      </ul>
    </main>
  );
}
