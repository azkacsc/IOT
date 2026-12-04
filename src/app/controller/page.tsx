import type { Metadata } from "next";
import { LeanbotController } from "@/components/LeanbotController";

export const metadata: Metadata = {
  title: "Controller",
  description:
    "Control deck Leanbot landscape: Web Bluetooth BLE, D-Pad, kecepatan motor, ultrasonic anti-tabrak, line follower, dan capit.",
};

export default function ControllerPage() {
  return <LeanbotController />;
}
