const port = Number(Bun.env.PORT ?? 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port");
}

export const config = {
  port,
  databaseUrl:
    Bun.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/pms",
  corsOrigin: Bun.env.CORS_ORIGIN ?? "http://localhost:5173",
};
