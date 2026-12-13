import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  envDir: false,
  server: { host: "127.0.0.1", fs: { allow: ["."] } },
  preview: { host: "127.0.0.1" },
  build: {
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "three-core", test: /three\.core\.js$/ },
            { name: "webgl", test: /three\.module\.js$/ },
          ],
        },
      },
    },
  },
});
