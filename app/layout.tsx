import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import "./globals.css";
import { AUTH_COOKIE } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ShellNav } from "@/components/shell-nav";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Pendientes Iglesia",
  description: "Agente personal de pendientes para Iglesia"
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const areas = await prisma.area.findMany({ where: { activo: true }, orderBy: { orden: "asc" } });
  const isAuthed = cookies().get(AUTH_COOKIE)?.value === "1";

  return (
    <html lang="es" suppressHydrationWarning>
      <body>
        {isAuthed ? (
          <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="hidden border-r border-stone-200 bg-white/80 px-5 py-6 lg:block">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link href="/" className="block text-xl font-bold tracking-tight">Pendientes Iglesia</Link>
                  <p className="mt-1 text-sm text-stone-500">Seguimiento personal de estaca</p>
                </div>
                <ThemeToggle />
              </div>
              <ShellNav areas={areas} />
            </aside>
            <main className="max-w-full overflow-x-hidden pb-32 lg:pb-0">
              <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:hidden">
                <Link href="/" className="text-base font-bold tracking-tight text-stone-900">Pendientes Iglesia</Link>
                <ThemeToggle />
              </div>
              <div className="mx-auto w-full max-w-6xl overflow-x-hidden px-4 py-5 sm:px-6 lg:px-8">{children}</div>
            </main>
            <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 px-3 py-2 backdrop-blur lg:hidden">
              <ShellNav compact areas={areas} />
            </nav>
          </div>
        ) : (
          <>{children}</>
        )}
      </body>
    </html>
  );
}
