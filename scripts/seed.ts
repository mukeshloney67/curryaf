/**
 * Starting content: the units, lessons and content items for all three accents.
 *
 *   npm run db:seed              adds anything missing, leaves edited content alone
 *   npm run db:seed -- --refresh also overwrites seeded rows with the versions in src/content
 *
 * Safe to run again at any time.
 */
import { sql } from "drizzle-orm";
import { curriculumRows, itemRows } from "../src/content/build";
import { db, pool } from "../src/server/db";
import { items, lessons, units } from "../src/server/db/schema";

export async function seed({ refresh = false } = {}) {
  const rows = itemRows();
  const { units: u, lessons: l } = curriculumRows();

  const itemQ = db.insert(items).values(rows);
  await (refresh
    ? itemQ.onConflictDoUpdate({ target: items.id, set: { title: sql`excluded.title`, data: sql`excluded.data`, plus: sql`excluded.plus`, accent: sql`excluded.accent`, updatedAt: new Date() } })
    : itemQ.onConflictDoNothing());

  const unitQ = db.insert(units).values(u);
  await (refresh
    ? unitQ.onConflictDoUpdate({ target: units.id, set: { title: sql`excluded.title`, blurb: sql`excluded.blurb`, stage: sql`excluded.stage`, position: sql`excluded.position`, updatedAt: new Date() } })
    : unitQ.onConflictDoNothing());

  for (let i = 0; i < l.length; i += 50) {
    const q = db.insert(lessons).values(l.slice(i, i + 50));
    await (refresh
      ? q.onConflictDoUpdate({
          target: lessons.id,
          set: {
            title: sql`excluded.title`, kind: sql`excluded.kind`, minutes: sql`excluded.minutes`, aura: sql`excluded.aura`, plus: sql`excluded.plus`,
            summary: sql`excluded.summary`, learn: sql`excluded.learn`, steps: sql`excluded.steps`, position: sql`excluded.position`, updatedAt: new Date(),
          },
        })
      : q.onConflictDoNothing());
  }
  return { items: rows.length, units: u.length, lessons: l.length };
}

// Run directly (npm run db:seed), not when imported by the tests.
if (process.argv[1]?.endsWith("seed.ts")) {
  seed({ refresh: process.argv.includes("--refresh") })
    .then((r) => console.log(`content: ${r.items} items, ${r.units} units, ${r.lessons} lessons`))
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
