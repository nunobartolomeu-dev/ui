import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The kit files are imported from ../../site/v1 (an app would import them from its vendored copy or the package).
export default defineConfig({ plugins: [react()], server: { fs: { allow: ["../.."] } } });
