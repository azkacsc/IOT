import type { Metadata } from "next";
import { LeanbotModel } from "@/components/LeanbotModel";
import { OpenControllerButton } from "@/components/OpenControllerButton";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "Leanbot BLE Controller",
  description:
    "Serverless web controller for Leanbot: Web Bluetooth, ultrasonic protection, motor & gripper control, and PWA offline cache.",
};

const TX_COMMANDS = [
  { key: "F", label: "Forward", detail: "Hold" },
  { key: "B", label: "Backward", detail: "Hold" },
  { key: "L", label: "Rotate left", detail: "Hold" },
  { key: "R", label: "Rotate right", detail: "Hold" },
  { key: "S", label: "Stop", detail: "Release" },
  { key: "T", label: "U-Turn 180°", detail: "Once" },
  { key: "O", label: "Open gripper", detail: "Actuator" },
  { key: "C", label: "Close gripper", detail: "Actuator" },
  { key: "V", label: "Speed", detail: "300–2000" },
  { key: "A", label: "Anti-collision", detail: "ON / OFF" },
  { key: "M", label: "Line follow", detail: "ON / OFF" },
  { key: "H", label: "Heartbeat", detail: "300 ms" },
];

const FEATURES = [
  {
    index: "01",
    title: "Direct Bluetooth",
    body: "Web Bluetooth opens a BLE channel straight from the browser to Leanbot. No MQTT, no backend, no middle server that has to stay alive.",
    tag: "GATT / BLE",
    accent: "bg-accent-yellow",
  },
  {
    index: "02",
    title: "Ultrasonic anti-collision",
    body: "Telemetry D<number> is read in real time from Leanbot.pingCm(). Under 15 cm the distance panel turns red and the firmware protection stays armed.",
    tag: "D<cm> / GUARD",
    accent: "bg-accent-red text-white",
  },
  {
    index: "03",
    title: "Precise motors & gripper",
    body: "Drive LbMotion from the D-Pad with a 300 ms heartbeat failsafe, plus LbGripper to open or close the gripper from the touch screen.",
    tag: "LbMotion / LbGripper",
    accent: "bg-accent-green",
  },
  {
    index: "04",
    title: "Full offline cache",
    body: "The Service Worker stores /controller and every one of its chunks, so the control deck still opens without internet. This landing page still needs a connection.",
    tag: "SW / MANIFEST",
    accent: "bg-accent-purple text-white",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Prepare Leanbot",
    body: "Power the robot on and make sure the LB555870 BLE module isn't bound to another device. Turn on Bluetooth on your phone or laptop.",
  },
  {
    number: "02",
    title: "Connect & pair",
    body: "Tap the Connect button, pick Leanbot in the Web Bluetooth chooser, then allow access. The app finds the write and notify characteristics automatically.",
  },
  {
    number: "03",
    title: "Take control",
    body: "Hold a direction button to move — heartbeat H is sent every 300 ms and S fires automatically when you let go. Dial in speed, guard, line follower, and gripper.",
  },
];

