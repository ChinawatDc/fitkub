import { Card } from "@/components/ui/card";

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <Card className="flex flex-col gap-2 border-dashed border-emerald-200/80 bg-[var(--foam)] text-center">
      <p className="font-medium text-stone-800">{title}</p>
      {description ? <p className="text-sm text-stone-600">{description}</p> : null}
    </Card>
  );
}
