import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = join(root, "dist");
const manifest = JSON.parse(readFileSync(join(dist, "manifest.json"), "utf8"));
const localVault = findVault();
if (!localVault) {
  throw new Error("Set VAULT_PATH or add it to a project or parent .env file.");
}

const config = join(localVault, ".obsidian");
if (!existsSync(config) || !statSync(config).isDirectory()) {
  throw new Error("VAULT_PATH must point to a vault containing a .obsidian directory.");
}
const destination = join(config, "plugins", manifest.id);
mkdirSync(destination, { recursive: true });
for (const filename of ["manifest.json", "styles.css", "main.js"]) {
  copyFileSync(join(dist, filename), join(destination, filename));
}
const marker = join(destination, ".hotreload");
if (!existsSync(marker)) writeFileSync(marker, "");
console.log(`Copied ${manifest.id} to ${destination}`);

function findVault() {
  if (process.env.VAULT_PATH?.trim()) return resolve(root, process.env.VAULT_PATH.trim());
  let directory = root;
  while (true) {
    const env = join(directory, ".env");
    if (existsSync(env)) {
      const value = parseEnv(readFileSync(env, "utf8")).VAULT_PATH?.trim();
      if (value) return resolve(directory, value);
    }
    const parent = dirname(directory);
    if (parent === directory) return undefined;
    directory = parent;
  }
}
