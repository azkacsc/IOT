export const LEANBOT_SERVICES = [
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
] as const;

export const SPEED_MIN = 300;
export const SPEED_MAX = 2000;
export const SPEED_STEP = 50;
export const SPEED_DEFAULT = 1000;

/** Readings under this threshold are treated as a collision hazard. */
export const DANGER_DISTANCE_CM = 15;

/** Valid values for the firmware's Ultrasonic watchdog; 0 means "no echo". */
export const MAX_SENSOR_CM = 1000;

export const HEARTBEAT_MS = 300;

export type Direction = "forward" | "backward" | "left" | "right";

export const DIRECTION_COMMAND: Record<Direction, "F" | "B" | "L" | "R"> = {
  forward: "F",
  backward: "B",
  left: "L",
  right: "R",
};

export const DIRECTION_LABEL: Record<Direction, string> = {
  forward: "Forward",
  backward: "Backward",
  left: "Left",
  right: "Right",
};

export function clampSpeed(value: number): number {
  if (!Number.isFinite(value)) return SPEED_DEFAULT;
  const stepped = Math.round(value / SPEED_STEP) * SPEED_STEP;
  return Math.min(SPEED_MAX, Math.max(SPEED_MIN, stepped));
}

export type DistanceReading = {
  text: string;
  danger: boolean;
  outOfRange: boolean;
};

export function interpretDistance(cm: number | null): DistanceReading {
  if (cm === null || !Number.isFinite(cm)) {
    return { text: "-- cm", danger: false, outOfRange: false };
  }

  if (cm === 0 || cm >= MAX_SENSOR_CM) {
    return { text: "> 100 cm", danger: false, outOfRange: true };
  }

  const rounded = Math.max(0, Math.round(cm));
  return {
    text: `${rounded} cm`,
    danger: rounded < DANGER_DISTANCE_CM,
    outOfRange: false,
  };
}

/** Extracts a `D<number>` telemetry reading from one complete serial line. */
export function parseDistanceLine(line: string): number | null {
  const match = /(?:^|\s)D\s*(\d+)\s*$/.exec(line.trim());
  if (!match) return null;
  const value = Number.parseInt(match[1], 10);
  return Number.isFinite(value) ? value : null;
}
