import { describe, expect, test } from "bun:test";
import { buildDashboard, resolveDurationMinutes } from "../src/modules/project/project.logic";
import type { ProjectRecord } from "../src/modules/project/project.dto";

describe("resolveDurationMinutes", () => {
  test("computes duration from times in preference to supplied duration", () => {
    expect(resolveDurationMinutes(10, "08:00", "17:00")).toBe(540);
  });

  test("accepts a positive explicit duration", () => {
    expect(resolveDurationMinutes(45)).toBe(45);
  });

  test("rejects missing and invalid durations", () => {
    expect(() => resolveDurationMinutes()).toThrow();
    expect(() => resolveDurationMinutes(0, "17:00", "08:00")).toThrow();
  });
});

describe("buildDashboard", () => {
  test("aggregates project metrics", () => {
    const project: ProjectRecord = {
      id: 7,
      name: "Project",
      description: "",
      status: "active",
      start_date: "2026-01-01",
      end_date: "2026-12-31",
      budget_total: 1_000,
      members: [],
      activities: [],
      tasks: [
        { id: crypto.randomUUID(), title: "A", description: "", status: "done", priority: "medium", id_assigned_to: null, start_date: "", due_date: "" },
        { id: crypto.randomUUID(), title: "B", description: "", status: "todo", priority: "medium", id_assigned_to: null, start_date: "", due_date: "" },
      ],
      expenses: [{ id: crypto.randomUUID(), date: "2026-01-01", description: "X", id_project_activity: null, amount: 250, created_by: 1 }],
      timeLogs: [{ id: crypto.randomUUID(), date: "2026-01-01", id_users: 1, id_project_task: null, start_time: null, end_time: null, duration_minutes: 90, description: "" }],
      invoices: [
        { id: crypto.randomUUID(), number: "INV/1", invoice_date: "2026-01-01", total: 400, description: "", status: "paid" },
        { id: crypto.randomUUID(), number: "INV/2", invoice_date: "2026-01-02", total: 100, description: "", status: "sent" },
      ],
    };

    expect(buildDashboard(project)).toEqual({
      project_id: 7,
      task_total: 2,
      task_done: 1,
      progress_pct: 50,
      budget_total: 1_000,
      expense_total: 250,
      budget_usage_pct: 25,
      time_minutes: 90,
      time_hours: 1.5,
      invoice_total: 500,
      invoice_paid_total: 400,
    });
  });
});
