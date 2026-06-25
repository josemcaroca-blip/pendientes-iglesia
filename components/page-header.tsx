export function PageHeader({
  title,
  subtitle,
  action,
  actionPosition = "below"
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  actionPosition?: "below" | "right";
}) {
  if (actionPosition === "right") {
    return (
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-stone-500">{subtitle}</p> : null}
        </div>
        <div className="shrink-0">{action}</div>
      </header>
    );
  }

  return (
    <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-stone-500">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  );
}
