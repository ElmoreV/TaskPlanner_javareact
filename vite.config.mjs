import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import postcssNormalize from "postcss-normalize";

// flag to enable profiling
const profiling = process.env.PROFILE === '1';

export default defineConfig({
  plugins: [
    react(),
    babel({
      presets: [reactCompilerPreset({ compilationMode: "annotation" })],
    }),
  ],
  base: "/TaskPlanner_javareact/",
  css: {
    postcss: {
      plugins: [postcssNormalize()],
    },
  },
  server: {
    port: 3000,
    strictPort: true,
  },
  resolve: {
    alias: profiling
      ? { 'react-dom/client': 'react-dom/profiling' }
      : {},
  },
  build: {
    outDir: profiling? "build-profilie":"build",
    sourcemap: profiling,
    ...(profiling && {
      rolldownOptions: {
        output: {
          keepNames: true,
          minify: {
            compress: {
              keepNames: {
                function: true,
                class: true,
              },
            },
            mangle: {
              keepNames: true,
            },
          },
        },
      },
    }),
  },
});
