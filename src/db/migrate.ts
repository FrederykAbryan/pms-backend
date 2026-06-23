import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db, sql } from ".";

export const runMigrations = async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Database migrations completed");
};

if (import.meta.main) {
  try {
    await runMigrations();
  } finally {
    await sql.end();
  }
}
