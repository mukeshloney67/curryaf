/** Opens the in-browser database: migrations from drizzle/, then the starting content. */
import { openDatabase, type OpenOptions } from "./db";
import { seed } from "../../scripts/seed";
import m0 from "../../drizzle/0000_init.sql";
import m1 from "../../drizzle/0001_english_learning.sql";

export const MIGRATIONS = [
  { name: "0000_init", sql: m0 },
  { name: "0001_english_learning", sql: m1 },
];

export function bootDatabase(o: Omit<OpenOptions, "migrations" | "seed">) {
  return openDatabase({ ...o, migrations: MIGRATIONS, seed: () => seed() });
}
