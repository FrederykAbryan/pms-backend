import type {
  CreateProjectInput,
  ExpenseInput,
  InvoiceInput,
  ProjectMemberRole,
  ProjectStatus,
  TaskInput,
  TimeLogInput,
  UpdateProjectInput,
  UpdateTaskInput,
} from "./project.dto";
import { AppError } from "./project.errors";
import { buildDashboard, resolveDurationMinutes } from "./project.logic";
import { ProjectRepository } from "./project.repository";

export class ProjectService {
  constructor(private readonly repository = new ProjectRepository()) {}

  list(search?: string, status?: string, compact = false) {
    return this.repository.list(search?.trim() || undefined, status, compact);
  }

  async get(id: number) {
    const project = await this.repository.get(id);
    if (!project) throw new AppError("Project not found", 404);
    return project;
  }

  private async requireActor(actorId: number) {
    if (!(await this.repository.userExists(actorId))) {
      throw new AppError(`Acting user ${actorId} does not exist`);
    }
  }

  async create(input: CreateProjectInput, actorId: number) {
    await this.requireActor(actorId);
    const id = await this.repository.create(input, actorId);
    return this.get(id);
  }

  async update(id: number, input: UpdateProjectInput) {
    await this.get(id);
    await this.repository.update(id, input);
    return this.get(id);
  }

  async delete(id: number) {
    await this.get(id);
    await this.repository.softDelete(id);
  }

  async updateStatus(id: number, status: ProjectStatus, actorId: number) {
    await Promise.all([this.get(id), this.requireActor(actorId)]);
    await this.repository.updateStatus(id, status, actorId);
    return this.get(id);
  }

  async listTasks(projectId: number) {
    await this.get(projectId);
    return this.repository.listTasks(projectId);
  }

  async createTask(projectId: number, input: TaskInput) {
    await this.get(projectId);
    if (input.id_assigned_to && !(await this.repository.userExists(input.id_assigned_to))) {
      throw new AppError("Assigned user not found");
    }
    return this.repository.createTask(projectId, input);
  }

  async updateTask(taskId: string, input: UpdateTaskInput) {
    if (!(await this.repository.getTask(taskId))) throw new AppError("Task not found", 404);
    if (input.id_assigned_to && !(await this.repository.userExists(input.id_assigned_to))) {
      throw new AppError("Assigned user not found");
    }
    const task = await this.repository.updateTask(taskId, input);
    if (!task) throw new AppError("Task not found", 404);
    return task;
  }

  async deleteTask(taskId: string) {
    if (!(await this.repository.deleteTask(taskId))) throw new AppError("Task not found", 404);
  }

  async listExpenses(projectId: number) {
    await this.get(projectId);
    return this.repository.listExpenses(projectId);
  }

  async createExpense(projectId: number, input: ExpenseInput, actorId: number) {
    await Promise.all([this.get(projectId), this.requireActor(actorId)]);
    if (input.id_project_activity && !(await this.repository.activityBelongsToProject(input.id_project_activity, projectId))) {
      throw new AppError("Activity does not belong to this project");
    }
    return this.repository.createExpense(projectId, input, actorId);
  }

  async listTimeLogs(projectId: number) {
    await this.get(projectId);
    return this.repository.listTimeLogs(projectId);
  }

  async createTimeLog(projectId: number, input: TimeLogInput, actorId: number) {
    await Promise.all([this.get(projectId), this.requireActor(actorId)]);
    if (input.id_project_task && !(await this.repository.taskBelongsToProject(input.id_project_task, projectId))) {
      throw new AppError("Task does not belong to this project");
    }
    let duration: number;
    try {
      duration = resolveDurationMinutes(input.duration_minutes, input.start_time, input.end_time);
    } catch (error) {
      throw new AppError(error instanceof Error ? error.message : "Invalid time log");
    }
    return this.repository.createTimeLog(projectId, input, actorId, duration);
  }

  async listInvoices(projectId: number) {
    await this.get(projectId);
    return this.repository.listInvoices(projectId);
  }

  async createInvoice(projectId: number, input: InvoiceInput) {
    await this.get(projectId);
    return this.repository.createInvoice(projectId, input);
  }

  listAvailableMembers() {
    return this.repository.listMembers();
  }

  async addMember(projectId: number, userId: number, role: ProjectMemberRole) {
    await this.get(projectId);
    if (!(await this.repository.userExists(userId))) throw new AppError("User not found", 404);
    if (await this.repository.memberExists(projectId, userId)) {
      throw new AppError("User is already assigned to this project", 409);
    }
    try {
      return await this.repository.addMember(projectId, userId, role);
    } catch (error) {
      if (typeof error === "object" && error && "code" in error && error.code === "23505") {
        throw new AppError("User is already assigned to this project", 409);
      }
      throw error;
    }
  }

  async removeMember(projectId: number, userId: number) {
    await this.get(projectId);
    if (!(await this.repository.removeMember(projectId, userId))) {
      throw new AppError("Project member not found", 404);
    }
  }

  listFeed(projectId?: number, limit = 50) {
    return this.repository.listFeed(projectId, Math.min(Math.max(limit, 1), 100));
  }

  async dashboard(projectId: number) {
    return buildDashboard(await this.get(projectId));
  }
}
