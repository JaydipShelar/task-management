import { Request, Response } from 'express';
import { SyncService } from '../services/SyncService';
import { ApiResponse } from '../types/dto';

export class SyncController {
  private syncService: SyncService;

  constructor() {
    this.syncService = new SyncService();
  }

  async triggerSync(req: Request, res: Response): Promise<void> {
    const userId = req.userId!;
    try {
      const pullResult = await this.syncService.pullFromTodoist(userId);
      const retryResult = await this.syncService.retryFailedSyncs(userId);

      const response: ApiResponse<{
        projectsPulled: number;
        tasksPulled: number;
        retriedProjects: number;
        retriedTasks: number;
      }> = {
        success: true,
        data: {
          projectsPulled: pullResult.projects,
          tasksPulled: pullResult.tasks,
          retriedProjects: retryResult.projects,
          retriedTasks: retryResult.tasks
        },
        message: `Sync completed: ${pullResult.projects} projects, ${pullResult.tasks} tasks pulled from Todoist, ${retryResult.projects} projects, ${retryResult.tasks} tasks retried`
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Sync failed'
      };
      res.status(500).json(response);
    }
  }

  async performInitialSync(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const result = await this.syncService.performInitialSync(userId);

      const response: ApiResponse<{ projects: number; tasks: number }> = {
        success: true,
        data: result,
        message: `Initial sync completed. Imported ${result.projects} projects and ${result.tasks} tasks.`
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Initial sync failed'
      };
      res.status(500).json(response);
    }
  }
}
