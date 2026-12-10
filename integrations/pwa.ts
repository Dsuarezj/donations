import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

const PRECACHED = /\.(html|css|js|svg|webmanifest)$/;
const PRECACHED_ICONS = /^icons\/.+\.png$/;

async function listFiles(directory: string, root = directory): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const fullPath = path.join(directory, entry.name);
      return entry.isDirectory()
        ? listFiles(fullPath, root)
        : [path.relative(root, fullPath).split(path.sep).join("/")];
    })
  );
  return nested.flat().sort();
}

export function toShellUrl(file: string): string {
  return `./${file.replace(/(^|\/)index\.html$/, "$1")}`;
}

export function pwa(): AstroIntegration {
  return {
    name: "ayuda-que-llega:pwa",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const outputDirectory = fileURLToPath(dir);
        const files = (await listFiles(outputDirectory)).filter(
          (file) => file !== "sw.js" && (PRECACHED.test(file) || PRECACHED_ICONS.test(file))
        );
        const hash = createHash("sha256");
        for (const file of files) {
          hash.update(file).update(await readFile(path.join(outputDirectory, file)));
        }
        const template = await readFile(new URL("./sw.template.js", import.meta.url), "utf8");
        const worker = template
          .replace("__CACHE_VERSION__", hash.digest("hex").slice(0, 12))
          .replace("__APP_SHELL__", JSON.stringify(files.map(toShellUrl), null, 2));
        await writeFile(path.join(outputDirectory, "sw.js"), worker);
        logger.info(`sw.js precaches ${files.length} files`);
      }
    }
  };
}
