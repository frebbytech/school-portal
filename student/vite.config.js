import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { sharedResolve, sharedServer } from "../shared/viteShared.mjs";

// https://vite.dev/config/
export default defineConfig({
  server: {
    port: "3001",
    ...sharedServer,
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": "/src", // Add this alias
      ...sharedResolve.alias, // "@shared/..." is the folder both apps use
    },
    dedupe: sharedResolve.dedupe,
  },
});
