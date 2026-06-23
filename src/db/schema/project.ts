import { relations } from "drizzle-orm";
import {
  date,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const projectStatus = pgEnum("project_status", [
  "draft", "planning", "active", "on_hold", "completed",
]);
export const taskStatus = pgEnum("task_status", ["todo", "in_progress", "done"]);
export const taskPriority = pgEnum("task_priority", ["low", "medium", "high"]);
export const invoiceStatus = pgEnum("invoice_status", ["draft", "sent", "paid"]);
export const projectMemberRole = pgEnum("project_member_role", ["lead", "member"]);

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  status: projectStatus("status").notNull().default("planning"),
  startDate: date("start_date", { mode: "string" }),
  endDate: date("end_date", { mode: "string" }),
  budgetTotal: numeric("budget_total", { precision: 18, scale: 2 }).notNull().default("0"),
  idCompany: integer("id_company"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const projectActivities = pgTable("project_activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  idProject: integer("id_project").notNull().references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  budgetAmount: numeric("budget_amount", { precision: 18, scale: 2 }).notNull().default("0"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectMembers = pgTable("project_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  idProject: integer("id_project").notNull().references(() => projects.id, { onDelete: "cascade" }),
  idUsers: integer("id_users").notNull().references(() => users.id),
  role: projectMemberRole("role").notNull().default("member"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("project_members_project_user_unique").on(table.idProject, table.idUsers)]);

export const projectTasks = pgTable("project_tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  idProject: integer("id_project").notNull().references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  status: taskStatus("status").notNull().default("todo"),
  priority: taskPriority("priority").notNull().default("medium"),
  idAssignedTo: integer("id_assigned_to").references(() => users.id),
  startDate: date("start_date", { mode: "string" }),
  dueDate: date("due_date", { mode: "string" }),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectExpenses = pgTable("project_expenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  idProject: integer("id_project").notNull().references(() => projects.id, { onDelete: "cascade" }),
  idProjectActivity: uuid("id_project_activity").references(() => projectActivities.id, { onDelete: "set null" }),
  date: date("date", { mode: "string" }).notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 18, scale: 2 }).notNull(),
  createdBy: integer("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectTimeLogs = pgTable("project_time_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  idProject: integer("id_project").notNull().references(() => projects.id, { onDelete: "cascade" }),
  idUsers: integer("id_users").notNull().references(() => users.id),
  idProjectTask: uuid("id_project_task").references(() => projectTasks.id, { onDelete: "set null" }),
  date: date("date", { mode: "string" }).notNull(),
  startTime: time("start_time"),
  endTime: time("end_time"),
  durationMinutes: integer("duration_minutes").notNull(),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectInvoices = pgTable("project_invoices", {
  id: uuid("id").primaryKey().defaultRandom(),
  idProject: integer("id_project").notNull().references(() => projects.id, { onDelete: "cascade" }),
  number: text("number").notNull().unique(),
  invoiceDate: date("invoice_date", { mode: "string" }).notNull(),
  total: numeric("total", { precision: 18, scale: 2 }).notNull(),
  description: text("description").notNull().default(""),
  status: invoiceStatus("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectFeed = pgTable("project_feed", {
  id: uuid("id").primaryKey().defaultRandom(),
  idProject: integer("id_project").notNull().references(() => projects.id, { onDelete: "cascade" }),
  idUsers: integer("id_users").notNull().references(() => users.id),
  kind: text("kind").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectsRelations = relations(projects, ({ many, one }) => ({
  creator: one(users, { fields: [projects.createdBy], references: [users.id] }),
  activities: many(projectActivities),
  members: many(projectMembers),
  tasks: many(projectTasks),
  expenses: many(projectExpenses),
  timeLogs: many(projectTimeLogs),
  invoices: many(projectInvoices),
  feed: many(projectFeed),
}));
export const projectActivitiesRelations = relations(projectActivities, ({ one, many }) => ({
  project: one(projects, { fields: [projectActivities.idProject], references: [projects.id] }),
  expenses: many(projectExpenses),
}));
export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
  project: one(projects, { fields: [projectMembers.idProject], references: [projects.id] }),
  user: one(users, { fields: [projectMembers.idUsers], references: [users.id] }),
}));
export const projectTasksRelations = relations(projectTasks, ({ one, many }) => ({
  project: one(projects, { fields: [projectTasks.idProject], references: [projects.id] }),
  assignee: one(users, { fields: [projectTasks.idAssignedTo], references: [users.id] }),
  timeLogs: many(projectTimeLogs),
}));
export const projectExpensesRelations = relations(projectExpenses, ({ one }) => ({
  project: one(projects, { fields: [projectExpenses.idProject], references: [projects.id] }),
  activity: one(projectActivities, { fields: [projectExpenses.idProjectActivity], references: [projectActivities.id] }),
  creator: one(users, { fields: [projectExpenses.createdBy], references: [users.id] }),
}));
export const projectTimeLogsRelations = relations(projectTimeLogs, ({ one }) => ({
  project: one(projects, { fields: [projectTimeLogs.idProject], references: [projects.id] }),
  user: one(users, { fields: [projectTimeLogs.idUsers], references: [users.id] }),
  task: one(projectTasks, { fields: [projectTimeLogs.idProjectTask], references: [projectTasks.id] }),
}));
export const projectInvoicesRelations = relations(projectInvoices, ({ one }) => ({
  project: one(projects, { fields: [projectInvoices.idProject], references: [projects.id] }),
}));
export const projectFeedRelations = relations(projectFeed, ({ one }) => ({
  project: one(projects, { fields: [projectFeed.idProject], references: [projects.id] }),
  user: one(users, { fields: [projectFeed.idUsers], references: [users.id] }),
}));
