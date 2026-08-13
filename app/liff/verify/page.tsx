import { Suspense } from "react";
import VerifyPage from "./verify-client";

export default function Page() {
  return (
    <Suspense fallback={<main className="p-6">Loading…</main>}>
      <VerifyPage />
    </Suspense>
  );
}
