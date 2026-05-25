import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@shared": path.resolve(rootDir, "../shared")
    }
  },
  server: {
    port: 5173,
    fs: {
      allow: [path.resolve(rootDir, "..")]
    }
  }
});
