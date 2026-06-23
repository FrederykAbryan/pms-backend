import { app } from "./app";
import { config } from "./config";
import { sql } from "./db";
import { runMigrations } from "./db/migrate";

const shutdown = async () => {
  await sql.end();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

try {
  await runMigrations();
  app.listen(config.port);
  console.log(`PMS API listening on http://localhost:${config.port}`);
} catch (error) {
  console.error("Database migration failed; API startup aborted", error);
  await sql.end();
  process.exit(1);
}
