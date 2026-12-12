import tailwind from "@tailwindcss/vite";
export default {
  plugins: [tailwind()],
  root: "web",
  build: { outDir: "../dist", emptyOutDir: true },
};
