import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { createRequire } from "module";
import { componentTagger } from "lovable-tagger";

const require = createRequire(import.meta.url);
const vitePrerender = require("vite-plugin-prerender");
const JSDOMRenderer = require("@prerenderer/renderer-jsdom");

// https://vitejs.dev/config/
const getBlogRoutes = () => {
  const blogDir = path.resolve(__dirname, "content", "blog");
  if (!fs.existsSync(blogDir)) {
    return ["/blog"];
  }
  const slugs = fs
    .readdirSync(blogDir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => file.replace(/\.md$/i, ""));
  return ["/blog", ...slugs.map((slug) => `/blog/${slug}`)];
};

export default defineConfig(({ mode, command }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    command === "build" &&
      vitePrerender({
        staticDir: path.join(__dirname, "dist"),
        routes: getBlogRoutes(),
        renderer: new JSDOMRenderer({
          renderAfterTime: 100,
        }),
      }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
