import { Project } from '../entities/Project';
import { ProjectRepository } from '../repositories/ProjectRepository';
import { CreateProjectDto, UpdateProjectDto } from '../types/dto';
import { SyncStatus } from '../types/enums';
import { TodoistClient } from '../external/TodoistClient';
import { UserRepository } from '../repositories/UserRepository';

export class ProjectService {
  private projectRepository: ProjectRepository;
  private userRepository: UserRepository;

  constructor() {
    this.projectRepository = new ProjectRepository();
    this.userRepository = new UserRepository();
  }

  async getProjects(userId: string): Promise<Project[]> {
    return this.projectRepository.findByUserId(userId);
  }

  async getProject(id: string, userId: string): Promise<Project | null> {
    const project = await this.projectRepository.findById(id);
    if (project && project.userId !== userId) {
      return null;
    }
    return project;
  }

  async createProject(userId: string, dto: CreateProjectDto): Promise<Project> {
    const project = await this.projectRepository.create({
      userId,
      name: dto.name,
      syncStatus: SyncStatus.PENDING
    });

    await this.syncProjectToTodoist(project, userId);

    return this.projectRepository.findById(project.id) as Promise<Project>;
  }

  async updateProject(id: string, userId: string, dto: UpdateProjectDto): Promise<Project | null> {
    const project = await this.getProject(id, userId);
    if (!project) {
      return null;
    }

    const updated = await this.projectRepository.update(id, {
      ...dto,
      syncStatus: SyncStatus.PENDING
    });

    if (updated) {
      await this.syncProjectToTodoist(updated, userId);
    }

    return this.projectRepository.findById(id);
  }

  async deleteProject(id: string, userId: string): Promise<boolean> {
    const project = await this.getProject(id, userId);
    if (!project) {
      return false;
    }

    if (project.externalId) {
      try {
        const user = await this.userRepository.findById(userId);
        if (user?.todoistToken) {
          const client = new TodoistClient(user.todoistToken);
          await client.deleteProject(project.externalId);
        }
      } catch (error) {
        console.error(`Failed to delete project from Todoist: ${error}`);
      }
    }

    await this.projectRepository.delete(id);
    return true;
  }

  async syncProjectToTodoist(project: Project, userId: string): Promise<void> {
    try {
      const user = await this.userRepository.findById(userId);
      if (!user?.todoistToken) {
        console.log(`User ${userId} has no Todoist token, skipping sync`);
        return;
      }

      const client = new TodoistClient(user.todoistToken);

      if (project.externalId) {
        await client.updateProject(project.externalId, { name: project.name });
      } else {
        const todoistProject = await client.createProject({ name: project.name });
        await this.projectRepository.update(project.id, {
          externalId: todoistProject.id
        });
      }

      await this.projectRepository.update(project.id, {
        syncStatus: SyncStatus.SYNCED,
        retryCount: 0
      });

      console.log(`Project ${project.id} synced successfully`);
    } catch (error) {
      console.error(`Failed to sync project ${project.id}: ${error}`);
      await this.projectRepository.update(project.id, {
        syncStatus: SyncStatus.FAILED
      });
      await this.projectRepository.incrementRetryCount(project.id);
    }
  }
}
