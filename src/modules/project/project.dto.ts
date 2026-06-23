import { t } from "elysia";

export const projectStatuses = ["draft", "planning", "active", "on_hold", "completed"] as const;
export const taskStatuses = ["todo", "in_progress", "done"] as const;
export const taskPriorities = ["low", "medium", "high"] as const;
export const invoiceStatuses = ["draft", "sent", "paid"] as const;
export const memberRoles = ["lead", "member"] as const;

export type ProjectStatus = (typeof projectStatuses)[number];
export type TaskStatus = (typeof taskStatuses)[number];
export type TaskPriority = (typeof taskPriorities)[number];
export type InvoiceStatus = (typeof invoiceStatuses)[number];
export type ProjectMemberRole = (typeof memberRoles)[number];

export type ProjectMemberRef = { id_users: number; role: ProjectMemberRole };
export type ProjectActivity = { id: string; name: string; budget_amount: number };
export type ProjectTask = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  id_assigned_to: number | null;
  start_date: string;
  due_date: string;
};
export type ProjectExpense = {
  id: string;
  date: string;
  description: string;
  id_project_activity: string | null;
  amount: number;
  created_by: number;
};
export type ProjectTimeLog = {
  id: string;
  date: string;
  id_users: number;
  id_project_task: string | null;
  start_time: string | null;
  end_time: string | null;
  duration_minutes: number;
  description: string;
};
export type ProjectInvoice = {
  id: string;
  number: string;
  invoice_date: string;
  total: number;
  description: string;
  status: InvoiceStatus;
};
export type ProjectRecord = {
  id: number;
  id_project?: number;
  name: string;
  description: string;
  status: ProjectStatus;
  start_date: string;
  end_date: string;
  budget_total?: number;
  members: ProjectMemberRef[];
  activities: ProjectActivity[];
  tasks: ProjectTask[];
  expenses: ProjectExpense[];
  timeLogs: ProjectTimeLog[];
  invoices: ProjectInvoice[];
};
export type TeamMember = { id: number; name: string; role: string; color: string };
export type FeedItem = { id: string; uid: number; pid: number; text: string; when: string; kind: string };
export type ProjectDashboard = {
  project_id: number;
  task_total: number;
  task_done: number;
  progress_pct: number;
  budget_total: number;
  expense_total: number;
  budget_usage_pct: number;
  time_minutes: number;
  time_hours: number;
  invoice_total: number;
  invoice_paid_total: number;
};

const dateString = t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" });
const timeString = t.String({ pattern: "^([01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?$" });
const nullableUuid = t.Union([t.String({ format: "uuid" }), t.Null()]);

export const idParams = t.Object({ id: t.Numeric({ minimum: 1 }) });
export const projectIdParams = t.Object({ id: t.Numeric({ minimum: 1 }) });
export const taskIdParams = t.Object({ taskId: t.String({ format: "uuid" }) });

export const activityInput = t.Object({
  name: t.String({ minLength: 1 }),
  budget_amount: t.Number({ minimum: 0 }),
});

export const createProjectBody = t.Object({
  name: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  status: t.Optional(t.Union(projectStatuses.map((value) => t.Literal(value)))),
  start_date: t.Optional(t.Union([dateString, t.Null()])),
  end_date: t.Optional(t.Union([dateString, t.Null()])),
  budget_total: t.Optional(t.Number({ minimum: 0 })),
  id_company: t.Optional(t.Union([t.Integer(), t.Null()])),
  activities: t.Optional(t.Array(activityInput)),
});

export const updateProjectBody = t.Partial(createProjectBody);
export const updateStatusBody = t.Object({
  status: t.Union(projectStatuses.map((value) => t.Literal(value))),
});

export const taskBody = t.Object({
  title: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  status: t.Optional(t.Union(taskStatuses.map((value) => t.Literal(value)))),
  priority: t.Optional(t.Union(taskPriorities.map((value) => t.Literal(value)))),
  id_assigned_to: t.Optional(t.Union([t.Integer({ minimum: 1 }), t.Null()])),
  start_date: t.Optional(t.Union([dateString, t.Null()])),
  due_date: t.Optional(t.Union([dateString, t.Null()])),
});
export const updateTaskBody = t.Partial(taskBody);

export const expenseBody = t.Object({
  date: dateString,
  description: t.String({ minLength: 1 }),
  amount: t.Number({ exclusiveMinimum: 0 }),
  id_project_activity: t.Optional(nullableUuid),
});

export const timeLogBody = t.Object({
  date: dateString,
  id_project_task: t.Optional(nullableUuid),
  start_time: t.Optional(t.Union([timeString, t.Null()])),
  end_time: t.Optional(t.Union([timeString, t.Null()])),
  duration_minutes: t.Optional(t.Integer({ minimum: 0 })),
  description: t.Optional(t.String()),
});

export const invoiceBody = t.Object({
  invoice_date: dateString,
  total: t.Number({ exclusiveMinimum: 0 }),
  description: t.Optional(t.String()),
  status: t.Optional(t.Union(invoiceStatuses.map((value) => t.Literal(value)))),
});

export const memberBody = t.Object({
  id_users: t.Integer({ minimum: 1 }),
  role: t.Optional(t.Union(memberRoles.map((value) => t.Literal(value)))),
});

export type CreateProjectInput = typeof createProjectBody.static;
export type UpdateProjectInput = typeof updateProjectBody.static;
export type TaskInput = typeof taskBody.static;
export type UpdateTaskInput = typeof updateTaskBody.static;
export type ExpenseInput = typeof expenseBody.static;
export type TimeLogInput = typeof timeLogBody.static;
export type InvoiceInput = typeof invoiceBody.static;
