import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackLink({ href, label = "Volver" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-ink shadow-sm ring-1 ring-stone-200 transition hover:bg-stone-50"
      aria-label={label}
    >
      <ArrowLeft size={18} />
      {label}
    </Link>
  );
}
