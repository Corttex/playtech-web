import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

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
        background: "var(--background)",
        foreground: "var(--foreground)",
        playtech: {
          gold: "#D4AF37",
          dark: "#0A0A0E",
          card: "#12131A",
          accent: "#10B981"
        }
      },
    },
  },
  // tailwindcss-animate ativa as classes animate-in / fade-in / slide-in-from-* / zoom-in-* já usadas no projeto
  plugins: [tailwindcssAnimate],
};
export default config;
