import { TodoistClient } from '../external/TodoistClient';
import { UserRepository } from '../repositories/UserRepository';
import { ProjectRepository } from '../repositories/ProjectRepository';
import { TaskRepository } from '../repositories/TaskRepository';
import { SyncStatus } from '../types/enums';
import { appConfig } from '../config';
import { TodoistProject, TodoistTask } from '../types/todoist';
import { Project } from '../entities/Project';
import { Task } from '../entities/Task';

export class SyncService {
  private userRepository: UserRepository;
  private projectRepository: ProjectRepository;
  private taskRepository: TaskRepository;

  constructor() {
    this.userRepository = new UserRepository();
    this.projectRepository = new ProjectRepository();
    this.taskRepository = new TaskRepository();
  }

  async performInitialSync(userId: string): Promise<{ projects: number; tasks: number }> {
    const user = await this.userRepository.findById(userId);
    if (!user?.todoistToken) {
      throw new Error('User has no Todoist token');
    }

    const client = new TodoistClient(user.todoistToken);
    let projectCount = 0;
    let taskCount = 0;

    try {
      // Sync projects first
      const todoistProjects = await client.getProjects();
      for (const tp of todoistProjects) {
        await this.syncProjectFromTodoist(userId, tp);
        projectCount++;
      }

      // Then sync tasks
      try {
        const todoistTasks = await client.getTasks();
        for (const tt of todoistTasks) {
          await this.syncTaskFromTodoist(userId, tt);
          taskCount++;
        }
      } catch (error: any) {
        if (error?.response?.status === 404) {
          console.log(`No tasks found for user ${userId} (404 response)`);
        } else {
          throw error;
        }
      }

      console.log(`Initial sync completed: ${projectCount} projects, ${taskCount} tasks`);
      return { projects: projectCount, tasks: taskCount };
    } catch (error) {
      console.error(`Initial sync failed for user ${userId}: ${error}`);
      throw error;
    }
  }

  private async syncProjectFromTodoist(userId: string, todoistProject: TodoistProject): Promise<void> {
    const existingProject = await this.projectRepository.findByExternalId(todoistProject.id, userId);

    if (existingProject) {
      await this.projectRepository.update(existingProject.id, {
        name: todoistProject.name,
        syncStatus: SyncStatus.SYNCED
      });
    } else {
      await this.projectRepository.create({
        userId,
        name: todoistProject.name,
        externalId: todoistProject.id,
        syncStatus: SyncStatus.SYNCED
      });
    }
  }

  private async syncTaskFromTodoist(userId: string, todoistTask: TodoistTask): Promise<void> {
    const existingTask = await this.taskRepository.findByExternalId(todoistTask.id, userId);

    let localProjectId: string | null = null;
    if (todoistTask.project_id) {
      const project = await this.projectRepository.findByExternalId(todoistTask.project_id, userId);
      localProjectId = project?.id || null;
    }

    const taskData = {
      title: todoistTask.content,
      description: todoistTask.description || null,
      isCompleted: todoistTask.is_completed,
      projectId: localProjectId
    };

    if (existingTask) {
      const todoistUpdatedAt = new Date(todoistTask.created_at);
      
      if (todoistUpdatedAt >= existingTask.updatedAt) {
        await this.taskRepository.update(existingTask.id, {
          ...taskData,
          syncStatus: SyncStatus.SYNCED,
          lastSyncedAt: new Date()
        });
      }
    } else {
      await this.taskRepository.create({
        userId,
        ...taskData,
        externalId: todoistTask.id,
        syncStatus: SyncStatus.SYNCED,
        lastSyncedAt: new Date()
      });
    }
  }

