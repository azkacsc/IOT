"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clampSpeed,
  DIRECTION_COMMAND,
  DIRECTION_LABEL,
  DANGER_DISTANCE_CM,
  HEARTBEAT_MS,
  LEANBOT_SERVICES,
  parseDistanceLine,
  SPEED_DEFAULT,
  type Direction,
} from "@/lib/leanbot";

export type ConnectionPhase =
  | "idle"
  | "scanning"
  | "pairing"
  | "connected"
  | "error";

export type GripperState = "open" | "closed" | null;

type ActiveMotion = {
  direction: Direction;
  pointerId: number;
};

type BluetoothNavigator = Navigator & {
  bluetooth?: Bluetooth;
};

function getBluetooth(): Bluetooth | undefined {
  if (typeof navigator === "undefined") return undefined;
  if (!("bluetooth" in navigator)) return undefined;
  return (navigator as BluetoothNavigator).bluetooth;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Terjadi kesalahan Bluetooth yang tidak dikenal.";
}

export function useLeanbot() {
  const [phase, setPhase] = useState<ConnectionPhase>("idle");
  const [connected, setConnected] = useState(false);
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [robotStatus, setRobotStatus] = useState("Standby");
  const [distanceCm, setDistanceCm] = useState<number | null>(null);
  const [speed, setSpeedState] = useState(SPEED_DEFAULT);
  const [antiCollision, setAntiCollision] = useState(true);
  const [lineFollow, setLineFollow] = useState(false);
  const [activeDirection, setActiveDirection] = useState<Direction | null>(null);
  const [gripperState, setGripperState] = useState<GripperState>(null);
  const [error, setError] = useState<string | null>(null);

  const deviceRef = useRef<BluetoothDevice | null>(null);
  const writeCharRef = useRef<BluetoothRemoteGATTCharacteristic | null>(null);
  const notifyCharRef = useRef<BluetoothRemoteGATTCharacteristic | null>(null);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const activeMotionRef = useRef<ActiveMotion | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rxBufferRef = useRef("");
  const connectedRef = useRef(false);
  const lineFollowRef = useRef(false);
  const speedRef = useRef(SPEED_DEFAULT);
  const antiCollisionRef = useRef(true);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectHandlerRef = useRef<{
    device: BluetoothDevice;
    handler: () => void;
  } | null>(null);
  const notifyHandlerRef = useRef<{
    characteristic: BluetoothRemoteGATTCharacteristic;
    handler: (event: Event) => void;
  } | null>(null);

  const baseStatus = useCallback(() => {
    if (!connectedRef.current) return "Standby";
    if (lineFollowRef.current) return "Auto Line";
    return "Siap";
  }, []);

  const showStatus = useCallback(
    (text: string, revertAfterMs?: number) => {
      setRobotStatus(text);
      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current);
        statusTimerRef.current = null;
      }
      if (revertAfterMs) {
        statusTimerRef.current = setTimeout(() => {
          statusTimerRef.current = null;
          setRobotStatus(lineFollowRef.current ? "Auto Line" : baseStatus());
        }, revertAfterMs);
      }
    },
    [baseStatus],
  );

  const sendRaw = useCallback((payload: string): Promise<void> => {
    const characteristic = writeCharRef.current;
    if (!characteristic) return Promise.resolve();

    const task = writeQueueRef.current
      .catch(() => undefined)
      .then(async () => {
        const data = new TextEncoder().encode(payload);
        try {
          if (
            characteristic.properties.write &&
            typeof characteristic.writeValueWithResponse === "function"
          ) {
            await characteristic.writeValueWithResponse(data);
            return;
          }
          if (
            characteristic.properties.writeWithoutResponse &&
            typeof characteristic.writeValueWithoutResponse === "function"
          ) {
            await characteristic.writeValueWithoutResponse(data);
            return;
          }
          await characteristic.writeValue(data);
        } catch (writeError) {
          // A dropped write should never break the heartbeat loop or the queue.
          console.warn("[Leanbot] Gagal menulis karakteristik:", writeError);
        }
      });

    writeQueueRef.current = task;
    return task;
  }, []);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  const startHeartbeat = useCallback(() => {
    stopHeartbeat();
    heartbeatRef.current = setInterval(() => {
      void sendRaw("H");
    }, HEARTBEAT_MS);
  }, [sendRaw, stopHeartbeat]);

  const releaseMotion = useCallback(
    (pointerId?: number) => {
      const active = activeMotionRef.current;
      if (!active) return;
      if (pointerId !== undefined && active.pointerId !== pointerId) return;

      activeMotionRef.current = null;
      stopHeartbeat();
      setActiveDirection(null);
      void sendRaw("S");
      showStatus("Berhenti", 700);
    },
    [sendRaw, showStatus, stopHeartbeat],
  );

  const startMotion = useCallback(
    (direction: Direction, pointerId: number) => {
      const previous = activeMotionRef.current;
      if (previous) {
        if (previous.direction === direction) return;
        releaseMotion(previous.pointerId);
      }

      if (lineFollowRef.current) {
        lineFollowRef.current = false;
        setLineFollow(false);
        void sendRaw("M0\n");
      }

      activeMotionRef.current = { direction, pointerId };
      setActiveDirection(direction);
      showStatus(DIRECTION_LABEL[direction]);
      void sendRaw(DIRECTION_COMMAND[direction]);
      startHeartbeat();
    },
    [releaseMotion, sendRaw, showStatus, startHeartbeat],
  );

  const emergencyStop = useCallback(() => {
    stopHeartbeat();
    if (activeMotionRef.current) {
      activeMotionRef.current = null;
      setActiveDirection(null);
    }
    void sendRaw("S");
    showStatus("Berhenti", 900);
  }, [sendRaw, showStatus, stopHeartbeat]);

  const toggleAntiCollision = useCallback(() => {
    setAntiCollision((current) => {
      const next = !current;
      antiCollisionRef.current = next;
      void sendRaw(next ? "A1\n" : "A0\n");
      showStatus(next ? "Guard ON" : "Guard OFF", 1200);
      return next;
    });
  }, [sendRaw, showStatus]);

  const toggleLineFollow = useCallback(() => {
    setLineFollow((current) => {
      const next = !current;
      lineFollowRef.current = next;
      setGripperState(null);
      void sendRaw(next ? "M1\n" : "M0\n");
      showStatus(next ? "Auto Line" : "Manual");
      return next;
    });
  }, [sendRaw, showStatus]);

  const setSpeed = useCallback(
    (nextValue: number) => {
      const next = clampSpeed(nextValue);
      speedRef.current = next;
      setSpeedState(next);
      showStatus(`Speed ${next}`, 1000);
      if (speedTimerRef.current) clearTimeout(speedTimerRef.current);
      speedTimerRef.current = setTimeout(() => {
        speedTimerRef.current = null;
        void sendRaw(`V${next}\n`);
      }, 70);
    },
    [sendRaw, showStatus],
  );

  const turn360 = useCallback(() => {
    void sendRaw("T");
    setGripperState(null);
    showStatus("Putar 360°", 1400);
  }, [sendRaw, showStatus]);

  const openGripper = useCallback(() => {
    void sendRaw("O");
    setGripperState("open");
    showStatus("Capit Buka", 1100);
  }, [sendRaw, showStatus]);

  const closeGripper = useCallback(() => {
    void sendRaw("C");
    setGripperState("closed");
    showStatus("Capit Tutup", 1100);
  }, [sendRaw, showStatus]);

  const clearError = useCallback(() => setError(null), []);

  const teardown = useCallback(() => {
    stopHeartbeat();
    activeMotionRef.current = null;
    setActiveDirection(null);
    connectedRef.current = false;
    setConnected(false);
    setDistanceCm(null);
    setGripperState(null);
    rxBufferRef.current = "";

    const notifyListener = notifyHandlerRef.current;
    if (notifyListener) {
      notifyListener.characteristic.removeEventListener(
        "characteristicvaluechanged",
        notifyListener.handler,
      );
      notifyHandlerRef.current = null;
    }
    notifyCharRef.current = null;
    writeCharRef.current = null;
    deviceRef.current = null;
  }, [stopHeartbeat]);

  /**
   * Intentional disconnect used by the controller exit flow and the
   * Bluetooth card toggle: stop motion first, detach the disconnect listener
   * (so the user does not get a spurious "connection lost" toast), then drop
   * the GATT link and reset every piece of UI state back to "ready".
   */
  const disconnect = useCallback(async () => {
    stopHeartbeat();
    activeMotionRef.current = null;
    setActiveDirection(null);

    // Best-effort stop command; never let a stalled write block the teardown.
    await Promise.race([
      sendRaw("S\n"),
      new Promise<void>((resolve) => setTimeout(resolve, 500)),
    ]);

    const reconnectListener = reconnectHandlerRef.current;
    if (reconnectListener) {
      reconnectListener.device.removeEventListener(
        "gattserverdisconnected",
        reconnectListener.handler,
      );
      reconnectHandlerRef.current = null;
    }

    const device = deviceRef.current;
    try {
      if (device?.gatt?.connected) device.gatt.disconnect();
    } catch {
      // Already disconnected: nothing left to release.
    }

    teardown();
    setDeviceName(null);
    setPhase("idle");
    setRobotStatus("Standby");
  }, [sendRaw, stopHeartbeat, teardown]);

  const connect = useCallback(async () => {
    if (phase === "scanning" || phase === "pairing") return;

    const bluetooth = getBluetooth();
    if (!bluetooth) {
      setPhase("error");
      setError(
        "Web Bluetooth tidak tersedia. Gunakan Chrome/Edge terbaru di Android, desktop, atau halaman HTTPS/localhost.",
      );
      return;
    }

    setError(null);
    setPhase("scanning");

    let device: BluetoothDevice;
    try {
      device = await bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [...LEANBOT_SERVICES],
      });
    } catch (requestError) {
      setPhase("idle");
      const message = errorMessage(requestError);
      if (!/cancel|user|chooser|no device/i.test(message)) {
        setError(message);
      }
      return;
    }

    if (reconnectHandlerRef.current) {
      reconnectHandlerRef.current.device.removeEventListener(
        "gattserverdisconnected",
        reconnectHandlerRef.current.handler,
      );
    }
    if (notifyHandlerRef.current) {
      notifyHandlerRef.current.characteristic.removeEventListener(
        "characteristicvaluechanged",
        notifyHandlerRef.current.handler,
      );
      notifyHandlerRef.current = null;
    }

    deviceRef.current = device;
    setDeviceName(device.name || null);
    setPhase("pairing");

    const onDisconnected = () => {
      teardown();
      setPhase("idle");
      setRobotStatus("Standby");
      setError("Koneksi Bluetooth terputus. Tekan Connect untuk menyambung ulang.");
    };
    device.addEventListener("gattserverdisconnected", onDisconnected);
    reconnectHandlerRef.current = { device, handler: onDisconnected };

    try {
      if (!device.gatt) {
        throw new Error("Perangkat tidak menyediakan GATT server.");
      }
      const server = await device.gatt.connect();
      const services = await server.getPrimaryServices();

      let writeChar: BluetoothRemoteGATTCharacteristic | null = null;
      let notifyChar: BluetoothRemoteGATTCharacteristic | null = null;
      const allCharacteristics: BluetoothRemoteGATTCharacteristic[] = [];

      for (const service of services) {
        let characteristics: BluetoothRemoteGATTCharacteristic[] = [];
        try {
          characteristics = await service.getCharacteristics();
        } catch {
          continue;
        }
        for (const characteristic of characteristics) {
          allCharacteristics.push(characteristic);
          const props = characteristic.properties;
          const canWrite = props.write || props.writeWithoutResponse;
          // Prefer write-with-response for command integrity when it exists.
          if (canWrite && (!writeChar || (props.write && !writeChar.properties.write))) {
            writeChar = characteristic;
          }
          if (
            (props.notify || props.indicate) &&
            (!notifyChar || (props.notify && !notifyChar.properties.notify))
          ) {
            notifyChar = characteristic;
          }
        }
      }

      if (!writeChar) {
        throw new Error(
          "Karakteristik write/writeWithoutResponse tidak ditemukan pada layanan BLE Leanbot.",
        );
      }

      writeCharRef.current = writeChar;

      if (notifyChar) {
        notifyCharRef.current = notifyChar;
        try {
          await notifyChar.startNotifications();
        } catch {
          // Some modules keep notifications on permanently; still attach a listener.
        }
        const handler = (event: Event) => {
          const target = event.target as BluetoothRemoteGATTCharacteristic;
          if (!target.value) return;

          const chunk = new TextDecoder("utf-8").decode(target.value);
          rxBufferRef.current += chunk;

          const lines = rxBufferRef.current.split(/\r?\n/);
          rxBufferRef.current = lines.pop() ?? "";

          if (rxBufferRef.current.length > 64) {
            rxBufferRef.current = rxBufferRef.current.slice(-64);
          }

          for (const line of lines) {
            const reading = parseDistanceLine(line);
            if (reading !== null) setDistanceCm(reading);
          }
        };
        notifyChar.addEventListener("characteristicvaluechanged", handler);
        notifyHandlerRef.current = { characteristic: notifyChar, handler };
      }

      connectedRef.current = true;
      setConnected(true);
      setPhase("connected");
      setRobotStatus("Siap");

      // Push the UI state into the firmware so defaults and sliders agree.
      void sendRaw(`V${speedRef.current}\n`);
      void sendRaw(antiCollisionRef.current ? "A1\n" : "A0\n");
      void sendRaw(lineFollowRef.current ? "M1\n" : "M0\n");
    } catch (connectionError) {
      teardown();
      try {
        if (device.gatt?.connected) device.gatt.disconnect();
      } catch {
        // ignore cleanup failures
      }
      setPhase("error");
      setError(errorMessage(connectionError));
    }
  }, [phase, sendRaw, teardown]);

  useEffect(() => {
    const handleGlobalPointerUp = (event: PointerEvent) => {
      releaseMotion(event.pointerId);
    };
    const handleGlobalPointerCancel = (event: PointerEvent) => {
      releaseMotion(event.pointerId);
    };
    const handleWindowBlur = () => {
      const active = activeMotionRef.current;
      if (active) releaseMotion(active.pointerId);
    };
    const handleVisibility = () => {
      if (document.visibilityState !== "visible") {
        const active = activeMotionRef.current;
        if (active) releaseMotion(active.pointerId);
      }
    };

    window.addEventListener("pointerup", handleGlobalPointerUp);
    window.addEventListener("pointercancel", handleGlobalPointerCancel);
    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pointerup", handleGlobalPointerUp);
      window.removeEventListener("pointercancel", handleGlobalPointerCancel);
      window.removeEventListener("blur", handleWindowBlur);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [releaseMotion]);

  useEffect(() => {
    return () => {
      stopHeartbeat();
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      if (speedTimerRef.current) clearTimeout(speedTimerRef.current);
      const notifyListener = notifyHandlerRef.current;
      if (notifyListener) {
        notifyListener.characteristic.removeEventListener(
          "characteristicvaluechanged",
          notifyListener.handler,
        );
      }
      const reconnectListener = reconnectHandlerRef.current;
      if (reconnectListener) {
        reconnectListener.device.removeEventListener(
          "gattserverdisconnected",
          reconnectListener.handler,
        );
      }
      try {
        if (deviceRef.current?.gatt?.connected) {
          deviceRef.current.gatt.disconnect();
        }
      } catch {
        // ignore teardown races
      }
    };
  }, [stopHeartbeat]);

  return {
    phase,
    connected,
    deviceName,
    robotStatus,
    distanceCm,
    distanceDanger: distanceCm !== null && distanceCm > 0 && distanceCm < DANGER_DISTANCE_CM,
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
    stopMotion: emergencyStop,
    turn360,
    openGripper,
    closeGripper,
  };
}

export type LeanbotController = ReturnType<typeof useLeanbot>;
