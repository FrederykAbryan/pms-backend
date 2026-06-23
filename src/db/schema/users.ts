import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull().default("Staff"),
  color: text("color").notNull().default("#64748b"),
  idCompany: integer("id_company"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
