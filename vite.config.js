import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// `vite build --mode artifact` produces one self-contained HTML file for the shareable demo.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === "artifact" ? [viteSingleFile()] : [])],
  // API_PROXY=http://localhost:3000 npm run dev  sends /api/* to a running `vercel dev` (or any compatible server)
  server: { port: 5190, proxy: process.env.API_PROXY ? { "/api": process.env.API_PROXY } : undefined },
}));
