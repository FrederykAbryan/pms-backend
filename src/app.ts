import { cors } from "@elysiajs/cors";
import { openapi } from "@elysia/openapi";
import { Elysia } from "elysia";
import { config } from "./config";
import { AppError } from "./modules/project/project.errors";
import { projectRoutes } from "./modules/project/project.routes";

export const app = new Elysia()
  .use(cors({ origin: config.corsOrigin, allowedHeaders: ["Content-Type", "Authorization", "x-user-id"] }))
  .use(openapi({
    path: "/openapi",
    documentation: {
      info: {
        title: "PMS Project API",
        version: "1.0.0",
        description: "Project management API for projects, tasks, finance, time logs, teams, activity feeds, and reporting.",
      },
      tags: [
        { name: "System", description: "Service health and operational endpoints" },
        { name: "Projects", description: "Project portfolio and project lifecycle" },
        { name: "Tasks", description: "Project task management" },
        { name: "Expenses", description: "Project expense tracking" },
        { name: "Time Logs", description: "Project work-time tracking" },
        { name: "Invoices", description: "Project invoice management" },
        { name: "Members", description: "Project team assignment" },
        { name: "Feed", description: "Project activity feed" },
        { name: "Dashboard", description: "Computed project metrics" },
      ],
      components: {
        securitySchemes: {
          actingUser: {
            type: "apiKey",
            in: "header",
            name: "x-user-id",
            description: "Acting user ID for mutations. Defaults to seeded user 1 in local development.",
          },
        },
      },
    },
  }))
  .onError(({ code, error, set }) => {
    const request_id = crypto.randomUUID();
    if (error instanceof AppError) {
      set.status = error.status;
      return { success: false, message: error.message, request_id };
    }
    if (code === "VALIDATION") {
      set.status = 422;
      return { success: false, message: "Validation failed", details: error.message, request_id };
    }
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { success: false, message: "Route not found", request_id };
    }
    if (code === "PARSE") {
      set.status = 400;
      return { success: false, message: "Invalid request body", request_id };
    }
    console.error(error);
    set.status = 500;
    return { success: false, message: "Internal server error", request_id };
  })
  .get("/health", () => ({ status: "ok" }), {
    detail: { summary: "Check service health", tags: ["System"] },
  })
  .use(projectRoutes);
