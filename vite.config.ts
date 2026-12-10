import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // 5173 is the origin the backend allows by default (CORS_ORIGINS)
  server: { port: 5173 },
});
