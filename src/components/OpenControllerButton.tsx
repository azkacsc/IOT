"use client";

import { useCallback, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";

type FullscreenCapableElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  webkitEnterFullscreen?: () => Promise<void> | void;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape" | "portrait" | "any" | "natural") => Promise<void>;
  unlock?: () => void;
};

type OpenControllerButtonProps = {
  variant?: "primary" | "nav" | "footer";
  className?: string;
  label?: string;
};

/**
 * Entry point to the controller. It is a real anchor (so modified clicks such
 * as "open in new tab" still work normally), but a plain left-click is handled
 * in-page: we request fullscreen + landscape lock while the click is still a
 * user gesture, then navigate with the client router.
 *
 * The client-side navigation is deliberate. A hard document navigation would
 * unload the landing page and drop the fullscreen session with it, which is
 * why the controller used to only lock after the next tap. Keeping the same
 * document alive means the fullscreen session survives and the controller can
 * lock orientation immediately on mount.
 */
export function OpenControllerButton({
  variant = "primary",
  className = "",
  label = "Buka Controller (Landscape) →",
}: OpenControllerButtonProps) {
  const router = useRouter();
  const [launching, setLaunching] = useState(false);

  const open = useCallback(
    async (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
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
        // Fullscreen is a progressive enhancement; navigation still happens.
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
    },
    [launching, router],
  );

  const base =
    "nb-btn inline-flex items-center justify-center gap-2 font-black uppercase leading-none tracking-[0.02em]";

  const styles =
    variant === "nav"
      ? "bg-accent-yellow px-3 py-2 text-[10px] sm:text-[11px]"
      : variant === "footer"
        ? "bg-accent-yellow px-5 py-3.5 text-sm sm:text-base"
        : "bg-accent-yellow px-5 py-4 text-sm sm:px-7 sm:py-5 sm:text-base";

  return (
    <a
      href="/controller"
      onClick={(event) => void open(event)}
      aria-label="Buka controller Leanbot dalam mode landscape"
      aria-busy={launching}
      className={`${base} ${styles} ${className}`}
    >
      <span className="grid h-5 w-5 place-items-center border-2 border-ink bg-surface text-[10px] text-ink">
        <span className="translate-x-[1px]">↗</span>
      </span>
      <span>{launching ? "Menyiapkan layar…" : label}</span>
    </a>
  );
}
