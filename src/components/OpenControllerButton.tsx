"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

type FullscreenCapableElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  webkitEnterFullscreen?: () => Promise<void> | void;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape" | "portrait" | "any" | "natural") => Promise<void>;
};

type OpenControllerButtonProps = {
  variant?: "primary" | "nav" | "footer";
  className?: string;
  label?: string;
};

/**
 * Requests fullscreen + landscape lock while the click still counts as a user
 * gesture, then performs a client-side navigation. Browsers that refuse either
 * API (iOS Safari, desktop without fullscreen permission, etc.) simply continue
 * to /controller — the page itself renders a portrait orientation gate.
 */
export function OpenControllerButton({
  variant = "primary",
  className = "",
  label = "Buka Controller (Landscape) →",
}: OpenControllerButtonProps) {
  const router = useRouter();
  const [launching, setLaunching] = useState(false);

  const open = useCallback(async () => {
    if (launching) return;
    setLaunching(true);

    try {
      const root = document.documentElement as FullscreenCapableElement;
      if (!document.fullscreenElement) {
        if (typeof root.requestFullscreen === "function") {
          await root.requestFullscreen({ navigationUI: "hide" });
        } else if (typeof root.webkitRequestFullscreen === "function") {
          await root.webkitRequestFullscreen();
        }
      }
    } catch {
      // Fullscreen is a progressive enhancement; continue regardless.
    }

    try {
      const orientation = window.screen?.orientation as LockableOrientation | undefined;
      if (orientation?.lock) {
        await orientation.lock("landscape");
      }
    } catch {
      // Orientation lock requires fullscreen and is often blocked on iOS.
    }

    router.push("/controller");
  }, [launching, router]);

  const base =
    "nb-btn inline-flex items-center justify-center gap-2 font-black uppercase leading-none tracking-[0.02em] disabled:opacity-70";

  const styles =
    variant === "nav"
      ? "bg-accent-yellow px-3 py-2 text-[10px] sm:text-[11px]"
      : variant === "footer"
        ? "bg-accent-yellow px-5 py-3.5 text-sm sm:text-base"
        : "bg-accent-yellow px-5 py-4 text-sm sm:px-7 sm:py-5 sm:text-base";

  return (
    <button
      type="button"
      onClick={() => void open()}
      disabled={launching}
      aria-label="Buka controller Leanbot dalam mode landscape"
      className={`${base} ${styles} ${className}`}
    >
      <span className="grid h-5 w-5 place-items-center border-2 border-ink bg-surface text-[10px] text-ink">
        <span className="translate-x-[1px]">↗</span>
      </span>
      <span>{launching ? "Menyiapkan layar…" : label}</span>
    </button>
  );
}
