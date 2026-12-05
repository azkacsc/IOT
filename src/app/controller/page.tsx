import type { Metadata } from "next";
import { LeanbotController } from "@/components/LeanbotController";

export const metadata: Metadata = {
  title: "Controller",
  description:
    "Pyshis landscape control deck for the Leanbot robot: Web Bluetooth BLE, D-Pad, motor speed, ultrasonic anti-collision, line follower, and gripper.",
};

export default function ControllerPage() {
  return <LeanbotController />;
}
