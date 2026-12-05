import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // These three flip with the theme; accents stay fixed.
        paper: "rgb(var(--paper) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        accent: {
          yellow: "#ffdf00",
          blue: "#3b82f6",
          green: "#22c55e",
          purple: "#a855f7",
          red: "#ef4444",
        },
      },
      borderWidth: {
        3: "3px",
      },
      opacity: {
        15: "0.15",
        35: "0.35",
        45: "0.45",
        55: "0.55",
        65: "0.65",
        85: "0.85",
      },
      boxShadow: {
        brutal: "4px 4px 0px rgb(var(--ink))",
        "brutal-sm": "2px 2px 0px rgb(var(--ink))",
        "brutal-lg": "8px 8px 0px rgb(var(--ink))",
        "brutal-pressed": "1px 1px 0px rgb(var(--ink))",
        "brutal-hover": "6px 6px 0px rgb(var(--ink))",
      },
      fontFamily: {
        sans: [
          "Space Grotesk",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "monospace",
          "sans-serif",
        ],
        mono: ["Space Grotesk", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      keyframes: {
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
        "slide-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-danger": {
          "0%, 100%": { boxShadow: "4px 4px 0px rgb(var(--ink))" },
          "50%": {
            boxShadow:
              "4px 4px 0px rgb(var(--ink)), 0 0 0 5px rgba(239,68,68,0.25)",
          },
        },
      },
      animation: {
        blink: "blink 1.1s steps(2, end) infinite",
        "slide-in": "slide-in 160ms ease-out both",
        "pulse-danger": "pulse-danger 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
