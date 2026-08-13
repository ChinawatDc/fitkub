export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string | null;
}) {
  return (
    <header className="anim-in flex flex-col gap-1.5 pt-1">
      <h1 className="font-[family-name:var(--font-fitkub-display)] text-2xl font-semibold tracking-tight text-emerald-900">
        {title}
      </h1>
      {subtitle ? <p className="text-sm text-stone-600">{subtitle}</p> : null}
    </header>
  );
}