  async pullFromTodoist(userId: string): Promise<{ projects: number; tasks: number }> {
    const user = await this.userRepository.findById(userId);
    if (!user?.todoistToken) {
      console.log(`No Todoist token found for user ${userId}`);
      return { projects: 0, tasks: 0 };
    }

    const client = new TodoistClient(user.todoistToken);
    let projectCount = 0;
    let taskCount = 0;

    try {
      const todoistProjects = await client.getProjects();
      
      if (Array.isArray(todoistProjects)) {
        for (const tp of todoistProjects) {
          await this.syncProjectFromTodoist(userId, tp);
          projectCount++;
        }
      }

      const todoistTasks = await client.getTasks();
      
      for (const tt of todoistTasks) {
        await this.syncTaskFromTodoist(userId, tt);
        taskCount++;
      }

      return { projects: projectCount, tasks: taskCount };
    } catch (error: any) {
      console.error(`Pull sync failed for user ${userId}:`, {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      throw error;
    }
  }

  async retryFailedSyncs(userId: string): Promise<{ projects: number; tasks: number }> {
    const user = await this.userRepository.findById(userId);
    if (!user?.todoistToken) {
      return { projects: 0, tasks: 0 };
    }

    const maxRetries = appConfig.sync.retryLimit;
    let projectRetries = 0;
    let taskRetries = 0;

    const failedProjects = await this.projectRepository.findFailedSync(userId, maxRetries);
    for (const project of failedProjects) {
      await this.retrySyncProject(project, user.todoistToken);
      projectRetries++;
    }

    const failedTasks = await this.taskRepository.findFailedSync(userId, maxRetries);
    for (const task of failedTasks) {
      await this.retrySyncTask(task, user.todoistToken);
      taskRetries++;
    }

    if (projectRetries > 0 || taskRetries > 0) {
      console.log(`Retry sync: ${projectRetries} projects, ${taskRetries} tasks for user ${userId}`);
    }

    return { projects: projectRetries, tasks: taskRetries };
  }

  private async retrySyncProject(project: Project, token: string): Promise<void> {
    try {
      const client = new TodoistClient(token);

      if (project.externalId) {
        await client.updateProject(project.externalId, { name: project.name });
      } else {
        const todoistProject = await client.createProject({ name: project.name });
        await this.projectRepository.update(project.id, { externalId: todoistProject.id });
      }

      await this.projectRepository.update(project.id, {
        syncStatus: SyncStatus.SYNCED,
        retryCount: 0
      });

      console.log(`Project ${project.id} retry sync successful`);
    } catch (error) {
      console.error(`Project ${project.id} retry sync failed: ${error}`);
      await this.projectRepository.incrementRetryCount(project.id);
      
      const updated = await this.projectRepository.findById(project.id);
      if (updated && updated.retryCount >= appConfig.sync.retryLimit) {
        console.error(`Project ${project.id} exceeded max retries (${appConfig.sync.retryLimit})`);
      }
    }
  }

  private async retrySyncTask(task: Task, token: string): Promise<void> {
    try {
      const client = new TodoistClient(token);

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
        await this.taskRepository.update(task.id, { externalId: todoistTask.id });
      }

      await this.taskRepository.update(task.id, {
        syncStatus: SyncStatus.SYNCED,
        lastSyncedAt: new Date(),
        retryCount: 0
      });

      console.log(`Task ${task.id} retry sync successful`);
    } catch (error) {
      console.error(`Task ${task.id} retry sync failed: ${error}`);
      await this.taskRepository.incrementRetryCount(task.id);

      const updated = await this.taskRepository.findById(task.id);
      if (updated && updated.retryCount >= appConfig.sync.retryLimit) {
        console.error(`Task ${task.id} exceeded max retries (${appConfig.sync.retryLimit})`);
      }
    }
  }

  async pushPendingChanges(userId: string): Promise<{ projects: number; tasks: number }> {
    const user = await this.userRepository.findById(userId);
    if (!user?.todoistToken) {
      return { projects: 0, tasks: 0 };
    }

    let projectCount = 0;
    let taskCount = 0;

    const pendingProjects = await this.projectRepository.findPendingSync(userId);
    for (const project of pendingProjects) {
      await this.retrySyncProject(project, user.todoistToken);
      projectCount++;
    }

    const pendingTasks = await this.taskRepository.findPendingSync(userId);
    for (const task of pendingTasks) {
      await this.retrySyncTask(task, user.todoistToken);
      taskCount++;
    }

    if (projectCount > 0 || taskCount > 0) {
      console.log(`Pushed pending changes: ${projectCount} projects, ${taskCount} tasks for user ${userId}`);
    }

    return { projects: projectCount, tasks: taskCount };
  }

  async runSyncForAllUsers(): Promise<void> {
    const users = await this.userRepository.findUsersWithTodoistToken();
    
    for (const user of users) {
      try {
        await this.pushPendingChanges(user.id);
        await this.pullFromTodoist(user.id);
        await this.retryFailedSyncs(user.id);
      } catch (error) {
        console.error(`Sync cycle failed for user ${user.id}: ${error}`);
      }
    }
  }
}
