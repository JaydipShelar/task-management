import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';
import { SyncStatus } from '../types/enums';

export class TaskRepository {
  private repository: Repository<Task>;

  constructor() {
    this.repository = AppDataSource.getRepository(Task);
  }

  async findById(id: string): Promise<Task | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByUserId(userId: string): Promise<Task[]> {
    return this.repository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      relations: ['project']
    });
  }

  async findByProjectId(projectId: string): Promise<Task[]> {
    return this.repository.find({
      where: { projectId },
      order: { createdAt: 'DESC' }
    });
  }

  async findByExternalId(externalId: string, userId: string): Promise<Task | null> {
    return this.repository.findOne({ where: { externalId, userId } });
  }

  async findPendingSync(userId: string): Promise<Task[]> {
    return this.repository.find({
      where: { userId, syncStatus: SyncStatus.PENDING }
    });
  }

  async findFailedSync(userId: string, maxRetries: number): Promise<Task[]> {
    return this.repository
      .createQueryBuilder('task')
      .where('task.userId = :userId', { userId })
      .andWhere('task.syncStatus = :status', { status: SyncStatus.FAILED })
      .andWhere('task.retryCount < :maxRetries', { maxRetries })
      .getMany();
  }

  async create(data: Partial<Task>): Promise<Task> {
    const task = this.repository.create(data);
    return this.repository.save(task);
  }

  async update(id: string, data: Partial<Task>): Promise<Task | null> {
    await this.repository.update(id, data);
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async incrementRetryCount(id: string): Promise<void> {
    await this.repository.increment({ id }, 'retryCount', 1);
  }
}
