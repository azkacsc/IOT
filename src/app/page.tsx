import type { Metadata } from "next";
import Link from "next/link";
import { OpenControllerButton } from "@/components/OpenControllerButton";

export const metadata: Metadata = {
  title: "Leanbot BLE Controller",
  description:
    "Web controller Leanbot tanpa server perantara: Web Bluetooth, proteksi ultrasonik, kendali motor & capit, dan offline cache PWA.",
};

const TX_COMMANDS = [
  { key: "F", label: "Maju", detail: "Tahan" },
  { key: "B", label: "Mundur", detail: "Tahan" },
  { key: "L", label: "Rotasi kiri", detail: "Tahan" },
  { key: "R", label: "Rotasi kanan", detail: "Tahan" },
  { key: "S", label: "Stop", detail: "Lepas" },
  { key: "T", label: "Putar 360°", detail: "Sekali" },
  { key: "O", label: "Buka capit", detail: "Aktuator" },
  { key: "C", label: "Tutup capit", detail: "Aktuator" },
  { key: "V", label: "Kecepatan", detail: "300–2000" },
  { key: "A", label: "Anti-tabrak", detail: "ON / OFF" },
  { key: "M", label: "Line follow", detail: "ON / OFF" },
  { key: "H", label: "Heartbeat", detail: "300 ms" },
];

const FEATURES = [
  {
    index: "01",
    title: "Bluetooth langsung",
    body: "Web Bluetooth membuka jalur BLE dari browser ke Leanbot. Tanpa MQTT, tanpa backend, tanpa server perantara yang harus tetap hidup.",
    tag: "GATT / BLE",
    accent: "bg-accent-yellow",
  },
  {
    index: "02",
    title: "Anti-tabrak ultrasonik",
    body: "Telemetri D<angka> dibaca real-time dari Leanbot.pingCm(). Di bawah 15 cm panel jarak berubah merah dan proteksi firmware tetap siaga.",
    tag: "D<cm> / GUARD",
    accent: "bg-accent-red text-white",
  },
  {
    index: "03",
    title: "Motor & capit presisi",
    body: "Kendali LbMotion lewat D-Pad dengan heartbeat failsafe 300 ms, plus LbGripper untuk membuka atau menutup capit dari layar sentuh.",
    tag: "LbMotion / LbGripper",
    accent: "bg-accent-green",
  },
  {
    index: "04",
    title: "Offline cache total",
    body: "Service Worker mem-precache /, /controller, dan seluruh chunk statis. Pasang sebagai PWA, lalu buka controller tanpa internet sama sekali.",
    tag: "SW / MANIFEST",
    accent: "bg-accent-purple text-white",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Siapkan Leanbot",
    body: "Nyalakan robot dan pastikan modul BLE LB555870 belum terikat ke perangkat lain. Aktifkan Bluetooth pada HP atau laptop.",
  },
  {
    number: "02",
    title: "Connect & pairing",
    body: "Tekan tombol Connect, pilih Leanbot dari chooser Web Bluetooth, lalu izinkan akses. Aplikasi mencari karakteristik write dan notify secara otomatis.",
  },
  {
    number: "03",
    title: "Kendalikan",
    body: "Tahan tombol arah untuk bergerak — heartbeat H dikirim tiap 300 ms dan S otomatis saat dilepas. Sesuaikan kecepatan, guard, line follower, dan capit.",
  },
];

function BluetoothGlyph({ className = "" }: { className?: string }) {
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
      <path d="M7 7l10 10-5 4V3l5 4L7 17" />
      <path d="M3 12h4" />
    </svg>
  );
}

