import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Project } from '../entities/Project';
import { SyncStatus } from '../types/enums';

export class ProjectRepository {
  private repository: Repository<Project>;

  constructor() {
    this.repository = AppDataSource.getRepository(Project);
  }

  async findById(id: string): Promise<Project | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByUserId(userId: string): Promise<Project[]> {
    return this.repository.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  async findByExternalId(externalId: string, userId: string): Promise<Project | null> {
    return this.repository.findOne({ where: { externalId, userId } });
  }

  async findPendingSync(userId: string): Promise<Project[]> {
    return this.repository.find({
      where: { userId, syncStatus: SyncStatus.PENDING }
    });
  }

  async findFailedSync(userId: string, maxRetries: number): Promise<Project[]> {
    return this.repository
      .createQueryBuilder('project')
      .where('project.userId = :userId', { userId })
      .andWhere('project.syncStatus = :status', { status: SyncStatus.FAILED })
      .andWhere('project.retryCount < :maxRetries', { maxRetries })
      .getMany();
  }

  async create(data: Partial<Project>): Promise<Project> {
    const project = this.repository.create(data);
    return this.repository.save(project);
  }

  async update(id: string, data: Partial<Project>): Promise<Project | null> {
    await this.repository.update(id, data);
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async incrementRetryCount(id: string): Promise<void> {
    await this.repository.increment({ id }, 'retryCount', 1);
  }

  async resetRetryCount(id: string): Promise<void> {
    await this.repository.update(id, { retryCount: 0 });
  }
}
