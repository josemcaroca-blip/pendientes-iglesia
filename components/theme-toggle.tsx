"use client";

import { MoonStar, SunMedium } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const STORAGE_KEY = "app-theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(STORAGE_KEY) as Theme | null;
    const preferredTheme = savedTheme ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(preferredTheme);
    document.documentElement.dataset.theme = preferredTheme;
  }, []);

  const toggleTheme = () => {
    setTheme((current) => {
      const nextTheme = current === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = nextTheme;
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
      return nextTheme;
    });
  };

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-stone-200 bg-white/90 px-3 text-sm font-semibold text-stone-700 shadow-sm transition hover:border-stone-300 hover:bg-white"
      aria-label={isDark ? "Cambiar a modo día" : "Cambiar a modo oscuro"}
      title={isDark ? "Modo día" : "Modo oscuro"}
    >
      {isDark ? <SunMedium size={16} /> : <MoonStar size={16} />}
      <span className="hidden sm:inline">{isDark ? "Día" : "Oscuro"}</span>
    </button>
  );
}
