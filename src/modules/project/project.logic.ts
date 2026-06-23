import type { ProjectDashboard, ProjectRecord } from "./project.dto";

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function resolveDurationMinutes(
  durationMinutes?: number,
  startTime?: string | null,
  endTime?: string | null,
): number {
  if (startTime && endTime) {
    const result = timeToMinutes(endTime) - timeToMinutes(startTime);
    if (result <= 0) throw new Error("end_time must be later than start_time");
    return result;
  }
  if (durationMinutes && durationMinutes > 0) return durationMinutes;
  throw new Error("Provide a positive duration_minutes or both start_time and end_time");
}

export function buildDashboard(project: ProjectRecord): ProjectDashboard {
  const taskDone = project.tasks.filter((task) => task.status === "done").length;
  const expenseTotal = project.expenses.reduce((total, expense) => total + expense.amount, 0);
  const timeMinutes = project.timeLogs.reduce((total, log) => total + log.duration_minutes, 0);
  const invoiceTotal = project.invoices.reduce((total, invoice) => total + invoice.total, 0);
  const invoicePaidTotal = project.invoices
    .filter((invoice) => invoice.status === "paid")
    .reduce((total, invoice) => total + invoice.total, 0);
  const budgetTotal = project.budget_total ?? 0;

  return {
    project_id: project.id,
    task_total: project.tasks.length,
    task_done: taskDone,
    progress_pct: project.tasks.length ? (taskDone / project.tasks.length) * 100 : 0,
    budget_total: budgetTotal,
    expense_total: expenseTotal,
    budget_usage_pct: budgetTotal ? (expenseTotal / budgetTotal) * 100 : 0,
    time_minutes: timeMinutes,
    time_hours: timeMinutes / 60,
    invoice_total: invoiceTotal,
    invoice_paid_total: invoicePaidTotal,
  };
}
