CREATE TYPE "project_status" AS ENUM ('draft', 'planning', 'active', 'on_hold', 'completed');
--> statement-breakpoint
CREATE TYPE "task_status" AS ENUM ('todo', 'in_progress', 'done');
--> statement-breakpoint
CREATE TYPE "task_priority" AS ENUM ('low', 'medium', 'high');
--> statement-breakpoint
CREATE TYPE "invoice_status" AS ENUM ('draft', 'sent', 'paid');
--> statement-breakpoint
CREATE TYPE "project_member_role" AS ENUM ('lead', 'member');
--> statement-breakpoint
CREATE SEQUENCE "project_invoice_number_seq" START 1;
--> statement-breakpoint

CREATE TABLE "users" (
  "id" serial PRIMARY KEY,
  "name" text NOT NULL,
  "role" text NOT NULL DEFAULT 'Staff',
  "color" text NOT NULL DEFAULT '#64748b',
  "id_company" integer,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE "projects" (
  "id" serial PRIMARY KEY,
  "name" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "status" "project_status" NOT NULL DEFAULT 'planning',
  "start_date" date,
  "end_date" date,
  "budget_total" numeric(18,2) NOT NULL DEFAULT 0,
  "id_company" integer,
  "created_by" integer REFERENCES "users"("id"),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "deleted_at" timestamptz
);
--> statement-breakpoint

CREATE TABLE "project_activities" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "id_project" integer NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "budget_amount" numeric(18,2) NOT NULL DEFAULT 0,
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE "project_members" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "id_project" integer NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "id_users" integer NOT NULL REFERENCES "users"("id"),
  "role" "project_member_role" NOT NULL DEFAULT 'member',
  "created_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX "project_members_project_user_unique" ON "project_members" ("id_project", "id_users");
--> statement-breakpoint

CREATE TABLE "project_tasks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "id_project" integer NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "status" "task_status" NOT NULL DEFAULT 'todo',
  "priority" "task_priority" NOT NULL DEFAULT 'medium',
  "id_assigned_to" integer REFERENCES "users"("id"),
  "start_date" date,
  "due_date" date,
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE "project_expenses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "id_project" integer NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "id_project_activity" uuid REFERENCES "project_activities"("id") ON DELETE SET NULL,
  "date" date NOT NULL,
  "description" text NOT NULL,
  "amount" numeric(18,2) NOT NULL,
  "created_by" integer NOT NULL REFERENCES "users"("id"),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE "project_time_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "id_project" integer NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "id_users" integer NOT NULL REFERENCES "users"("id"),
  "id_project_task" uuid REFERENCES "project_tasks"("id") ON DELETE SET NULL,
  "date" date NOT NULL,
  "start_time" time,
  "end_time" time,
  "duration_minutes" integer NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE "project_invoices" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "id_project" integer NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "number" text NOT NULL UNIQUE,
  "invoice_date" date NOT NULL,
  "total" numeric(18,2) NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "status" "invoice_status" NOT NULL DEFAULT 'draft',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE "project_feed" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "id_project" integer NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "id_users" integer NOT NULL REFERENCES "users"("id"),
  "kind" text NOT NULL,
  "text" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

INSERT INTO "users" ("name", "role", "color", "id_company") VALUES
  ('Admin Project', 'Project Manager', '#2563eb', 1),
  ('Budi Santoso', 'Engineer', '#16a34a', 1),
  ('Siti Rahma', 'Finance', '#9333ea', 1),
  ('Andi Wijaya', 'Site Supervisor', '#ea580c', 1);
