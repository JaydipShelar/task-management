import { Task } from '../entities/Task';
import { TaskRepository } from '../repositories/TaskRepository';
import { ProjectRepository } from '../repositories/ProjectRepository';
import { UserRepository } from '../repositories/UserRepository';
import { CreateTaskDto, UpdateTaskDto } from '../types/dto';
import { SyncStatus } from '../types/enums';
import { TodoistClient } from '../external/TodoistClient';

export class TaskService {
  private taskRepository: TaskRepository;
  private projectRepository: ProjectRepository;
  private userRepository: UserRepository;

  constructor() {
    this.taskRepository = new TaskRepository();
    this.projectRepository = new ProjectRepository();
    this.userRepository = new UserRepository();
  }

  async getTasks(userId: string): Promise<Task[]> {
    return this.taskRepository.findByUserId(userId);
  }

  async getTask(id: string, userId: string): Promise<Task | null> {
    const task = await this.taskRepository.findById(id);
    if (task && task.userId !== userId) {
      return null;
    }
    return task;
  }

  async createTask(userId: string, dto: CreateTaskDto): Promise<Task> {
    if (dto.projectId) {
      const project = await this.projectRepository.findById(dto.projectId);
      if (!project || project.userId !== userId) {
        throw new Error('Project not found or access denied');
      }
    }

    const task = await this.taskRepository.create({
      userId,
      title: dto.title,
      description: dto.description || null,
      projectId: dto.projectId || null,
      syncStatus: SyncStatus.PENDING
    });

    await this.syncTaskToTodoist(task, userId);

    return this.taskRepository.findById(task.id) as Promise<Task>;
  }

  async updateTask(id: string, userId: string, dto: UpdateTaskDto): Promise<Task | null> {
    const task = await this.getTask(id, userId);
    if (!task) {
      return null;
    }

    if (dto.projectId && dto.projectId !== task.projectId) {
      const project = await this.projectRepository.findById(dto.projectId);
      if (!project || project.userId !== userId) {
        throw new Error('Project not found or access denied');
      }
    }

    const updated = await this.taskRepository.update(id, {
      ...dto,
      syncStatus: SyncStatus.PENDING
    });

    if (updated) {
      await this.syncTaskToTodoist(updated, userId);
    }

    return this.taskRepository.findById(id);
  }

  async deleteTask(id: string, userId: string): Promise<boolean> {
    const task = await this.getTask(id, userId);
    if (!task) {
      return false;
    }

    if (task.externalId) {
      try {
        const user = await this.userRepository.findById(userId);
        if (user?.todoistToken) {
          const client = new TodoistClient(user.todoistToken);
          await client.deleteTask(task.externalId);
        }
      } catch (error) {
        console.error(`Failed to delete task from Todoist: ${error}`);
      }
    }

    await this.taskRepository.delete(id);
    return true;
  }

  async syncTaskToTodoist(task: Task, userId: string): Promise<void> {
    try {
      const user = await this.userRepository.findById(userId);
      if (!user?.todoistToken) {
        console.log(`User ${userId} has no Todoist token, skipping sync`);
        return;
      }

      const client = new TodoistClient(user.todoistToken);

      let externalProjectId: string | undefined;
      if (task.projectId) {
        const project = await this.projectRepository.findById(task.projectId);
        externalProjectId = project?.externalId || undefined;
      }

      if (task.externalId) {
        await client.updateTask(task.externalId, {
          content: task.title,
          description: task.description || undefined
        });

        if (task.isCompleted) {
          await client.closeTask(task.externalId);
        } else {
          await client.reopenTask(task.externalId);
        }
      } else {
        const todoistTask = await client.createTask({
          content: task.title,
          description: task.description || undefined,
          project_id: externalProjectId
        });
        await this.taskRepository.update(task.id, {
          externalId: todoistTask.id
        });
      }

      await this.taskRepository.update(task.id, {
        syncStatus: SyncStatus.SYNCED,
        lastSyncedAt: new Date(),
        retryCount: 0
      });

      console.log(`Task ${task.id} synced successfully`);
    } catch (error) {
      console.error(`Failed to sync task ${task.id}: ${error}`);
      await this.taskRepository.update(task.id, {
        syncStatus: SyncStatus.FAILED
      });
      await this.taskRepository.incrementRetryCount(task.id);
    }
  }
}
