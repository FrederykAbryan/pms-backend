import { and, desc, eq, ilike, isNull, or, sql as dsql } from "drizzle-orm";
import { db } from "../../db";
import {
  projectActivities,
  projectExpenses,
  projectFeed,
  projectInvoices,
  projectMembers,
  projects,
  projectTasks,
  projectTimeLogs,
  users,
} from "../../db/schema";
import type {
  CreateProjectInput,
  ExpenseInput,
  InvoiceInput,
  ProjectRecord,
  ProjectTask,
  ProjectExpense,
  ProjectInvoice,
  ProjectTimeLog,
  TaskInput,
  TeamMember,
  TimeLogInput,
  UpdateProjectInput,
  UpdateTaskInput,
  FeedItem,
  ProjectMemberRef,
} from "./project.dto";

type ProjectRow = typeof projects.$inferSelect & {
  members: (typeof projectMembers.$inferSelect)[];
  activities: (typeof projectActivities.$inferSelect)[];
  tasks: (typeof projectTasks.$inferSelect)[];
  expenses: (typeof projectExpenses.$inferSelect)[];
  timeLogs: (typeof projectTimeLogs.$inferSelect)[];
  invoices: (typeof projectInvoices.$inferSelect)[];
};

const mapTask = (row: typeof projectTasks.$inferSelect): ProjectTask => ({
  id: row.id,
  title: row.title,
  description: row.description,
  status: row.status,
  priority: row.priority,
  id_assigned_to: row.idAssignedTo,
  start_date: row.startDate ?? "",
  due_date: row.dueDate ?? "",
});

const mapExpense = (row: typeof projectExpenses.$inferSelect): ProjectExpense => ({
  id: row.id,
  date: row.date,
  description: row.description,
  id_project_activity: row.idProjectActivity,
  amount: Number(row.amount),
  created_by: row.createdBy,
});

const mapTimeLog = (row: typeof projectTimeLogs.$inferSelect): ProjectTimeLog => ({
  id: row.id,
  date: row.date,
  id_users: row.idUsers,
  id_project_task: row.idProjectTask,
  start_time: row.startTime,
  end_time: row.endTime,
  duration_minutes: row.durationMinutes,
  description: row.description,
});

const mapInvoice = (row: typeof projectInvoices.$inferSelect): ProjectInvoice => ({
  id: row.id,
  number: row.number,
  invoice_date: row.invoiceDate,
  total: Number(row.total),
  description: row.description,
  status: row.status,
});

function mapProject(row: ProjectRow, compact = false): ProjectRecord {
  return {
    id: row.id,
    id_project: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
    start_date: row.startDate ?? "",
    end_date: row.endDate ?? "",
    budget_total: Number(row.budgetTotal),
    members: compact ? [] : row.members.map((item) => ({ id_users: item.idUsers, role: item.role })),
    activities: compact ? [] : row.activities.map((item) => ({
      id: item.id,
      name: item.name,
      budget_amount: Number(item.budgetAmount),
    })),
    tasks: compact ? [] : row.tasks.map(mapTask),
    expenses: compact ? [] : row.expenses.map(mapExpense),
    timeLogs: compact ? [] : row.timeLogs.map(mapTimeLog),
    invoices: compact ? [] : row.invoices.map(mapInvoice),
  };
}

const projectWith = () => ({
  members: true as const,
  activities: { orderBy: [projectActivities.sortOrder] },
  tasks: { orderBy: [projectTasks.sortOrder, projectTasks.createdAt] },
  expenses: { orderBy: [desc(projectExpenses.date), desc(projectExpenses.createdAt)] },
  timeLogs: { orderBy: [desc(projectTimeLogs.date), desc(projectTimeLogs.createdAt)] },
  invoices: { orderBy: [desc(projectInvoices.invoiceDate), desc(projectInvoices.createdAt)] },
});

export class ProjectRepository {
  async list(search?: string, status?: string, compact = false): Promise<ProjectRecord[]> {
    const filters = [isNull(projects.deletedAt)];
    if (status) filters.push(eq(projects.status, status as typeof projects.$inferSelect.status));
    if (search) {
      filters.push(or(ilike(projects.name, `%${search}%`), ilike(projects.description, `%${search}%`))!);
    }
    const rows = await db.query.projects.findMany({
      where: and(...filters),
      with: projectWith(),
      orderBy: [desc(projects.updatedAt)],
    });
    return rows.map((row) => mapProject(row, compact));
  }

  async get(id: number, compact = false): Promise<ProjectRecord | null> {
    const row = await db.query.projects.findFirst({
      where: and(eq(projects.id, id), isNull(projects.deletedAt)),
      with: projectWith(),
    });
    return row ? mapProject(row, compact) : null;
  }