function ArrowGlyph({ className = "" }: { className?: string }) {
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
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-paper text-ink">
      {/* ---------------------------------------------------------------- */}
      {/* Nav                                                              */}
      {/* ---------------------------------------------------------------- */}
      <header className="border-b-[3px] border-ink">
        <div className="landing-header-inner mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="group flex items-center gap-3"
            aria-label="Leanbot BLE Controller — beranda"
          >
            <span className="grid h-11 w-11 place-items-center border-[3px] border-ink bg-accent-yellow text-xl font-black shadow-brutal-sm transition-transform group-hover:-translate-y-0.5">
              LB
            </span>
            <span className="leading-none">
              <span className="block text-sm font-black uppercase tracking-[0.14em]">
                Leanbot
              </span>
              <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.22em] text-ink/50">
                BLE Control Deck / 01
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 border-[3px] border-ink bg-surface px-3 py-2 text-[9px] font-extrabold uppercase tracking-[0.16em] sm:inline-flex">
              <span className="h-2 w-2 animate-blink bg-accent-green" />
              Offline ready
            </span>
            <OpenControllerButton variant="nav" label="Controller →" />
          </div>
        </div>
      </header>

      {/* Protocol ticker */}
      <div className="landing-ticker border-b-[3px] border-ink bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 text-[9px] font-bold uppercase tracking-[0.18em] sm:px-6 sm:text-[10px]">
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
        <section className="landing-hero mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14 lg:py-20">
          <div>
            <div className="landing-hero-eyebrow inline-flex items-center gap-2 border-[3px] border-ink bg-surface px-3 py-2 text-[9px] font-extrabold uppercase tracking-[0.18em] shadow-brutal-sm sm:text-[10px]">
              <span className="h-2 w-2 bg-accent-blue" />
              Web Bluetooth · No server · PWA
            </div>

            <h1 className="landing-hero-title mt-5 text-[clamp(2.7rem,7vw,5.6rem)] font-black uppercase leading-[0.88] tracking-[-0.055em]">
              Kendali
              <br />
              Leanbot,
              <br />
              <span className="inline-block -rotate-1 border-[3px] border-ink bg-accent-yellow px-2 pb-1 shadow-brutal">
                tanpa server.
              </span>
            </h1>

            <p className="landing-hero-copy mt-6 max-w-xl text-[15px] font-medium leading-relaxed text-ink/70 sm:text-base">
              Satu browser, satu robot. Kirim perintah serial langsung lewat BLE,
              baca jarak ultrasonik real-time, dan tetap buka{" "}
              <code className="border-2 border-ink bg-surface px-1.5 py-0.5 text-[0.85em] font-bold text-ink">
                /controller
              </code>{" "}
              saat internet mati. Semua aset sudah tersimpan offline.
            </p>

            <div className="landing-hero-actions mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <OpenControllerButton className="w-full sm:w-auto" />
              <a
                href="#sistem"
                className="nb-btn inline-flex w-full items-center justify-center gap-2 bg-surface px-5 py-4 text-sm font-black uppercase sm:w-auto"
              >
                Pelajari sistemnya
                <span aria-hidden="true" className="text-base leading-none">
                  ↓
                </span>
              </a>
            </div>

            <p className="landing-hero-note mt-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink/45">
              <span className="inline-block h-1.5 w-1.5 bg-ink/40" />
              Fullscreen + landscape lock dicoba otomatis. Fallback aman tersedia.
            </p>

            <dl className="landing-hero-stats mt-8 grid max-w-lg grid-cols-3 gap-0 border-[3px] border-ink bg-surface shadow-brutal">
              {[
                { value: "02", label: "Halaman" },
                { value: "300–2000", label: "Speed" },
                { value: "100%", label: "Offline" },
              ].map((stat, index) => (
                <div
                  key={stat.label}
                  className={`px-3 py-3 sm:px-4 ${
                    index > 0 ? "border-l-[3px] border-ink" : ""
                  }`}
                >
                  <dt className="text-[8px] font-extrabold uppercase tracking-[0.16em] text-ink/50 sm:text-[9px]">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 text-base font-black tabular-nums sm:text-xl">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Static control deck preview — intentionally non-interactive. */}
          <div className="landing-preview relative mx-auto w-full max-w-[500px] px-1 pb-5 pt-2 sm:px-3" aria-hidden="true">
            <div className="absolute -left-2 top-0 z-10 -rotate-3 border-[3px] border-ink bg-accent-blue px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.14em] text-white shadow-brutal-sm">
              Live BLE / 01
            </div>
            <div className="nb-card rotate-[0.8deg] p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between border-b-[3px] border-ink pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center border-2 border-ink bg-accent-yellow text-[8px] font-black">
                    LB
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-[0.16em]">
                    Controller / Landscape
                  </span>
                </div>
                <span className="flex items-center gap-1.5 text-[8px] font-extrabold uppercase tracking-[0.1em]">
                  <span className="h-1.5 w-1.5 bg-accent-green" />
                  Linked
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div className="border-[3px] border-ink bg-accent-green px-2 py-1.5">
                  <p className="text-[6px] font-extrabold uppercase tracking-[0.14em]">
                    Bluetooth
                  </p>
                  <p className="mt-0.5 truncate text-[9px] font-black">LB555870</p>
                </div>
                <div className="border-[3px] border-ink bg-surface px-2 py-1.5">
                  <p className="text-[6px] font-extrabold uppercase tracking-[0.14em] text-ink/50">
                    Status robot
                  </p>
                  <p className="mt-0.5 truncate text-[9px] font-black">Maju</p>
                </div>
                <div className="border-[3px] border-ink bg-surface px-2 py-1.5">
                  <p className="text-[6px] font-extrabold uppercase tracking-[0.14em] text-ink/50">
                    Ultrasonik
                  </p>
                  <p className="mt-0.5 truncate text-[9px] font-black tabular-nums">42 cm</p>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-[0.95fr_1.05fr] gap-2">
                <div className="border-[3px] border-ink bg-surface p-2">
                  <p className="mb-1.5 text-[6px] font-extrabold uppercase tracking-[0.14em] text-ink/45">
                    Gerak / D-Pad
                  </p>
                  <div className="grid aspect-square grid-cols-3 grid-rows-3 gap-1">
                    <div />
                    <div className="grid place-items-center border-2 border-ink bg-accent-green text-[10px] font-black">
                      ▲
                    </div>
                    <div />
                    <div className="grid place-items-center border-2 border-ink bg-surface text-[10px] font-black">
                      ↺
                    </div>
                    <div className="grid place-items-center border-2 border-ink bg-accent-yellow text-[7px] font-black">
                      360°
                    </div>
                    <div className="grid place-items-center border-2 border-ink bg-surface text-[10px] font-black">
                      ↻
                    </div>
                    <div />
                    <div className="grid place-items-center border-2 border-ink bg-surface text-[10px] font-black">
                      ▼
                    </div>
                    <div />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="border-[3px] border-ink bg-surface p-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[6px] font-extrabold uppercase tracking-[0.13em] text-ink/50">
                        Kecepatan
                      </span>
                      <span className="bg-ink px-1.5 py-0.5 text-[7px] font-black tabular-nums text-accent-yellow">
                        1000
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 border-2 border-ink bg-paper">
                      <div className="ml-[38%] h-full w-[12%] border-x-2 border-ink bg-accent-yellow" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="border-2 border-ink bg-accent-blue px-1.5 py-2 text-[6px] font-black uppercase leading-tight text-white">
                      Anti-tabrak
                      <br />
                      ON
                    </div>
                    <div className="border-2 border-ink bg-surface px-1.5 py-2 text-[6px] font-black uppercase leading-tight">
                      Line follow
                      <br />
                      OFF
                    </div>
                  </div>
                  <div className="grid flex-1 grid-cols-3 gap-1.5">
                    <div className="grid place-items-center border-2 border-ink bg-surface text-[6px] font-black uppercase">
                      Buka
                    </div>
                    <div className="grid place-items-center border-2 border-ink bg-surface text-[6px] font-black uppercase">
                      Tutup
                    </div>
                    <div className="grid place-items-center border-2 border-ink bg-accent-red text-[6px] font-black uppercase text-white">
                      Stop
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-1 -right-1 z-10 rotate-2 border-[3px] border-ink bg-accent-yellow px-3 py-2 text-[9px] font-black uppercase tracking-[0.14em] shadow-brutal-sm">
              No cloud. No lag.
            </div>
            <div className="absolute -left-3 bottom-14 z-10 hidden -rotate-6 border-[3px] border-ink bg-surface px-2 py-1 text-[8px] font-black uppercase shadow-brutal-sm sm:block">
              15 cm guard
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------------- */}
        {/* Capabilities                                                   */}
        {/* -------------------------------------------------------------- */}
        <section id="sistem" className="border-t-[3px] border-ink">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="flex flex-col justify-between gap-4 border-b-[3px] border-ink pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="label-xs">Sistem / 01</p>
                <h2 className="mt-2 text-[clamp(2rem,4.5vw,3.4rem)] font-black uppercase leading-[0.9] tracking-[-0.045em]">
                  Empat lapisan
                  <br />
                  kendali.
                </h2>
              </div>
              <p className="max-w-sm text-sm font-medium leading-relaxed text-ink/60">
                Dari radio BLE sampai cache browser. Semuanya berjalan di satu
                tab, tanpa instalasi aplikasi native dan tanpa perantara.
              </p>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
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
        <section className="border-t-[3px] border-ink bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="grid gap-8 lg:grid-cols-[0.78fr_1.22fr] lg:gap-12">
              <div>
                <p className="label-xs">Protokol / 02</p>
                <h2 className="mt-2 text-[clamp(2rem,4.5vw,3.4rem)] font-black uppercase leading-[0.9] tracking-[-0.045em]">
                  Serial
                  <br />
                  BLE,
                  <br />
                  <span className="inline-block bg-accent-yellow px-1">apa adanya.</span>
                </h2>
                <p className="mt-5 max-w-md text-sm font-medium leading-relaxed text-ink/60">
                  Perintah TX ditulis sebagai karakter ke characteristic yang
                  mendukung <strong className="text-ink">write</strong> atau{" "}
                  <strong className="text-ink">writeWithoutResponse</strong>.
                  Telemetri RX masuk lewat <strong className="text-ink">notify</strong>{" "}
                  dengan format satu baris.
                </p>

                <div className="mt-6 space-y-3">
                  <div className="border-[3px] border-ink bg-paper p-4 shadow-brutal-sm">
                    <p className="label-xs">Service UUID aktif</p>
                    <code className="mt-2 block break-all text-[11px] font-bold leading-relaxed text-ink/80">
                      0000ffe0-0000-1000-8000-00805f9b34fb
                      <br />
                      6e400001-b5a3-f393-e0a9-e50e24dcca9e
                    </code>
                  </div>
                  <div className="flex items-center justify-between border-[3px] border-ink bg-accent-yellow p-4">
                    <div>
                      <p className="label-xs text-ink/60">Telemetri RX</p>
                      <code className="mt-1 block text-lg font-black">D45\n</code>
                    </div>
                    <div className="border-[3px] border-ink bg-ink px-3 py-2 text-[10px] font-black uppercase text-accent-yellow">
                      &lt; 15 cm = BAHAYA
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
                    Selama tombol arah ditahan,{" "}
                    <code className="bg-paper/10 px-1.5 py-0.5 font-bold text-paper">H</code>{" "}
                    dikirim tiap 300 ms. Lepas jari →{" "}
                    <code className="bg-paper/10 px-1.5 py-0.5 font-bold text-paper">S</code>{" "}
                    langsung dikirim. Jika heartbeat berhenti, firmware auto-stop
                    sebelum robot menabrak apa pun.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------------- */}
        {/* Steps                                                          */}
        {/* -------------------------------------------------------------- */}
        <section className="border-t-[3px] border-ink">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="label-xs">Urutan / 03</p>
                <h2 className="mt-2 text-[clamp(2rem,4.5vw,3.4rem)] font-black uppercase leading-[0.9] tracking-[-0.045em]">
                  Tiga langkah,
                  <br />
                  satu controller.
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 border-[3px] border-ink bg-accent-green px-3 py-2 text-[9px] font-black uppercase tracking-[0.12em] shadow-brutal-sm">
                <span className="h-2 w-2 bg-ink" />
                Tanpa pairing PIN
              </div>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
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

            <div className="mt-4 grid gap-4 border-[3px] border-ink bg-accent-yellow p-5 shadow-brutal sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink/50">
                  Kompatibilitas
                </p>
                <p className="mt-1.5 max-w-2xl text-sm font-semibold leading-relaxed text-ink/80">
                  Web Bluetooth membutuhkan Chrome atau Edge terbaru dan konteks
                  aman (HTTPS atau localhost). Di Android, aktifkan Bluetooth dan
                  izin Nearby Devices. iOS belum mendukung Web Bluetooth.
                </p>
              </div>
              <OpenControllerButton variant="footer" label="Mulai kendali →" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-[3px] border-ink bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-[9px] font-bold uppercase tracking-[0.16em] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center border-2 border-paper bg-accent-yellow text-[10px] font-black text-ink">
              LB
            </span>
            <span>Leanbot BLE Controller / V1.0</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-paper/50">
            <Link className="hover:text-accent-yellow" href="/controller">
              /controller
            </Link>
            <span>Next.js · Static Export · PWA</span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 bg-accent-green" />
              Offline first
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
