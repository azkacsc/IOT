"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  SPEED_MAX,
  SPEED_MIN,
  SPEED_STEP,
  interpretDistance,
  type Direction,
} from "@/lib/leanbot";
import { useLeanbot } from "@/lib/useLeanbot";

const DIRECTION_UI: Record<
  Direction,
  { glyph: string; label: string; command: string; grid: string }
> = {
  forward: {
    glyph: "▲",
    label: "Maju",
    command: "F",
    grid: "col-start-2 row-start-1",
  },
  left: {
    glyph: "↺",
    label: "Kiri",
    command: "L",
    grid: "col-start-1 row-start-2",
  },
  right: {
    glyph: "↻",
    label: "Kanan",
    command: "R",
    grid: "col-start-3 row-start-2",
  },
  backward: {
    glyph: "▼",
    label: "Mundur",
    command: "B",
    grid: "col-start-2 row-start-3",
  },
};

type LockableOrientation = ScreenOrientation & {
  lock?: (
    orientation: "landscape" | "portrait" | "any" | "natural",
  ) => Promise<void>;
  unlock?: () => void;
};

function useFullscreenLandscape() {
  const [message, setMessage] = useState<string | null>(null);

  const request = useCallback(async () => {
    setMessage(null);
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen({
          navigationUI: "hide",
        });
      }
    } catch {
      setMessage("Browser menolak fullscreen otomatis. Coba menu → Fullscreen.");
      return;
    }

    try {
      const orientation = window.screen?.orientation as
        | LockableOrientation
        | undefined;
      await orientation?.lock?.("landscape");
      setMessage(null);
    } catch {
      setMessage("Fullscreen aktif. Putar perangkat secara manual ke landscape.");
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  return { request, message };
}

function DisconnectGlyph({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
    >
      <path d="M12 3v9" />
      <path d="M6.2 6.8a8 8 0 1 0 11.6 0" />
    </svg>
  );
}

type ConfirmModalProps = {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

function ConfirmModal({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel = "Batal",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-ink/55 p-4"
      role="presentation"
      onClick={busy ? undefined : onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md border-[3px] border-ink bg-surface p-5 shadow-brutal md:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-black uppercase leading-tight tracking-[-0.02em] md:text-xl">
            {title}
          </h2>
          <span
            aria-hidden="true"
            className={`grid h-9 w-9 shrink-0 place-items-center border-[3px] border-ink text-base font-black ${
              danger ? "bg-accent-red text-white" : "bg-accent-yellow text-ink"
            }`}
          >
            !
          </span>
        </div>

        <p className="mt-3 text-[13px] font-medium leading-relaxed text-ink/65 md:text-sm">
          {body}
        </p>

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            autoFocus
            className="nb-btn bg-surface px-5 py-3 text-xs font-black uppercase disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`nb-btn px-5 py-3 text-xs font-black uppercase disabled:opacity-60 ${
              danger ? "bg-accent-red text-white" : "bg-accent-yellow text-ink"
            }`}
          >
            {busy ? "Memproses…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function LeanbotController() {
  const robot = useLeanbot();
  const {
    phase,
    connected,
    deviceName,
    robotStatus,
    distanceCm,
    speed,
    antiCollision,
    lineFollow,
    activeDirection,
    gripperState,
    error,
    connect,
    disconnect,
    clearError,
    setSpeed,
    toggleAntiCollision,
    toggleLineFollow,
    startMotion,
    releaseMotion,
    stopMotion,
    turn360,
    openGripper,
    closeGripper,
  } = robot;

  const distance = interpretDistance(distanceCm);
  const busyScanning = phase === "scanning";
  const busyPairing = phase === "pairing";

  const connectLabel = busyScanning
    ? "Scanning..."
    : busyPairing
      ? "Pairing..."
      : connected
        ? deviceName || "Connected"
        : "Connect";

  const [turnActive, setTurnActive] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const turnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { request: requestLandscape, message: landscapeMessage } =
    useFullscreenLandscape();

  /**
   * Entering /controller with a full document navigation drops the fullscreen
   * session that the landing CTA started, and an orientation lock is only
   * honoured while fullscreen. So we try once on mount, then re-acquire on the
   * first user gesture (which is what browsers require to enter fullscreen).
   */
  const lockLandscape = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen({
          navigationUI: "hide",
        });
      }
    } catch {
      // Without a user gesture the browser rejects this; retry on first input.
      return;
    }

    try {
      const orientation = window.screen?.orientation as
        | LockableOrientation
        | undefined;
      await orientation?.lock?.("landscape");
    } catch {
      // Some browsers refuse the lock even in fullscreen; the gate still shows.
    }
  }, []);

  useEffect(() => {
    void lockLandscape();

    const onFirstGesture = () => {
      void lockLandscape();
      window.removeEventListener("pointerdown", onFirstGesture, true);
      window.removeEventListener("keydown", onFirstGesture, true);
    };

    window.addEventListener("pointerdown", onFirstGesture, true);
    window.addEventListener("keydown", onFirstGesture, true);
    return () => {
      window.removeEventListener("pointerdown", onFirstGesture, true);
      window.removeEventListener("keydown", onFirstGesture, true);
    };
  }, [lockLandscape]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => clearError(), 8000);
    return () => clearTimeout(timer);
  }, [error, clearError]);

  useEffect(() => {
    return () => {
      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
    };
  }, []);

  const handleTurn = () => {
    turn360();
    setTurnActive(true);
    if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
    turnTimerRef.current = setTimeout(() => {
      setTurnActive(false);
      turnTimerRef.current = null;
    }, 450);
  };

  const handleBluetoothCard = () => {
    if (connected) {
      setDisconnectOpen(true);
      return;
    }
    if (busyScanning || busyPairing) return;
    void connect();
  };

  const handleDirectionStart = (direction: Direction, pointerId: number) => {
    startMotion(direction, pointerId);
  };

  const handleDirectionRelease = (pointerId: number) => {
    releaseMotion(pointerId);
  };

  const confirmDisconnect = useCallback(async () => {
    setBusy(true);
    try {
      await disconnect();
    } finally {
      setBusy(false);
      setDisconnectOpen(false);
    }
  }, [disconnect]);

  const confirmExit = useCallback(async () => {
    setBusy(true);
    try {
      await disconnect();
    } catch {
      // No active connection: still leave the controller cleanly.
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may already be released by the browser.
    }
    try {
      const orientation = window.screen?.orientation as
        | LockableOrientation
        | undefined;
      orientation?.unlock?.();
    } catch {
      // Orientation unlock is best-effort.
    }
    window.location.href = "/";
  }, [disconnect]);

  return (
    <main className="controller-shell gap-4 md:gap-5">
      {/* ============================================================== */}
      {/* Top bar: connection / robot status / ultrasonic distance / exit  */}
      {/* ============================================================== */}
      <header className="grid h-16 shrink-0 grid-cols-[1.2fr_1fr_0.9fr_auto] gap-3 md:h-[68px] md:gap-5">
        <button
          type="button"
          onClick={handleBluetoothCard}
          disabled={busyScanning || busyPairing}
          className={`nb-btn flex min-w-0 flex-col items-start justify-between gap-1.5 px-3 py-2 text-left md:px-4 md:py-2.5 disabled:cursor-default ${
            connected
              ? "cursor-pointer bg-accent-green text-ink"
              : "bg-accent-yellow text-ink"
          }`}
          aria-label={
            connected
              ? `Putuskan koneksi Bluetooth dari ${deviceName ?? "Leanbot"}`
              : "Hubungkan ke Leanbot lewat Bluetooth"
          }
          aria-busy={busyScanning || busyPairing}
        >
          <span className="flex w-full items-center justify-between gap-2">
            <span className="text-[8px] font-extrabold uppercase leading-none tracking-[0.18em] text-ink/60 md:text-[9px]">
              Bluetooth
            </span>
            {connected ? (
              <span className="flex items-center gap-1 text-[8px] font-black uppercase leading-none tracking-[0.1em] text-ink/70 md:text-[9px]">
                <DisconnectGlyph className="h-3 w-3" />
                Putuskan
              </span>
            ) : (
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 border border-ink ${
                  busyScanning || busyPairing
                    ? "animate-blink bg-surface"
                    : "bg-ink/30"
                }`}
              />
            )}
          </span>
          <span className="flex w-full min-w-0 items-center gap-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="square"
              strokeLinejoin="miter"
              className="h-3.5 w-3.5 shrink-0 md:h-4 md:w-4"
            >
              <path d="M7 7l10 10-5 4V3l5 4L7 17" />
            </svg>
            <span className="truncate text-[12px] font-black uppercase leading-none tracking-[-0.01em] md:text-sm">
              {connectLabel}
            </span>
          </span>
        </button>

        <section
          className="nb-card flex min-w-0 flex-col justify-between gap-1.5 px-3 py-2 md:px-4 md:py-2.5"
          aria-label="Status robot"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="label-xs">Status Robot</span>
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 border border-ink ${
                connected ? "bg-accent-green" : "bg-ink/20"
              }`}
            />
          </div>
          <p className="truncate text-[14px] font-black uppercase leading-none tracking-[-0.015em] tabular-nums md:text-lg">
            {robotStatus}
          </p>
        </section>

        <section
          className={`flex min-w-0 flex-col justify-between gap-1.5 border-[3px] border-ink px-3 py-2 shadow-brutal transition-colors duration-150 md:px-4 md:py-2.5 ${
            distance.danger ? "bg-accent-red text-white" : "bg-surface text-ink"
          }`}
          aria-label={`Jarak ultrasonik ${distance.text}`}
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[8px] font-extrabold uppercase leading-none tracking-[0.18em] md:text-[9px] ${
                distance.danger ? "text-white/75" : "text-ink/55"
              }`}
            >
              Ultrasonik
            </span>
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 border ${
                distance.danger
                  ? "animate-blink border-white bg-white"
                  : "border-ink bg-accent-green"
              }`}
            />
          </div>
          <p className="truncate text-[16px] font-black uppercase leading-none tabular-nums tracking-[-0.02em] md:text-xl">
            {distance.text}
          </p>
        </section>

        <button
          type="button"
          onClick={() => setExitOpen(true)}
          aria-label="Keluar dari mode controller"
          className="nb-btn flex shrink-0 flex-col items-center justify-center gap-1 bg-surface px-3 py-2 text-ink md:px-4"
        >
          <span aria-hidden="true" className="text-sm font-black leading-none">
            ✕
          </span>
          <span className="text-[8px] font-black uppercase leading-none tracking-[0.12em] md:text-[9px]">
            Keluar
          </span>
        </button>
      </header>

      {/* ============================================================== */}
      {/* Main: left thumb D-Pad / right thumb controls & actuators        */}
      {/* ============================================================== */}
      <section className="grid min-h-0 flex-1 grid-cols-[1.04fr_1fr] gap-4 md:gap-5">
        <div className="nb-card flex min-h-0 min-w-0 p-3 md:p-4">
          <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-3 gap-3 md:gap-4">
            {(Object.keys(DIRECTION_UI) as Direction[]).map((direction) => {
              const ui = DIRECTION_UI[direction];
              const active = activeDirection === direction;
              return (
                <button
                  key={direction}
                  type="button"
                  aria-label={`${ui.label}, tahan untuk bergerak`}
                  aria-pressed={active}
                  data-command={ui.command}
                  onPointerDown={(event) => {
                    if (event.pointerType === "mouse" && event.button !== 0)
                      return;
                    event.preventDefault();
                    handleDirectionStart(direction, event.pointerId);
                  }}
                  onPointerUp={(event) => {
                    event.preventDefault();
                    handleDirectionRelease(event.pointerId);
                  }}
                  onPointerLeave={(event) => {
                    handleDirectionRelease(event.pointerId);
                  }}
                  onPointerCancel={(event) => {
                    handleDirectionRelease(event.pointerId);
                  }}
                  onContextMenu={(event) => event.preventDefault()}
                  className={`nb-btn flex min-h-0 min-w-0 touch-none flex-col items-center justify-center gap-1 px-1 py-1 ${
                    active
                      ? "is-active bg-accent-green text-ink"
                      : "bg-surface text-ink active:bg-accent-green"
                  } ${ui.grid}`}
                >
                  <span
                    aria-hidden="true"
                    className="text-3xl leading-none md:text-4xl"
                  >
                    {ui.glyph}
                  </span>
                  <span className="text-[11px] font-black uppercase leading-none tracking-[0.04em] md:text-sm">
                    {ui.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleTurn}
              aria-label="Putar 360 derajat"
              className={`nb-btn col-start-2 row-start-2 flex min-h-0 min-w-0 flex-col items-center justify-center gap-1 bg-accent-yellow px-1 py-1 text-ink ${
                turnActive
                  ? "is-active bg-accent-blue text-white"
                  : "active:bg-accent-blue active:text-white"
              }`}
            >
              <span className="text-xl font-black leading-none tabular-nums md:text-2xl">
                360°
              </span>
              <span className="text-[9px] font-extrabold uppercase leading-none tracking-[0.08em] md:text-[10px]">
                Putar
              </span>
            </button>
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-col gap-4 md:gap-5">
          {/* Speed ------------------------------------------------------ */}
          <section className="nb-card flex shrink-0 flex-col justify-center gap-1.5 px-3 py-2.5 md:px-4 md:py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 border border-ink bg-accent-yellow"
                />
                <h2 className="text-[10px] font-extrabold uppercase leading-none tracking-[0.16em] md:text-xs">
                  Kecepatan
                </h2>
              </div>
              <span
                className="border-[3px] border-ink bg-ink px-2 py-0.5 text-[15px] font-black leading-none tabular-nums text-accent-yellow md:px-2.5 md:py-1 md:text-xl"
                aria-live="polite"
              >
                {speed}
              </span>
            </div>

            <input
              type="range"
              min={SPEED_MIN}
              max={SPEED_MAX}
              step={SPEED_STEP}
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              className="speed-slider"
              aria-label={`Kecepatan motor: ${speed}`}
              aria-valuetext={`${speed}`}
            />
          </section>

          {/* Toggles ---------------------------------------------------- */}
          <div className="grid h-14 shrink-0 grid-cols-2 gap-4 md:h-16 md:gap-5">
            <button
              type="button"
              onClick={toggleAntiCollision}
              aria-pressed={antiCollision}
              className={`nb-btn flex min-h-0 min-w-0 items-center justify-between gap-2 px-3 py-2 text-left md:px-4 ${
                antiCollision
                  ? "bg-accent-blue text-white"
                  : "bg-surface text-ink"
              }`}
            >
              <span className="text-xs font-black uppercase leading-none tracking-[0.02em] md:text-sm">
                Anti-Tabrak
              </span>
              <span
                aria-hidden="true"
                className={`grid h-5 w-5 shrink-0 place-items-center border-[3px] text-[10px] font-black leading-none ${
                  antiCollision
                    ? "border-white bg-white text-accent-blue"
                    : "border-ink bg-paper text-transparent"
                }`}
              >
                ✓
              </span>
            </button>

            <button
              type="button"
              onClick={toggleLineFollow}
              aria-pressed={lineFollow}
              className={`nb-btn flex min-h-0 min-w-0 items-center justify-between gap-2 px-3 py-2 text-left md:px-4 ${
                lineFollow
                  ? "bg-accent-purple text-white"
                  : "bg-surface text-ink"
              }`}
            >
              <span className="text-xs font-black uppercase leading-none tracking-[0.02em] md:text-sm">
                Line Follow
              </span>
              <span
                aria-hidden="true"
                className={`grid h-5 w-5 shrink-0 place-items-center border-[3px] text-[10px] font-black leading-none ${
                  lineFollow
                    ? "border-white bg-white text-accent-purple"
                    : "border-ink bg-paper text-transparent"
                }`}
              >
                ✓
              </span>
            </button>
          </div>

          {/* Actuators -------------------------------------------------- */}
          <div className="grid min-h-0 flex-1 grid-cols-[1fr_1fr_0.8fr] gap-4 md:gap-5">
            <button
              type="button"
              onClick={openGripper}
              aria-pressed={gripperState === "open"}
              aria-label="Buka capit (O)"
              className={`nb-btn flex min-h-0 min-w-0 items-center justify-center px-1 py-1 ${
                gripperState === "open"
                  ? "bg-accent-purple text-white"
                  : "bg-surface text-ink active:bg-accent-purple active:text-white"
              }`}
            >
              <span className="text-[13px] font-black uppercase leading-none md:text-base">
                Buka Capit
              </span>
            </button>

            <button
              type="button"
              onClick={closeGripper}
              aria-pressed={gripperState === "closed"}
              aria-label="Tutup capit (C)"
              className={`nb-btn flex min-h-0 min-w-0 items-center justify-center px-1 py-1 ${
                gripperState === "closed"
                  ? "bg-accent-purple text-white"
                  : "bg-surface text-ink active:bg-accent-purple active:text-white"
              }`}
            >
              <span className="text-[13px] font-black uppercase leading-none md:text-base">
                Tutup Capit
              </span>
            </button>

            <button
              type="button"
              onClick={stopMotion}
              aria-label="Emergency stop (S)"
              className="nb-btn flex min-h-0 min-w-0 items-center justify-center bg-accent-red px-1 py-1 text-white active:bg-accent-red"
            >
              <span className="text-[15px] font-black uppercase leading-none md:text-lg">
                Stop
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Error toast -------------------------------------------------- */}
      {error ? (
        <div
          role="alert"
          className="fixed bottom-4 left-1/2 z-50 flex w-[min(92vw,560px)] -translate-x-1/2 items-start gap-3 border-[3px] border-ink bg-accent-red p-3 text-white shadow-brutal animate-slide-in md:bottom-6 md:p-4"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center border-2 border-white text-[10px] font-black"
          >
            !
          </span>
          <p className="min-w-0 flex-1 text-[11px] font-bold leading-snug md:text-xs">
            {error}
          </p>
          <button
            type="button"
            onClick={clearError}
            className="shrink-0 border-2 border-white bg-transparent px-1.5 py-0.5 text-[9px] font-black uppercase leading-none text-white active:translate-x-0.5 active:translate-y-0.5"
            aria-label="Tutup pesan kesalahan"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {/* Exit confirmation -------------------------------------------- */}
      <ConfirmModal
        open={exitOpen}
        danger
        busy={busy}
        title="Keluar dari mode controller?"
        body="Koneksi robot akan dihentikan dan orientasi layar dikembalikan."
        confirmLabel="Ya, Keluar"
        onConfirm={() => void confirmExit()}
        onCancel={() => setExitOpen(false)}
      />

      {/* Bluetooth disconnect confirmation ---------------------------- */}
      <ConfirmModal
        open={disconnectOpen}
        busy={busy}
        title={`Putuskan koneksi Bluetooth dari ${deviceName ?? "Leanbot"}?`}
        body="Perintah stop dikirim lebih dulu, lalu robot terputus dan kembali ke status siap dihubungkan."
        confirmLabel="Putuskan"
        onConfirm={() => void confirmDisconnect()}
        onCancel={() => setDisconnectOpen(false)}
      />

      {/* ============================================================== */}
      {/* Portrait gate — forced landscape mode                            */}
      {/* ============================================================== */}
      <div
        className="portrait-gate fixed inset-0 z-[100] flex-col items-center justify-center gap-5 bg-paper px-6 py-8 text-center"
        role="alertdialog"
        aria-modal="true"
        aria-label="Mode landscape terkunci"
      >
        <div className="absolute inset-x-0 top-0 h-3 border-b-[3px] border-ink bg-accent-yellow" />
        <div className="absolute inset-x-0 bottom-0 h-3 border-t-[3px] border-ink bg-accent-yellow" />

        <div className="relative">
          <div className="grid h-24 w-16 rotate-90 place-items-center border-[3px] border-ink bg-surface shadow-brutal">
            <span className="h-1.5 w-1.5 -translate-x-5 border border-ink bg-ink" />
            <span className="text-2xl font-black">LB</span>
          </div>
          <span className="absolute -right-8 -top-3 grid h-9 w-9 place-items-center border-[3px] border-ink bg-accent-yellow text-xl font-black shadow-brutal-sm">
            ↻
          </span>
        </div>

        <div className="flex items-center gap-2 border-[3px] border-ink bg-ink px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.18em] text-accent-yellow">
          <span className="h-1.5 w-1.5 animate-blink bg-accent-yellow" />
          Orientasi terkunci / landscape
        </div>

        <h2 className="max-w-sm text-[clamp(1.35rem,5.5vw,1.9rem)] font-black uppercase leading-[1.05] tracking-[-0.03em]">
          Mode Landscape Terkunci — Putar Perangkat ke Posisi Horizontal
        </h2>

        <p className="max-w-xs text-[12px] font-medium leading-relaxed text-ink/55">
          Controller ini dirancang untuk dua ibu jari. Putar HP ke posisi
          horizontal agar D-Pad dan panel aktuator dapat diakses sekaligus.
        </p>

        <button
          type="button"
          onClick={() => void requestLandscape()}
          className="nb-btn bg-accent-yellow px-5 py-3 text-[11px] font-black uppercase tracking-[0.03em]"
        >
          Coba Fullscreen Landscape
        </button>

        {landscapeMessage ? (
          <p className="max-w-xs border-2 border-ink bg-surface px-3 py-2 text-[10px] font-bold leading-snug">
            {landscapeMessage}
          </p>
        ) : (
          <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-ink/35">
            Fullscreen · Orientation lock · Graceful fallback
          </p>
        )}
      </div>
    </main>
  );
}
