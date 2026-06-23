import { Elysia, t } from "elysia";
import {
  createProjectBody,
  expenseBody,
  idParams,
  invoiceBody,
  memberBody,
  projectIdParams,
  projectStatuses,
  taskBody,
  taskIdParams,
  timeLogBody,
  updateProjectBody,
  updateStatusBody,
  updateTaskBody,
} from "./project.dto";
import { ProjectService } from "./project.service";

const requestId = () => crypto.randomUUID();
const dataResponse = <T>(data: T, message?: string) => ({ data, message, request_id: requestId(), status: "success" });
const mutationResponse = <T>(data: T, message: string) => ({ success: true, data, message, request_id: requestId() });
const deleteResponse = (message: string) => ({ message, request_id: requestId() });
const docs = (summary: string, tag: string, actingUser = false) => ({
  detail: {
    summary,
    tags: [tag],
    ...(actingUser ? { security: [{ actingUser: [] }] } : {}),
  },
});

function actorId(headers: Record<string, string | undefined>): number {
  const value = Number(headers["x-user-id"] ?? 1);
  return Number.isInteger(value) && value > 0 ? value : 1;
}

const service = new ProjectService();

export const projectRoutes = new Elysia({ prefix: "/api/projects" })
  .get("", async ({ query }) => dataResponse(await service.list(query.search, query.status, query.include === "compact")), {
    query: t.Object({
      search: t.Optional(t.String()),
      status: t.Optional(t.Union(projectStatuses.map((value) => t.Literal(value)))),
      include: t.Optional(t.Union([t.Literal("compact"), t.Literal("full")])),
    }),
    ...docs("List projects", "Projects"),
  })
  .get("/members", async () => dataResponse(await service.listAvailableMembers()), docs("List available users", "Members"))
  .get("/feed", async ({ query }) => dataResponse(await service.listFeed(query.project_id, query.limit)), {
    query: t.Object({
      project_id: t.Optional(t.Numeric({ minimum: 1 })),
      limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
    }),
    ...docs("List project activity feed", "Feed"),
  })
  .get("/:id", async ({ params }) => dataResponse(await service.get(params.id)), {
    params: idParams,
    ...docs("Get project details", "Projects"),
  })
  .post("", async ({ body, headers, set }) => {
    const project = await service.create(body, actorId(headers));
    set.status = 201;
    return mutationResponse(project, "Project created");
  }, { body: createProjectBody, ...docs("Create a project", "Projects", true) })
  .put("/:id", async ({ params, body }) => mutationResponse(await service.update(params.id, body), "Project updated"), {
    params: idParams,
    body: updateProjectBody,
    ...docs("Update a project", "Projects"),
  })
  .delete("/:id", async ({ params }) => {
    await service.delete(params.id);
    return deleteResponse("Project deleted");
  }, { params: idParams, ...docs("Delete a project", "Projects") })
  .put("/:id/status", async ({ params, body, headers }) => mutationResponse(
    await service.updateStatus(params.id, body.status, actorId(headers)),
    "Project status updated",
  ), { params: idParams, body: updateStatusBody, ...docs("Update project status", "Projects", true) })
  .get("/:id/tasks", async ({ params }) => dataResponse(await service.listTasks(params.id)), {
    params: projectIdParams,
    ...docs("List project tasks", "Tasks"),
  })
  .post("/:id/tasks", async ({ params, body, set }) => {
    const task = await service.createTask(params.id, body);
    set.status = 201;
    return mutationResponse(task, "Task created");
  }, { params: projectIdParams, body: taskBody, ...docs("Create a project task", "Tasks") })
  .put("/tasks/:taskId", async ({ params, body }) => mutationResponse(await service.updateTask(params.taskId, body), "Task updated"), {
    params: taskIdParams,
    body: updateTaskBody,
    ...docs("Update a task", "Tasks"),
  })
  .delete("/tasks/:taskId", async ({ params }) => {
    await service.deleteTask(params.taskId);
    return deleteResponse("Task deleted");
  }, { params: taskIdParams, ...docs("Delete a task", "Tasks") })
  .get("/:id/expenses", async ({ params }) => dataResponse(await service.listExpenses(params.id)), {
    params: projectIdParams,
    ...docs("List project expenses", "Expenses"),
  })
  .post("/:id/expenses", async ({ params, body, headers, set }) => {
    const expense = await service.createExpense(params.id, body, actorId(headers));
    set.status = 201;
    return mutationResponse(expense, "Expense created");
  }, { params: projectIdParams, body: expenseBody, ...docs("Create a project expense", "Expenses", true) })
  .get("/:id/time-logs", async ({ params }) => dataResponse(await service.listTimeLogs(params.id)), {
    params: projectIdParams,
    ...docs("List project time logs", "Time Logs"),
  })
  .post("/:id/time-logs", async ({ params, body, headers, set }) => {
    const log = await service.createTimeLog(params.id, body, actorId(headers));
    set.status = 201;
    return mutationResponse(log, "Time log created");
  }, { params: projectIdParams, body: timeLogBody, ...docs("Create a project time log", "Time Logs", true) })
  .get("/:id/invoices", async ({ params }) => dataResponse(await service.listInvoices(params.id)), {
    params: projectIdParams,
    ...docs("List project invoices", "Invoices"),
  })
  .post("/:id/invoices", async ({ params, body, set }) => {
    const invoice = await service.createInvoice(params.id, body);
    set.status = 201;
    return mutationResponse(invoice, "Invoice created");
  }, { params: projectIdParams, body: invoiceBody, ...docs("Create a project invoice", "Invoices") })
  .post("/:id/members", async ({ params, body, set }) => {
    const member = await service.addMember(params.id, body.id_users, body.role ?? "member");
    set.status = 201;
    return mutationResponse(member, "Member assigned");
  }, { params: projectIdParams, body: memberBody, ...docs("Assign a project member", "Members") })
  .delete("/:id/members/:userId", async ({ params }) => {
    await service.removeMember(params.id, params.userId);
    return deleteResponse("Member removed");
  }, {
    params: t.Object({ id: t.Numeric({ minimum: 1 }), userId: t.Numeric({ minimum: 1 }) }),
    ...docs("Remove a project member", "Members"),
  })
  .get("/:id/dashboard", async ({ params }) => dataResponse(await service.dashboard(params.id)), {
    params: projectIdParams,
    ...docs("Get project dashboard metrics", "Dashboard"),
  });