  async create(input: CreateProjectInput, actorId: number): Promise<number> {
    return db.transaction(async (tx) => {
      const [created] = await tx.insert(projects).values({
        name: input.name.trim(),
        description: input.description ?? "",
        status: input.status ?? "planning",
        startDate: input.start_date ?? null,
        endDate: input.end_date ?? null,
        budgetTotal: String(input.budget_total ?? 0),
        idCompany: input.id_company ?? null,
        createdBy: actorId,
      }).returning({ id: projects.id });
      if (input.activities?.length) {
        await tx.insert(projectActivities).values(input.activities.map((activity, index) => ({
          idProject: created.id,
          name: activity.name.trim(),
          budgetAmount: String(activity.budget_amount),
          sortOrder: index,
        })));
      }
      return created.id;
    });
  }

  async update(id: number, input: UpdateProjectInput): Promise<void> {
    await db.transaction(async (tx) => {
      const values: Partial<typeof projects.$inferInsert> = { updatedAt: new Date() };
      if (input.name !== undefined) values.name = input.name.trim();
      if (input.description !== undefined) values.description = input.description;
      if (input.status !== undefined) values.status = input.status;
      if (input.start_date !== undefined) values.startDate = input.start_date;
      if (input.end_date !== undefined) values.endDate = input.end_date;
      if (input.budget_total !== undefined) values.budgetTotal = String(input.budget_total);
      if (input.id_company !== undefined) values.idCompany = input.id_company;
      await tx.update(projects).set(values).where(eq(projects.id, id));
      if (input.activities !== undefined) {
        await tx.delete(projectActivities).where(eq(projectActivities.idProject, id));
        if (input.activities.length) {
          await tx.insert(projectActivities).values(input.activities.map((activity, index) => ({
            idProject: id,
            name: activity.name.trim(),
            budgetAmount: String(activity.budget_amount),
            sortOrder: index,
          })));
        }
      }
    });
  }

  async softDelete(id: number): Promise<void> {
    await db.update(projects).set({ deletedAt: new Date(), updatedAt: new Date() }).where(eq(projects.id, id));
  }

  async updateStatus(id: number, status: typeof projects.$inferSelect.status, actorId: number): Promise<void> {
    await db.transaction(async (tx) => {
      await tx.update(projects).set({ status, updatedAt: new Date() }).where(eq(projects.id, id));
      await tx.insert(projectFeed).values({
        idProject: id,
        idUsers: actorId,
        kind: "status_changed",
        text: `Status proyek diubah menjadi ${status}`,
      });
    });
  }

  async listTasks(projectId: number): Promise<ProjectTask[]> {
    return (await db.select().from(projectTasks).where(eq(projectTasks.idProject, projectId)).orderBy(projectTasks.sortOrder, projectTasks.createdAt)).map(mapTask);
  }

  async createTask(projectId: number, input: TaskInput): Promise<ProjectTask> {
    const [row] = await db.insert(projectTasks).values({
      idProject: projectId,
      title: input.title.trim(),
      description: input.description ?? "",
      status: input.status ?? "todo",
      priority: input.priority ?? "medium",
      idAssignedTo: input.id_assigned_to ?? null,
      startDate: input.start_date ?? null,
      dueDate: input.due_date ?? null,
    }).returning();
    return mapTask(row);
  }

  async getTask(id: string) {
    const [row] = await db.select().from(projectTasks).where(eq(projectTasks.id, id)).limit(1);
    return row ?? null;
  }

  async updateTask(id: string, input: UpdateTaskInput): Promise<ProjectTask | null> {
    const values: Partial<typeof projectTasks.$inferInsert> = { updatedAt: new Date() };
    if (input.title !== undefined) values.title = input.title.trim();
    if (input.description !== undefined) values.description = input.description;
    if (input.status !== undefined) values.status = input.status;
    if (input.priority !== undefined) values.priority = input.priority;
    if (input.id_assigned_to !== undefined) values.idAssignedTo = input.id_assigned_to;
    if (input.start_date !== undefined) values.startDate = input.start_date;
    if (input.due_date !== undefined) values.dueDate = input.due_date;
    const [row] = await db.update(projectTasks).set(values).where(eq(projectTasks.id, id)).returning();
    return row ? mapTask(row) : null;
  }

  async deleteTask(id: string): Promise<boolean> {
    return (await db.delete(projectTasks).where(eq(projectTasks.id, id)).returning({ id: projectTasks.id })).length > 0;
  }

  async listExpenses(projectId: number): Promise<ProjectExpense[]> {
    return (await db.select().from(projectExpenses).where(eq(projectExpenses.idProject, projectId)).orderBy(desc(projectExpenses.date), desc(projectExpenses.createdAt))).map(mapExpense);
  }