const MARQUEE = [
  "Serial BLE",
  "F · B · L · R · S",
  "T · O · C",
  "V300–V2000",
  "A1 / A0",
  "M1 / M0",
  "H / 300 ms",
  "RX: D<cm>",
  "No server · No cloud",
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-paper text-ink">
      {/* ---------------------------------------------------------------- */}
      {/* Nav                                                              */}
      {/* ---------------------------------------------------------------- */}
      <header className="sticky top-0 z-40 border-b-[3px] border-ink bg-paper">
        <div className="landing-header-inner flex w-full items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4 md:px-10 md:py-5 lg:px-16">
          <a
            href="/"
            className="group flex min-w-0 items-center gap-3"
            aria-label="Leanbot BLE Controller — home"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center border-[3px] border-ink bg-accent-yellow text-xl font-black shadow-brutal-sm transition-transform group-hover:-translate-y-0.5">
              LB
            </span>
            <span className="min-w-0 leading-none">
              <span className="block text-sm font-black uppercase tracking-[0.14em]">
                Leanbot
              </span>
              <span className="mt-1 block truncate text-[9px] font-bold uppercase tracking-[0.22em] text-ink/50">
                BLE Control Deck / 01
              </span>
            </span>
          </a>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 border-[3px] border-ink bg-surface px-3 py-2 text-[9px] font-extrabold uppercase tracking-[0.16em] md:inline-flex">
              <span className="h-2 w-2 animate-blink bg-accent-green" />
              Offline ready
            </span>
            <ThemeToggle iconOnly />
            <OpenControllerButton variant="nav" label="Controller →" />
          </div>
        </div>
      </header>

      {/* Protocol ticker */}
      <div className="landing-ticker border-b-[3px] border-ink bg-ink text-paper">
        <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 text-[9px] font-bold uppercase tracking-[0.18em] sm:px-6 sm:text-[10px] lg:px-16">
          <span className="text-accent-yellow">Serial BLE</span>
          <span>F · B · L · R · S</span>
          <span>T · O · C</span>
          <span>V300–V2000</span>
          <span>A1 / A0</span>
          <span>M1 / M0</span>
          <span>H / 300 ms</span>
          <span className="ml-auto hidden text-paper/50 sm:inline">RX: D&lt;cm&gt;</span>
        </div>
      </div>

      <main>
        {/* -------------------------------------------------------------- */}
        {/* Hero                                                           */}
        {/* -------------------------------------------------------------- */}
        <section className="landing-hero relative flex flex-col overflow-hidden lg:min-h-[calc(100svh-7.25rem)]">
          <div
            aria-hidden="true"
            className="leanbot-fog pointer-events-none absolute inset-0"
          />
          <div className="relative grid w-full flex-1 items-center gap-9 px-4 py-9 sm:gap-10 sm:px-6 sm:py-12 md:px-10 md:py-16 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:px-16">
          <div>
            <div className="landing-hero-eyebrow inline-flex items-center gap-2 border-[3px] border-ink bg-surface px-3 py-2 text-[9px] font-extrabold uppercase tracking-[0.18em] shadow-brutal-sm sm:text-[10px]">
              <span className="h-2 w-2 bg-accent-blue" />
              Web Bluetooth · No server
            </div>

            <h1 className="landing-hero-title mt-5 text-[clamp(2.7rem,7vw,5.6rem)] font-black uppercase leading-[0.88] tracking-[-0.055em]">
              Control
              <br />
              Leanbot,
              <br />
              <span className="inline-block -rotate-1 border-[3px] border-ink bg-accent-yellow px-2 pb-1 shadow-brutal">
                without a server.
              </span>
            </h1>

            <p className="landing-hero-copy mt-6 max-w-xl text-[15px] font-medium leading-relaxed text-ink/70 sm:text-base">
              Send serial commands straight to Leanbot over Web Bluetooth, watch
              ultrasonic distance in real time, then drive the motors and gripper
              from a single tab.
            </p>

            <div className="landing-hero-actions mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <OpenControllerButton className="w-full sm:w-auto" />
              <a
                href="#system"
                className="nb-btn inline-flex w-full items-center justify-center gap-2 bg-surface px-5 py-4 text-sm font-black uppercase sm:w-auto"
              >
                Explore the system
                <span aria-hidden="true" className="text-base leading-none">
                  ↓
                </span>
              </a>
            </div>
          </div>

          {/* Hero visual: the real Leanbot 3D model from the Pythaverse
              digital twin (see src/lib/leanbot-model.ts), open on a blueprint
              plane that fades into fog the further it spreads. */}
          <div className="relative flex min-h-[40vh] w-full items-center justify-center lg:min-h-[60vh]">
            <div
              role="img"
              aria-label="Interactive 3D model of the Leanbot robot"
              className="relative aspect-[4/3] w-full max-w-[820px]"
            >
              <LeanbotModel />
            </div>
          </div>
          </div>

          {/* Infinite protocol banner pinned to the foot of the hero */}
          <div className="marquee relative z-10 w-full overflow-hidden border-t-[3px] border-ink bg-ink text-paper">
            <div className="marquee-track py-3 text-[10px] font-bold uppercase tracking-[0.2em] sm:text-[11px]">
              {[0, 1].map((copy) => (
                <span
                  key={copy}
                  aria-hidden={copy === 1}
                  className="flex shrink-0 items-center"
                >
                  {MARQUEE.map((token) => (
                    <span key={token} className="flex items-center">
                      <span className="px-5">{token}</span>
                      <span className="text-accent-yellow">◆</span>
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------------- */}
        {/* Capabilities                                                   */}
        {/* -------------------------------------------------------------- */}
        <section id="system" className="scroll-mt-24 border-t-[3px] border-ink">
          <div className="w-full px-4 py-10 sm:px-6 md:px-10 md:py-16 lg:px-16">
            <div className="flex flex-col justify-between gap-4 border-b-[3px] border-ink pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="label-xs">System / 01</p>
                <h2 className="mt-2 text-[clamp(2rem,4.5vw,3.4rem)] font-black uppercase leading-[0.9] tracking-[-0.045em]">
                  Four layers
                  <br />
                  of control.
                </h2>
              </div>
              <p className="max-w-sm text-sm font-medium leading-relaxed text-ink/60">
                From the BLE radio down to the browser cache. Everything runs in a
                single tab, with no native install and no middleman.
              </p>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {FEATURES.map((feature) => (
                <article
                  key={feature.index}
                  className="group flex flex-col border-[3px] border-ink bg-surface shadow-brutal transition-transform hover:-translate-y-0.5 sm:p-5"
                >
                  <div className="flex items-stretch justify-between border-b-[3px] border-ink sm:border-b-0">
                    <div className="p-4 sm:p-0">
                      <span className="text-[10px] font-black tabular-nums text-ink/35">
                        /{feature.index}
                      </span>
                      <h3 className="mt-1 text-xl font-black uppercase leading-tight tracking-[-0.02em] sm:mt-2 sm:text-2xl">
                        {feature.title}
                      </h3>
                    </div>
                    <span
                      className={`grid w-24 shrink-0 place-items-center border-l-[3px] border-ink px-2 text-center text-[8px] font-extrabold uppercase leading-tight tracking-[0.12em] sm:w-28 sm:border-l-0 sm:border-[3px] ${feature.accent}`}
                    >
                      {feature.tag}
                    </span>
                  </div>
                  <p className="border-t-[3px] border-ink p-4 text-[13px] font-medium leading-relaxed text-ink/65 sm:border-t-0 sm:p-0 sm:pt-4 sm:text-sm">
                    {feature.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------------- */}
        {/* Protocol                                                       */}
        {/* -------------------------------------------------------------- */}
        <section id="protocol" className="scroll-mt-24 border-t-[3px] border-ink bg-surface">
          <div className="w-full px-4 py-10 sm:px-6 md:px-10 md:py-16 lg:px-16">
            <div className="grid gap-8 lg:grid-cols-[0.78fr_1.22fr] lg:gap-12">
              <div>
                <p className="label-xs">Protocol / 02</p>
                <h2 className="mt-2 text-[clamp(2rem,4.5vw,3.4rem)] font-black uppercase leading-[0.9] tracking-[-0.045em]">
                  Serial
                  <br />
                  BLE,
                  <br />
                  <span className="inline-block bg-accent-yellow px-1">as it is.</span>
                </h2>
                <p className="mt-5 max-w-md text-sm font-medium leading-relaxed text-ink/60">
                  TX commands are written as characters to the characteristic that
                  supports <strong className="text-ink">write</strong> or{" "}
                  <strong className="text-ink">writeWithoutResponse</strong>.
                  RX telemetry arrives over{" "}
                  <strong className="text-ink">notify</strong> as a single line.
                </p>

                <div className="mt-6 space-y-3">
                  <div className="border-[3px] border-ink bg-paper p-4 shadow-brutal-sm">
                    <p className="label-xs">Active service UUID</p>
                    <code className="mt-2 block break-all text-[11px] font-bold leading-relaxed text-ink/80">
                      0000ffe0-0000-1000-8000-00805f9b34fb
                      <br />
                      6e400001-b5a3-f393-e0a9-e50e24dcca9e
                    </code>
                  </div>
                  <div className="flex items-center justify-between border-[3px] border-ink bg-accent-yellow p-4">
                    <div>
                      <p className="label-xs text-ink/60">RX telemetry</p>
                      <code className="mt-1 block text-lg font-black">D45\n</code>
                    </div>
                    <div className="border-[3px] border-ink bg-ink px-3 py-2 text-[10px] font-black uppercase text-accent-yellow">
                      &lt; 15 cm = DANGER
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {TX_COMMANDS.map((command) => (
                    <div
                      key={command.key}
                      className="flex items-center gap-3 border-[3px] border-ink bg-paper px-3 py-2.5"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center border-[3px] border-ink bg-surface text-sm font-black">
                        {command.key}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-extrabold uppercase leading-tight">
                          {command.label}
                        </span>
                        <span className="mt-0.5 block truncate text-[9px] font-bold uppercase tracking-[0.08em] text-ink/40">
                          {command.detail}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-[3px] border-ink bg-ink p-4 text-paper shadow-brutal">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-paper/55">
                      Heartbeat failsafe
                    </p>
                    <span className="bg-accent-yellow px-2 py-1 text-[9px] font-black uppercase text-ink">
                      300 ms
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-paper/80">
                    While a direction button is held,{" "}
                    <code className="bg-paper/10 px-1.5 py-0.5 font-bold text-paper">H</code>{" "}
                    is sent every 300 ms. Lift your finger →{" "}
                    <code className="bg-paper/10 px-1.5 py-0.5 font-bold text-paper">S</code>{" "}
                    is sent immediately. If the heartbeat stops, firmware auto-stops
                    before the robot hits anything.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------------- */}
        {/* Steps                                                          */}
        {/* -------------------------------------------------------------- */}
        <section id="steps" className="scroll-mt-24 border-t-[3px] border-ink">
          <div className="w-full px-4 py-10 sm:px-6 md:px-10 md:py-16 lg:px-16">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="label-xs">Sequence / 03</p>
                <h2 className="mt-2 text-[clamp(2rem,4.5vw,3.4rem)] font-black uppercase leading-[0.9] tracking-[-0.045em]">
                  Three steps,
                  <br />
                  one controller.
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 self-start border-[3px] border-ink bg-accent-green px-3 py-2 text-[9px] font-black uppercase tracking-[0.12em] shadow-brutal-sm">
                <span className="h-2 w-2 bg-ink" />
                No pairing PIN
              </div>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <article
                  key={step.number}
                  className="relative flex flex-col border-[3px] border-ink bg-surface p-5 shadow-brutal"
                >
                  <div className="flex items-start justify-between">
                    <span className="text-4xl font-black leading-none tabular-nums text-ink/15">
                      {step.number}
                    </span>
                    {index < STEPS.length - 1 ? (
                      <span className="hidden text-lg font-black text-ink/30 md:block" aria-hidden="true">
                        →
                      </span>
                    ) : (
                      <span className="text-lg font-black text-ink/30" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-lg font-black uppercase leading-tight">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[13px] font-medium leading-relaxed text-ink/60">
                    {step.body}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-5 grid gap-5 border-[3px] border-ink bg-accent-yellow p-5 shadow-brutal sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink/50">
                  Compatibility
                </p>
                <p className="mt-1.5 max-w-2xl text-sm font-semibold leading-relaxed text-ink/80">
                  Web Bluetooth needs a recent Chrome or Edge and a secure context
                  (HTTPS or localhost). On Android, enable Bluetooth and the Nearby
                  Devices permission. iOS doesn&apos;t support Web Bluetooth yet.
                </p>
              </div>
              <OpenControllerButton
                variant="footer"
                label="Start controlling →"
                className="w-full sm:w-auto"
              />
            </div>
          </div>
        </section>
      </main>

      {/* ---------------------------------------------------------------- */}
      {/* Footer                                                           */}
      {/* ---------------------------------------------------------------- */}
      <footer className="border-t-[3px] border-ink bg-ink text-paper">
        <div className="w-full px-4 py-11 sm:px-6 sm:py-14 md:px-10 lg:px-16">
          <div className="grid gap-9 sm:grid-cols-2 md:grid-cols-[1.5fr_1fr_1.1fr] md:gap-12">
            {/* Brand */}
            <div className="sm:col-span-2 md:col-span-1">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center border-[3px] border-paper bg-accent-yellow text-base font-black text-ink shadow-brutal-sm">
                  LB
                </span>
                <span className="text-xl font-black uppercase tracking-[0.1em]">
                  Leanbot
                </span>
              </div>
              <p className="mt-4 max-w-sm text-[13px] font-medium normal-case leading-relaxed tracking-normal text-paper/70">
                A Web Bluetooth control deck for the Leanbot educational robot.
                It runs entirely in the browser, works offline, and needs no
                server in the middle.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 border-2 border-paper/40 px-3 py-2 text-[9px] font-extrabold uppercase tracking-[0.16em]">
                <span className="h-1.5 w-1.5 animate-blink bg-accent-green" />
                Offline first · PWA
              </div>
            </div>

            {/* Navigate */}
            <nav aria-label="Footer navigation">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-paper/45">
                Navigate
              </p>
              <ul className="mt-4 space-y-3 text-[13px] font-bold uppercase tracking-[0.05em]">
                <li>
                  <a className="transition-colors hover:text-accent-yellow" href="/">
                    Home
                  </a>
                </li>
                <li>
                  <a className="transition-colors hover:text-accent-yellow" href="/controller">
                    Controller
                  </a>
                </li>
                <li>
                  <a className="transition-colors hover:text-accent-yellow" href="/#system">
                    System
                  </a>
                </li>
                <li>
                  <a className="transition-colors hover:text-accent-yellow" href="/#protocol">
                    Protocol
                  </a>
                </li>
                <li>
                  <a className="transition-colors hover:text-accent-yellow" href="/#steps">
                    Steps
                  </a>
                </li>
              </ul>
            </nav>

            {/* Stack */}
            <div>
              <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-paper/45">
                Under the hood
              </p>
              <ul className="mt-4 space-y-3 text-[13px] font-medium tracking-normal text-paper/75">
                <li>Next.js · Static Export</li>
                <li>Web Bluetooth · GATT / BLE</li>
                <li>Service Worker · Offline Cache</li>
                <li>PWA · Landscape Standalone</li>
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-11 flex flex-col gap-4 border-t-2 border-paper/20 pt-7 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.12em]">
              © 2026{" "}
              <span className="text-accent-yellow">
                Azka Chirza Saifani Chasan
              </span>
            </p>
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-paper/45">
              Leanbot BLE Controller / V1.0 · All rights reserved
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
