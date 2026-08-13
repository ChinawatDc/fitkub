"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return (
      <Button type="button" variant="secondary" disabled>
        ธีม…
      </Button>
    );
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      <Button
        type="button"
        variant={theme === "light" ? "primary" : "secondary"}
        onClick={() => setTheme("light")}
      >
        สว่าง
      </Button>
      <Button
        type="button"
        variant={theme === "dark" ? "primary" : "secondary"}
        onClick={() => setTheme("dark")}
      >
        มืด
      </Button>
      <Button
        type="button"
        variant={theme === "system" ? "primary" : "secondary"}
        onClick={() => setTheme("system")}
      >
        ระบบ
      </Button>
    </div>
  );
}
