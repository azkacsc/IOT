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
import {
  enterLandscapeLock,
  isFullscreen,
  releaseLandscapeLock,
} from "@/lib/fullscreen";

const DIRECTION_UI: Record<
  Direction,
  { glyph: string; label: string; command: string; place: string }
> = {
  forward: { glyph: "▲", label: "Forward", command: "F", place: "col-start-2 row-start-1" },
  backward: { glyph: "▼", label: "Backward", command: "B", place: "col-start-2 row-start-3" },
  left: { glyph: "↺", label: "Left", command: "L", place: "col-start-1 row-start-2" },
  right: { glyph: "↻", label: "Right", command: "R", place: "col-start-3 row-start-2" },
};

/**
 * Screen lock state for the controller: fullscreen + landscape. `locked` tracks
 * the live fullscreen element (via fullscreenchange) so the toggle and the
 * portrait gate stay truthful even when the browser exits fullscreen on its own.
 */
function useScreenLock() {
  const [locked, setLockedState] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setLockedState(isFullscreen());
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    sync();
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  const lock = useCallback(async () => {
    setMessage(null);
    const entered = await enterLandscapeLock();
    if (!entered) {
      setMessage("Browser blocked fullscreen. Try menu → Fullscreen.");
    }
    setLockedState(entered);
    return entered;
  }, []);

  const unlock = useCallback(async () => {
    await releaseLandscapeLock();
    setLockedState(false);
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  return { locked, lock, unlock, message };
}

function BluetoothIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
    >
      <path d="M7 7l10 10-5 4V3l5 4L7 17" />
    </svg>
  );
}

function ChevronIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function LockGlyph({
  locked,
  className = "",
}: {
  locked: boolean;
  className?: string;
}) {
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
      <rect x="5" y="10.5" width="14" height="9.5" />
      {locked ? (
        <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
      ) : (
        <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0" />
      )}
    </svg>
  );
}

