import Link from "next/link";

export default function WebDashboardPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col gap-4 px-4 py-10">
      <h1 className="text-3xl font-semibold text-emerald-900">FitKub Dashboard</h1>
      <p className="text-stone-600">
        เวอร์ชัน MVP ใช้งานหลักผ่าน LINE LIFF บนมือถือ
      </p>
      <ul className="list-disc space-y-2 pl-5 text-stone-800">
        <li>
          <Link className="text-emerald-800 underline" href="/liff/dashboard">
            เปิด LIFF Dashboard
          </Link>
        </li>
        <li>
          <Link className="text-emerald-800 underline" href="/liff/onboarding">
            Onboarding / โปรไฟล์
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
