import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";

await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian", "node:http", "node:https"],
  format: "cjs",
  target: "es2022",
  outfile: "dist/main.js",
});
for (const filename of ["manifest.json", "styles.css"]) {
  await copyFile(filename, `dist/${filename}`);
}