  async createExpense(projectId: number, input: ExpenseInput, actorId: number): Promise<ProjectExpense> {
    const [row] = await db.insert(projectExpenses).values({
      idProject: projectId,
      date: input.date,
      description: input.description.trim(),
      amount: String(input.amount),
      idProjectActivity: input.id_project_activity ?? null,
      createdBy: actorId,
    }).returning();
    return mapExpense(row);
  }

  async activityBelongsToProject(activityId: string, projectId: number): Promise<boolean> {
    const [row] = await db.select({ id: projectActivities.id }).from(projectActivities).where(and(eq(projectActivities.id, activityId), eq(projectActivities.idProject, projectId))).limit(1);
    return Boolean(row);
  }

  async listTimeLogs(projectId: number): Promise<ProjectTimeLog[]> {
    return (await db.select().from(projectTimeLogs).where(eq(projectTimeLogs.idProject, projectId)).orderBy(desc(projectTimeLogs.date), desc(projectTimeLogs.createdAt))).map(mapTimeLog);
  }

  async createTimeLog(projectId: number, input: TimeLogInput, actorId: number, durationMinutes: number): Promise<ProjectTimeLog> {
    const [row] = await db.insert(projectTimeLogs).values({
      idProject: projectId,
      idUsers: actorId,
      idProjectTask: input.id_project_task ?? null,
      date: input.date,
      startTime: input.start_time ?? null,
      endTime: input.end_time ?? null,
      durationMinutes,
      description: input.description ?? "",
    }).returning();
    return mapTimeLog(row);
  }

  async taskBelongsToProject(taskId: string, projectId: number): Promise<boolean> {
    const [row] = await db.select({ id: projectTasks.id }).from(projectTasks).where(and(eq(projectTasks.id, taskId), eq(projectTasks.idProject, projectId))).limit(1);
    return Boolean(row);
  }

  async listInvoices(projectId: number): Promise<ProjectInvoice[]> {
    return (await db.select().from(projectInvoices).where(eq(projectInvoices.idProject, projectId)).orderBy(desc(projectInvoices.invoiceDate), desc(projectInvoices.createdAt))).map(mapInvoice);
  }

  async createInvoice(projectId: number, input: InvoiceInput): Promise<ProjectInvoice> {
    const sequenceResult = await db.execute<{ value: number }>(dsql`select nextval('project_invoice_number_seq')::integer as value`);
    const sequence = sequenceResult[0].value;
    const year = input.invoice_date.slice(0, 4);
    const number = `INV/O/${year}/${String(sequence).padStart(4, "0")}`;
    const [row] = await db.insert(projectInvoices).values({
      idProject: projectId,
      number,
      invoiceDate: input.invoice_date,
      total: String(input.total),
      description: input.description ?? "",
      status: input.status ?? "draft",
    }).returning();
    return mapInvoice(row);
  }

  async listMembers(): Promise<TeamMember[]> {
    return (await db.select().from(users).orderBy(users.name)).map((user) => ({
      id: user.id, name: user.name, role: user.role, color: user.color,
    }));
  }

  async userExists(id: number): Promise<boolean> {
    const [row] = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1);
    return Boolean(row);
  }

  async addMember(projectId: number, userId: number, role: ProjectMemberRef["role"]): Promise<ProjectMemberRef> {
    const [row] = await db.insert(projectMembers).values({ idProject: projectId, idUsers: userId, role }).returning();
    return { id_users: row.idUsers, role: row.role };
  }

  async memberExists(projectId: number, userId: number): Promise<boolean> {
    const [row] = await db.select({ id: projectMembers.id }).from(projectMembers).where(and(eq(projectMembers.idProject, projectId), eq(projectMembers.idUsers, userId))).limit(1);
    return Boolean(row);
  }

  async removeMember(projectId: number, userId: number): Promise<boolean> {
    return (await db.delete(projectMembers).where(and(eq(projectMembers.idProject, projectId), eq(projectMembers.idUsers, userId))).returning({ id: projectMembers.id })).length > 0;
  }

  async listFeed(projectId?: number, limit = 50): Promise<FeedItem[]> {
    const rows = await db.select().from(projectFeed)
      .where(projectId ? eq(projectFeed.idProject, projectId) : undefined)
      .orderBy(desc(projectFeed.createdAt)).limit(limit);
    return rows.map((row) => ({
      id: row.id,
      uid: row.idUsers,
      pid: row.idProject,
      text: row.text,
      when: row.createdAt.toISOString(),
      kind: row.kind,
    }));
  }
}
