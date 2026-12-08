import type { Loader } from "astro/loaders";
import { DataSource, localTablePath, readTable } from "./table-gateway";

export function tableLoader(table: string): Loader {
  return {
    name: `table:${table}`,
    async load({ store, parseData, generateDigest, watcher, logger }) {
      async function sync() {
        const rows = await readTable(table);
        store.clear();
        for (const row of rows) {
          const id = String(row.id);
          const data = await parseData({ id, data: row });
          store.set({ id, data, digest: generateDigest(data) });
        }
        logger.info(`${table}: ${rows.length} rows`);
      }

      await sync();

      if (watcher && process.env.DATA_SOURCE !== DataSource.SHEETS) {
        const file = localTablePath(table);
        watcher.add(file);
        watcher.on("change", (changedPath) => {
          if (changedPath === file) {
            sync().catch((error) => logger.error(String(error)));
          }
        });
      }
    }
  };
}
