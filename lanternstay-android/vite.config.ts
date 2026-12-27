import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

// The web project supplies the screens, the booking rules, the database schema and the images.
const web = path.resolve(__dirname, "..");
const shim = (f: string) => path.resolve(__dirname, "src/shims", f);

function adapt(): Plugin {
  const swaps: Record<string, string> = {
    [path.join(web, "server/db/index.ts")]: shim("db.ts"),
    [path.join(web, "components/booking/ConfirmationActions.tsx")]: shim("ConfirmationActions.tsx"),
  };
  return {
    name: "lanternstay-android",
    enforce: "pre",
    async resolveId(source, importer, options) {
      const found = await this.resolve(source, importer, { ...options, skipSelf: true });
      return found && swaps[found.id] ? swaps[found.id] : null;
    },
    transform(code, id) {
      // Android's web view shows no suggestion list for a text field, so the destination becomes a picker.
      if (id !== path.join(web, "components/hotel/SearchForm.tsx")) return null;
      const field = /<Input className="wide" label="Destination"[^\n]*\/>/;
      if (!field.test(code)) throw new Error("Destination field not found");
      return code.replace(field, `<Select className="wide" label="Destination" value={find(stay.destination)?.name ?? ""} onChange={(e) => set({ destination: e.target.value })} error={errors.destination}><option value="">Where to?</option>{cities.map((c) => <option key={c.name} value={c.name}>{c.name}, {c.country}</option>)}</Select>`);
    },
  };
}

export default defineConfig({
  plugins: [adapt(), react(), tailwind()],
  publicDir: path.join(web, "public"),
  define: { "process.env.NODE_ENV": '"production"', "process.env.SECURE_COOKIES": '"false"', "process.argv": "[]" },
  resolve: {
    alias: [
      { find: "next/link", replacement: shim("link.tsx") },
      { find: "next/navigation", replacement: shim("navigation.ts") },
      { find: "next/headers", replacement: shim("headers.ts") },
      { find: "next/server", replacement: shim("server.ts") },
      { find: "node:crypto", replacement: shim("crypto.ts") },
      { find: /^@\//, replacement: web + "/" },
      { find: "@web", replacement: web },
    ],
    dedupe: ["react", "react-dom", "drizzle-orm", "zod", "@fontsource-variable/bricolage-grotesque", "@fontsource-variable/instrument-sans"],
  },
  build: { chunkSizeWarningLimit: 2000 },
});
