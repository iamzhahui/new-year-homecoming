import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const trips = sqliteTable("trips", {
  code: text().primaryKey(),
  bits: integer().notNull(),
  updated: integer().notNull(),
});

export const hangzhouRooms = sqliteTable("hangzhou_rooms", {
  code: text().primaryKey(),
  revision: integer().notNull(),
  state: text().notNull(),
  updated: integer().notNull(),
}, table => [index("hangzhou_rooms_updated").on(table.updated)]);
