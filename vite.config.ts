import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const port = Number.parseInt(process.env.PORT || "8443", 10);

export default defineConfig(({ mode }) => {
  const { ODOO_ORIGIN } = loadEnv(mode, import.meta.dirname, "ODOO_ORIGIN");
  return {
    base: process.env.GITHUB_ACTIONS ? "/DBTI-Recruitment-Site/" : "/",
    plugins: [react(), tailwindcss()],
    build: {
      sourcemap: mode === "development" ? "inline" : false,
      minify: mode !== "development",
    },
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: {
      proxy: ODOO_ORIGIN
        ? Object.fromEntries(
            ["/api/", "/candidate-api/"].map((path) => [
              path,
              { target: ODOO_ORIGIN, changeOrigin: true },
            ]),
          )
        : undefined,
      host: "0.0.0.0",
      port,
      strictPort: true,
    },
    preview: { host: "0.0.0.0", port },
  };
});
