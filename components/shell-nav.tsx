"use client";

import { Area } from "@prisma/client";
import { CalendarDays, FileText, Home, Layers, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/entrevistas", label: "Entrevistas", icon: UsersRound },
  { href: "/informes/menu", label: "Informe", icon: FileText },
  { href: "/calendario", label: "Calendario", icon: CalendarDays },
  { href: "/responsables", label: "Responsables", icon: UserRound },
  { href: "/areas", label: "Areas", icon: Layers }
];

export function ShellNav({ areas, compact = false }: { areas: Area[]; compact?: boolean }) {
  const pathname = usePathname();
  const isActive = (href: string) => href === "/informes/menu" ? pathname.startsWith("/informes") : pathname === href;
  if (compact) {
    return (
      <div className="grid grid-cols-4 gap-1">
        {links.slice(0, 4).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={`flex min-h-12 min-w-0 flex-col items-center justify-center rounded-md px-1 text-[11px] ${isActive(href) ? "bg-accent/10 text-accent" : "text-stone-500"}`}>
            <Icon size={19} />
            <span className="max-w-full truncate">{label}</span>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="space-y-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium ${isActive(href) ? "bg-accent/10 text-accent" : "text-stone-600 hover:bg-stone-50"}`}>
            <Icon size={18} />
            {label}
          </Link>
        ))}
      </div>
      <div>
        <p className="px-3 text-xs font-semibold uppercase text-stone-400">Areas</p>
        <div className="mt-2 space-y-1">
          {areas.map((area) => (
            <Link key={area.id} href={`/pendientes?area=${area.id}`} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-stone-600 hover:bg-stone-50">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: area.color ?? "#2f6f5e" }} />
              {area.nombre}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
