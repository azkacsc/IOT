"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DANGER_DISTANCE_CM,
  DIRECTION_LABEL,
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

  const connectTone = connected
    ? "bg-accent-green text-ink"
    : "bg-accent-yellow text-ink";

  const [turnActive, setTurnActive] = useState(false);
  const turnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { request: requestLandscape, message: landscapeMessage } =
    useFullscreenLandscape();

  useEffect(() => {
    const orientation = window.screen?.orientation as
      | LockableOrientation
      | undefined;
    if (!orientation?.lock) return;
    Promise.resolve(orientation.lock("landscape")).catch(() => {
      // Locking is only permitted in fullscreen; the CTA handles that gesture.
    });
  }, []);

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

  const handleConnect = () => {
    if (connected || busyScanning || busyPairing) return;
    void connect();
  };

  const handleDirectionStart = (direction: Direction, pointerId: number) => {
    startMotion(direction, pointerId);
  };

  const handleDirectionRelease = (pointerId: number) => {
    releaseMotion(pointerId);
  };

  return (
    <main
      className="controller-shell"
      onContextMenu={(event) => event.preventDefault()}
    >
      {/* ============================================================== */}
      {/* Top bar: connection / robot status / ultrasonic distance        */}
      {/* ============================================================== */}
      <header className="grid h-[68px] shrink-0 grid-cols-[1.16fr_1fr_0.9fr] gap-2 sm:h-[80px] sm:gap-3">
        <button
          type="button"
          onClick={handleConnect}
          disabled={busyScanning || busyPairing || connected}
          className={`nb-btn ${connectTone} flex min-w-0 flex-col items-start justify-between px-2.5 py-2 text-left sm:px-3.5 sm:py-2.5 disabled:cursor-default`}
          aria-label={
            connected
              ? `Bluetooth terhubung ke ${deviceName ?? "Leanbot"}`
              : "Hubungkan ke Leanbot lewat Bluetooth"
          }
          aria-busy={busyScanning || busyPairing}
        >
          <span className="flex w-full items-center justify-between gap-2">
            <span className="text-[8px] font-extrabold uppercase leading-none tracking-[0.18em] text-ink/60 sm:text-[9px]">
              Bluetooth
            </span>
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 border border-ink ${
                busyScanning || busyPairing
                  ? "animate-blink bg-surface"
                  : connected
                    ? "bg-ink"
                    : "bg-ink/30"
              }`}
            />
          </span>
          <span className="flex w-full min-w-0 items-center gap-1.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="square"
              strokeLinejoin="miter"
              className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
            >
              <path d="M7 7l10 10-5 4V3l5 4L7 17" />
            </svg>
            <span className="truncate text-[13px] font-black uppercase leading-none tracking-[-0.01em] sm:text-base">
              {connectLabel}
            </span>
          </span>
        </button>

        <section
          className="nb-card flex min-w-0 flex-col justify-between px-2.5 py-2 sm:px-3.5 sm:py-2.5"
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
          <p className="truncate text-[15px] font-black uppercase leading-none tracking-[-0.015em] tabular-nums sm:text-xl">
            {robotStatus}
          </p>
        </section>

        <section
          className={`flex min-w-0 flex-col justify-between border-[3px] border-ink px-2.5 py-2 shadow-brutal transition-colors duration-150 sm:px-3.5 sm:py-2.5 ${
            distance.danger
              ? "bg-accent-red text-white"
              : "bg-surface text-ink"
          }`}
          aria-label={`Jarak ultrasonik ${distance.text}`}
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[8px] font-extrabold uppercase leading-none tracking-[0.18em] sm:text-[9px] ${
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
          <p className="truncate text-[17px] font-black uppercase leading-none tabular-nums tracking-[-0.02em] sm:text-2xl">
            {distance.text}
          </p>
        </section>
      </header>

      {/* ============================================================== */}
      {/* Main: left thumb D-Pad / right thumb controls & actuators        */}
      {/* ============================================================== */}
      <section className="mt-2 grid min-h-0 flex-1 grid-cols-[1.04fr_1fr] gap-2 sm:mt-3 sm:gap-3">
        <div className="nb-card flex min-h-0 min-w-0 flex-col p-2 sm:p-3">
          <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2 sm:mb-2">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 bg-accent-green" aria-hidden="true" />
              <h1 className="text-[10px] font-extrabold uppercase leading-none tracking-[0.12em] sm:text-xs">
                Gerak / D-Pad
              </h1>
            </div>
            <span className="hidden border-2 border-ink/20 px-1.5 py-1 text-[7px] font-extrabold uppercase tracking-[0.12em] text-ink/45 xs:block sm:block">
              Tahan = jalan
            </span>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-3 gap-1.5 sm:gap-2">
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
                  className={`nb-btn relative flex min-h-0 min-w-0 touch-none flex-col items-center justify-center gap-0.5 px-1 py-1 ${
                    active
                      ? "is-active bg-accent-green text-ink"
                      : "bg-surface text-ink active:bg-accent-green"
                  } ${ui.grid}`}
                >
                  <span
                    aria-hidden="true"
                    className="text-xl leading-none sm:text-2xl"
                  >
                    {ui.glyph}
                  </span>
                  <span className="text-[9px] font-black uppercase leading-none tracking-[0.06em] sm:text-[11px]">
                    {ui.label}
                  </span>
                  <span className="key-hint absolute right-1 top-1 hidden sm:inline-block">
                    {ui.command}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleTurn}
              aria-label="Putar 360 derajat"
              className={`nb-btn col-start-2 row-start-2 flex min-h-0 min-w-0 flex-col items-center justify-center gap-0.5 bg-accent-yellow px-1 py-1 text-ink ${
                turnActive
                  ? "is-active bg-accent-blue text-white"
                  : "active:bg-accent-blue active:text-white"
              }`}
            >
              <span className="text-[15px] font-black leading-none tabular-nums sm:text-lg">
                360°
              </span>
              <span className="text-[8px] font-extrabold uppercase leading-none tracking-[0.06em] sm:text-[9px]">
                Putar
              </span>
              <span className="key-hint absolute right-1 top-1 hidden border-ink/25 bg-white/40 text-ink/60 sm:inline-block">
                T
              </span>
            </button>
          </div>

          <div className="mt-1.5 flex shrink-0 items-center justify-between gap-2 border-t-2 border-ink/15 pt-1.5 text-[7px] font-extrabold uppercase leading-none tracking-[0.08em] text-ink/45 sm:mt-2 sm:text-[8px]">
            <span>Lepas = Stop otomatis</span>
            <span className="tabular">Heartbeat H / 300 ms</span>
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-col gap-2 sm:gap-3">
          {/* Speed ------------------------------------------------------ */}
          <section className="nb-card flex shrink-0 flex-col justify-center gap-1 px-2.5 py-2 sm:gap-1.5 sm:px-3.5 sm:py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 border border-ink bg-accent-yellow"
                />
                <h2 className="text-[9px] font-extrabold uppercase leading-none tracking-[0.14em] sm:text-[10px]">
                  Kecepatan Motor
                </h2>
              </div>
              <span
                className="border-[3px] border-ink bg-ink px-2 py-0.5 text-[15px] font-black leading-none tabular-nums text-accent-yellow sm:px-2.5 sm:py-1 sm:text-xl"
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
              className="speed-slider mt-0.5"
              aria-label={`Kecepatan motor: ${speed}`}
              aria-valuetext={`${speed}`}
            />

            <div className="flex items-center justify-between text-[7px] font-extrabold uppercase leading-none tracking-[0.1em] text-ink/35 sm:text-[8px]">
              <span className="tabular">300</span>
              <span>Step 50</span>
              <span className="tabular">2000</span>
            </div>
          </section>

          {/* Toggles ---------------------------------------------------- */}
          <div className="grid h-[54px] shrink-0 grid-cols-2 gap-2 sm:h-[64px] sm:gap-3">
            <button
              type="button"
              onClick={toggleAntiCollision}
              aria-pressed={antiCollision}
              className={`nb-btn flex min-h-0 min-w-0 items-center justify-between gap-1.5 px-2.5 py-1.5 text-left ${
                antiCollision
                  ? "bg-accent-blue text-white"
                  : "bg-surface text-ink"
              }`}
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span
                  className={`text-[7px] font-extrabold uppercase leading-none tracking-[0.11em] ${
                    antiCollision ? "text-white/65" : "text-ink/45"
                  }`}
                >
                  Ultrasonik Guard
                </span>
                <span className="truncate text-[10px] font-black uppercase leading-none sm:text-xs">
                  Anti-Tabrak: {antiCollision ? "ON" : "OFF"}
                </span>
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
              className={`nb-btn flex min-h-0 min-w-0 items-center justify-between gap-1.5 px-2.5 py-1.5 text-left ${
                lineFollow
                  ? "bg-accent-purple text-white"
                  : "bg-surface text-ink"
              }`}
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span
                  className={`text-[7px] font-extrabold uppercase leading-none tracking-[0.11em] ${
                    lineFollow ? "text-white/65" : "text-ink/45"
                  }`}
                >
                  Sensor Garis
                </span>
                <span className="truncate text-[10px] font-black uppercase leading-none sm:text-xs">
                  Line Follow: {lineFollow ? "ON" : "OFF"}
                </span>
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
          <div className="grid min-h-0 flex-1 grid-cols-[1fr_1fr_0.8fr] gap-2 sm:gap-3">
            <button
              type="button"
              onClick={openGripper}
              aria-pressed={gripperState === "open"}
              aria-label="Buka capit (O)"
              className={`nb-btn relative flex min-h-0 min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-1 ${
                gripperState === "open"
                  ? "bg-accent-purple text-white"
                  : "bg-surface text-ink active:bg-accent-purple active:text-white"
              }`}
            >
              <span
                className={`text-[8px] font-extrabold uppercase leading-none tracking-[0.12em] ${
                  gripperState === "open" ? "text-white/60" : "text-ink/40"
                }`}
              >
                Capit
              </span>
              <span className="text-[12px] font-black uppercase leading-none sm:text-base">
                Buka
              </span>
              <span
                className={`key-hint absolute right-1 top-1 hidden sm:inline-block ${
                  gripperState === "open" ? "border-white/30 text-white/60" : ""
                }`}
              >
                O
              </span>
            </button>

            <button
              type="button"
              onClick={closeGripper}
              aria-pressed={gripperState === "closed"}
              aria-label="Tutup capit (C)"
              className={`nb-btn relative flex min-h-0 min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-1 ${
                gripperState === "closed"
                  ? "bg-accent-purple text-white"
                  : "bg-surface text-ink active:bg-accent-purple active:text-white"
              }`}
            >
              <span
                className={`text-[8px] font-extrabold uppercase leading-none tracking-[0.12em] ${
                  gripperState === "closed" ? "text-white/60" : "text-ink/40"
                }`}
              >
                Capit
              </span>
              <span className="text-[12px] font-black uppercase leading-none sm:text-base">
                Tutup
              </span>
              <span
                className={`key-hint absolute right-1 top-1 hidden sm:inline-block ${
                  gripperState === "closed" ? "border-white/30 text-white/60" : ""
                }`}
              >
                C
              </span>
            </button>

            <button
              type="button"
              onClick={stopMotion}
              aria-label="Emergency stop (S)"
              className="nb-btn relative flex min-h-0 min-w-0 flex-col items-center justify-center gap-0.5 bg-accent-red px-1 py-1 text-white active:bg-accent-red"
            >
              <span
                aria-hidden="true"
                className="grid h-4 w-4 place-items-center border-2 border-white text-[6px] leading-none sm:h-5 sm:w-5 sm:text-[7px]"
              >
                ■
              </span>
              <span className="text-[12px] font-black uppercase leading-none sm:text-base">
                Stop
              </span>
              <span className="absolute right-1 top-1 hidden border-2 border-white/30 px-1 py-0.5 text-[8px] font-black leading-none text-white/55 sm:inline-block">
                S
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Error toast -------------------------------------------------- */}
      {error ? (
        <div
          role="alert"
          className="fixed bottom-3 left-1/2 z-50 flex w-[min(92vw,560px)] -translate-x-1/2 items-start gap-3 border-[3px] border-ink bg-accent-red p-3 text-white shadow-brutal animate-slide-in sm:bottom-4 sm:p-4"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center border-2 border-white text-[10px] font-black"
          >
            !
          </span>
          <p className="min-w-0 flex-1 text-[11px] font-bold leading-snug sm:text-xs">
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
