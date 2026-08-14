export function groupStatusLabel(status: string): string {
  if (status === "active") return "ใช้งานอยู่";
  if (status === "pending_verification") return "รอยืนยัน";
  if (status === "rejected") return "ปฏิเสธแล้ว";
  if (status === "left") return "ออกแล้ว";
  return status;
}

export function planLabel(plan: string | null | undefined): string {
  const p = (plan || "free").toLowerCase();
  if (p === "go") return "Go";
  if (p === "plus") return "Plus";
  if (p === "pro") return "Pro";
  return "Free";
}

export function slipStatusLabel(status: string): string {
  if (status === "pending") return "รอตรวจ";
  if (status === "approved") return "อนุมัติแล้ว";
  if (status === "rejected") return "ถูกปฏิเสธ";
  return status;
}

export const ADMIN_NAV: Array<{ href: string; label: string; exact?: boolean }> = [
  { href: "/liff/admin", label: "ภาพรวม", exact: true },
  { href: "/liff/admin/groups", label: "กลุ่ม" },
  { href: "/liff/admin/users", label: "ผู้ใช้" },
  { href: "/liff/admin/food", label: "อาหาร" },
  { href: "/liff/admin/slips", label: "สลิป" },
  { href: "/liff/admin/tools", label: "เครื่องมือ" },
];
