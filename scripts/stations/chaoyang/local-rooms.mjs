// Shared by the local preview and the isolated storage tests. This database
// is created in memory on demand and closed with the station preview.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function localRooms() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("./rooms.sql", import.meta.url), "utf8"));
  return {
    close: () => db.close(),
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        bind(...args) {
          return {
            first: () => statement.get(...args),
            run: () => ({ meta: statement.run(...args) }),
          };
        },
      };
    },
  };
}
