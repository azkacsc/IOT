import type { Metadata, Viewport } from "next";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

export const metadata: Metadata = {
  title: {
    default: "Leanbot BLE Controller",
    template: "%s — Leanbot BLE",
  },
  description:
    "Control Leanbot directly over Web Bluetooth. D-Pad, motor speed, ultrasonic anti-collision, line follower, and gripper — ready offline as a PWA.",
  applicationName: "Leanbot BLE Controller",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Leanbot",
  },
  formatDetection: {
    telephone: false,
    address: false,
    email: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#f4f3ee",
};

/**
 * Applies the saved theme before the first paint so there is no light flash.
 * Light is the default: the `dark` class is only added when the user opted in.
 */
const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem('leanbot-theme');if(t==='dark'){var r=document.documentElement;r.classList.add('dark');r.style.colorScheme='dark';r.dataset.theme='dark';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#0f0f0f');}else{document.documentElement.dataset.theme='light';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
