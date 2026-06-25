import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17201b",
        paper: "#f8faf7",
        accent: "#2f6f5e"
      },
      boxShadow: {
        soft: "0 12px 30px rgba(23, 32, 27, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
