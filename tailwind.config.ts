import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#0B0D14",
        panel: "#12151F",
        neon: "#06B6D4",
        violet2: "#8B5CF6",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 32px rgba(6,182,212,0.35)",
        glowViolet: "0 0 32px rgba(139,92,246,0.35)",
      },
    },
  },
  plugins: [],
};
export default config;