function ExitGlyph({ className = "" }: { className?: string }) {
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
      <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
      <path d="M4 12h11" />
      <path d="M11 8l4 4-4 4" />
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
  cancelLabel = "Cancel",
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
            {busy ? "Processing…" : confirmLabel}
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
    turn180,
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
        : "BLE";

  const [turnActive, setTurnActive] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const turnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    locked,
    lock: lockLandscape,
    unlock: unlockLandscape,
    message: landscapeMessage,
  } = useScreenLock();

  /**
   * Entering /controller from the landing CTA keeps the same document alive, so
   * fullscreen survives the client-side navigation and the lock re-applies on
   * mount. A cold load has no user activation yet, so we retry once on the
   * first gesture — the only moment a browser will grant fullscreen.
   */
  useEffect(() => {
    void lockLandscape();

    const onFirstGesture = () => {
      if (!isFullscreen()) void lockLandscape();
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
    turn180();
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
    await unlockLandscape();
    window.location.assign("/");
  }, [disconnect, unlockLandscape]);

  /**
   * A held movement pad — forwarded to startMotion while the pointer is down and
   * released on up/leave/cancel. The four directions form the D-pad cross.
   */
  const movePad = (direction: Direction) => {
    const ui = DIRECTION_UI[direction];
    const active = activeDirection === direction;
    return (
      <button
        key={direction}
        type="button"
        aria-label={`${ui.label}, hold to move`}
        aria-pressed={active}
        data-command={ui.command}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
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
        className={`nb-btn flex min-h-0 min-w-0 touch-none flex-col items-center justify-center gap-[1.2cqmin] ${ui.place} ${
          active
            ? "is-active bg-accent-green text-ink"
            : "bg-surface text-ink active:bg-accent-green"
        }`}
      >
        <span aria-hidden="true" className="text-[7cqmin] leading-none">
          {ui.glyph}
        </span>
        <span className="text-[2.4cqmin] font-black uppercase leading-none tracking-[0.02em]">
          {ui.label}
        </span>
      </button>
    );
  };

  return (
    <main className="controller-shell p-0 [container-type:size]">
      {/* ================================================================ */}
      {/* Top panel — flush to the top edge, its top border cut off          */}
      {/* ================================================================ */}
      <header className="relative z-10 flex shrink-0 items-stretch gap-[1.4cqmin] border-[3px] border-ink bg-surface px-[2cqmin] py-[1.4cqmin] -mt-[3px] shadow-brutal">
        {/* BLE */}
        <button
          type="button"
          onClick={handleBluetoothCard}
          disabled={busyScanning || busyPairing}
          aria-busy={busyScanning || busyPairing}
          aria-label={
            connected
              ? `Disconnect Bluetooth from ${deviceName ?? "Leanbot"}`
              : "Connect to Leanbot over Bluetooth"
          }
          className={`nb-btn flex shrink-0 items-center gap-[1.2cqmin] px-[2.5cqmin] py-[1.4cqmin] text-ink transition-colors duration-150 disabled:cursor-default ${
            connected ? "bg-accent-green" : "bg-accent-yellow"
          }`}
        >
          <BluetoothIcon className="h-[2.6cqmin] w-[2.6cqmin] shrink-0" />
          <span className="truncate text-[2.2cqmin] font-black uppercase leading-none tracking-[-0.01em]">
            {connectLabel}
          </span>
          <ChevronIcon className="h-[2cqmin] w-[2cqmin] shrink-0" />
        </button>

        {/* STATUS */}
        <div className="flex shrink-0 items-center gap-[1.2cqmin] border-[3px] border-ink bg-surface px-[2.5cqmin] text-ink">
          <span className="shrink-0 text-[1.8cqmin] font-extrabold uppercase leading-none tracking-[0.12em] text-ink/55">
            Status
          </span>
          <span className="truncate text-[2.2cqmin] font-black uppercase leading-none tracking-[-0.01em]">
            {robotStatus}
          </span>
        </div>

        {/* spacer */}
        <div className="min-w-0 flex-1" />

        {/* ULTRASONIC */}
        <div
          className="flex shrink-0 items-center gap-[1.5cqmin]"
          aria-label={`Ultrasonic distance ${distance.text}`}
          aria-live="polite"
        >
          <span
            className={`text-[1.8cqmin] font-extrabold uppercase leading-none tracking-[0.14em] ${
              distance.danger ? "text-accent-red" : "text-ink/55"
            }`}
          >
            Ultrasonic
          </span>
          <span
            className={`flex items-center justify-center border-[3px] border-ink px-[2.5cqmin] py-[0.8cqmin] text-[3cqmin] font-black uppercase leading-none tabular-nums tracking-[-0.02em] ${
              distance.danger
                ? "animate-blink bg-accent-red text-white"
                : "bg-surface text-ink"
            }`}
          >
            {distance.text}
          </span>
        </div>

        {/* LOCK — bare icon, no container */}
        <button
          type="button"
          onClick={() => void (locked ? unlockLandscape() : lockLandscape())}
          aria-pressed={locked}
          aria-label={
            locked
              ? "Unlock screen and leave fullscreen"
              : "Lock to landscape fullscreen"
          }
          className={`flex shrink-0 items-center justify-center px-[1.6cqmin] transition-transform duration-75 active:translate-x-[1px] active:translate-y-[1px] ${
            locked ? "text-accent-green" : "text-ink"
          }`}
        >
          <LockGlyph locked={locked} className="h-[4.4cqmin] w-[4.4cqmin]" />
        </button>

        {/* EXIT — bare icon, no container */}
        <button
          type="button"
          onClick={() => setExitOpen(true)}
          aria-label="Exit controller mode"
          className="flex shrink-0 items-center justify-center px-[1.6cqmin] text-ink transition-transform duration-75 active:translate-x-[1px] active:translate-y-[1px]"
        >
          <ExitGlyph className="h-[4.4cqmin] w-[4.4cqmin]" />
        </button>
      </header>

      {/* ================================================================ */}
      {/* Middle — left: speed + movement cross; right: the two grippers     */}
      {/* ================================================================ */}
      <section className="grid min-h-0 flex-1 grid-cols-[1.3fr_1fr] gap-[1.6cqmin] p-[1.6cqmin]">
        <div className="flex min-h-0 min-w-0 flex-col gap-[1.6cqmin]">
          {/* Speed */}
          <div className="flex shrink-0 items-center gap-[1.6cqmin] border-[3px] border-ink bg-surface px-[3cqmin] py-[1.2cqmin] shadow-brutal">
            <span className="shrink-0 text-[1.9cqmin] font-extrabold uppercase leading-none tracking-[0.14em] text-ink/55">
              Speed
            </span>
            <input
              type="range"
              min={SPEED_MIN}
              max={SPEED_MAX}
              step={SPEED_STEP}
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              className="speed-slider min-w-0 flex-1"
              aria-label={`Motor speed: ${speed}`}
              aria-valuetext={`${speed}`}
            />
            <span
              className="shrink-0 border-[3px] border-ink bg-ink px-[1.4cqmin] py-[0.6cqmin] text-[2.4cqmin] font-black leading-none tabular-nums text-accent-yellow"
              aria-live="polite"
            >
              {speed}
            </span>
          </div>

          {/* Movement cross */}
          <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-3 gap-[1.6cqmin]">
            {movePad("forward")}
            {movePad("left")}
            <button
              type="button"
              onClick={handleTurn}
              aria-label="Turn around 180 degrees"
              className={`nb-btn col-start-2 row-start-2 flex min-h-0 min-w-0 flex-col items-center justify-center gap-[0.6cqmin] text-ink ${
                turnActive ? "bg-accent-blue text-white" : "bg-accent-yellow"
              }`}
            >
              <span className="text-[4.6cqmin] font-black leading-none tabular-nums">
                180°
              </span>
              <span className="text-[1.7cqmin] font-extrabold uppercase leading-none tracking-[0.16em]">
                U-Turn
              </span>
            </button>
            {movePad("right")}
            {movePad("backward")}
          </div>
        </div>

        {/* Grippers — two tall buttons */}
        <div className="grid min-h-0 min-w-0 grid-cols-2 gap-[1.6cqmin]">
          <button
            type="button"
            onClick={openGripper}
            aria-pressed={gripperState === "open"}
            aria-label="Open gripper (O)"
            className={`nb-btn flex min-h-0 min-w-0 items-center justify-center px-[1.5cqmin] ${
              gripperState === "open"
                ? "bg-accent-green text-ink"
                : "bg-surface text-ink active:bg-accent-green"
            }`}
          >
            <span className="text-[2.6cqmin] font-black uppercase leading-none tracking-[0.02em]">
              Open Gripper
            </span>
          </button>
          <button
            type="button"
            onClick={closeGripper}
            aria-pressed={gripperState === "closed"}
            aria-label="Close gripper (C)"
            className={`nb-btn flex min-h-0 min-w-0 items-center justify-center px-[1.5cqmin] ${
              gripperState === "closed"
                ? "bg-accent-purple text-white"
                : "bg-surface text-ink active:bg-accent-purple active:text-white"
            }`}
          >
            <span className="text-[2.6cqmin] font-black uppercase leading-none tracking-[0.02em]">
              Close Gripper
            </span>
          </button>
        </div>
      </section>

      {/* ================================================================ */}
      {/* Bottom panel — flush to the bottom edge, bottom border cut off     */}
      {/* ================================================================ */}
      <footer className="relative z-10 flex shrink-0 items-center justify-center gap-[1.6cqmin] border-[3px] border-ink bg-surface px-[2cqmin] py-[1.4cqmin] -mb-[3px] shadow-brutal">
        <button
          type="button"
          onClick={toggleLineFollow}
          aria-pressed={lineFollow}
          className={`nb-btn flex shrink-0 items-center gap-[1.6cqmin] px-[3cqmin] py-[1.6cqmin] ${
            lineFollow ? "bg-accent-purple text-white" : "bg-surface text-ink"
          }`}
        >
          <span className="text-[2.2cqmin] font-black uppercase leading-none tracking-[0.02em]">
            Line Follow
          </span>
          <span
            aria-hidden="true"
            className={`grid h-[2.8cqmin] w-[2.8cqmin] shrink-0 place-items-center border-[3px] text-[1.6cqmin] font-black leading-none ${
              lineFollow
                ? "border-white bg-white text-accent-purple"
                : "border-ink bg-paper text-transparent"
            }`}
          >
            ✓
          </span>
        </button>

        <button
          type="button"
          onClick={toggleAntiCollision}
          aria-pressed={antiCollision}
          className={`nb-btn flex shrink-0 items-center gap-[1.6cqmin] px-[3cqmin] py-[1.6cqmin] ${
            antiCollision ? "bg-accent-blue text-white" : "bg-surface text-ink"
          }`}
        >
          <span className="text-[2.2cqmin] font-black uppercase leading-none tracking-[0.02em]">
            Anti-Collision
          </span>
          <span
            aria-hidden="true"
            className={`grid h-[2.8cqmin] w-[2.8cqmin] shrink-0 place-items-center border-[3px] text-[1.6cqmin] font-black leading-none ${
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
          onClick={stopMotion}
          aria-label="Emergency stop (S)"
          className="nb-btn flex shrink-0 items-center justify-center bg-accent-red px-[4cqmin] py-[1.6cqmin] text-white"
        >
          <span className="text-[2.6cqmin] font-black uppercase leading-none tracking-[0.02em]">
            Stop
          </span>
        </button>
      </footer>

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
            aria-label="Dismiss error message"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Exit confirmation -------------------------------------------- */}
      <ConfirmModal
        open={exitOpen}
        danger
        busy={busy}
        title="Exit controller mode?"
        body="The robot connection will stop and screen orientation will be restored."
        confirmLabel="Yes, Exit"
        onConfirm={() => void confirmExit()}
        onCancel={() => setExitOpen(false)}
      />

      {/* Bluetooth disconnect confirmation ---------------------------- */}
      <ConfirmModal
        open={disconnectOpen}
        busy={busy}
        title={`Disconnect Bluetooth from ${deviceName ?? "Leanbot"}?`}
        body="A stop command is sent first, then the robot disconnects and returns to ready-to-connect."
        confirmLabel="Disconnect"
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
        aria-label="Landscape mode locked"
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
          Orientation locked / landscape
        </div>

        <h2 className="max-w-sm text-[clamp(1.35rem,5.5vw,1.9rem)] font-black uppercase leading-[1.05] tracking-[-0.03em]">
          Landscape Mode Locked — Turn Your Device Horizontal
        </h2>

        <p className="max-w-xs text-[12px] font-medium leading-relaxed text-ink/55">
          This controller is built for two thumbs. Turn your phone horizontal so
          the D-Pad and actuator panel are reachable at once.
        </p>

        <button
          type="button"
          onClick={() => void lockLandscape()}
          className="nb-btn bg-accent-yellow px-5 py-3 text-[11px] font-black uppercase tracking-[0.03em]"
        >
          Try Fullscreen Landscape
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
