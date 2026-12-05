"use client";

import { useCallback, useEffect, useState } from "react";

type Theme = "light" | "dark";

const STORAGE_KEY = "leanbot-theme";

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0f0f0f" : "#f4f3ee");
}

type ThemeToggleProps = {
  /** Icon-only square button — used in tight mobile headers. */
  iconOnly?: boolean;
  className?: string;
};

/**
 * Light/dark switch. Light is the default and the pre-paint boot script in the
 * root layout restores a saved choice, so this only has to keep the DOM, the
 * stored preference, and the theme-color meta in sync once mounted.
 */
export function ThemeToggle({ iconOnly = false, className = "" }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      // Storage may be unavailable (private mode); fall back to light.
    }
    const next: Theme = stored === "dark" ? "dark" : "light";
    setTheme(next);
    applyTheme(next);
  }, []);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Preference simply won't persist if storage is blocked.
      }
      applyTheme(next);
      return next;
    });
  }, []);

  const isDark = theme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={`nb-btn inline-flex items-center justify-center gap-2 bg-surface text-ink ${
        iconOnly ? "min-h-[44px] min-w-[44px] p-0" : "px-3 py-2"
      } ${className}`}
    >
      <span aria-hidden="true" className="text-base leading-none">
        {isDark ? "☀" : "☾"}
      </span>
      {!iconOnly ? (
        <span className="text-[10px] font-black uppercase leading-none tracking-[0.12em]">
          {isDark ? "Light" : "Dark"}
        </span>
      ) : null}
    </button>
  );
}
