import { Request, Response } from 'express';
import { TaskService } from '../services/TaskService';
import { CreateTaskDto, UpdateTaskDto, ApiResponse, TaskResponseDto } from '../types/dto';
import { Task } from '../entities/Task';

export class TaskController {
  private taskService: TaskService;

  constructor() {
    this.taskService = new TaskService();
  }

  private toResponseDto(task: Task): TaskResponseDto {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      isCompleted: task.isCompleted,
      projectId: task.projectId,
      externalId: task.externalId,
      syncStatus: task.syncStatus,
      lastSyncedAt: task.lastSyncedAt,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt
    };
  }

  async getTasks(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const tasks = await this.taskService.getTasks(userId);

      const response: ApiResponse<TaskResponseDto[]> = {
        success: true,
        data: tasks.map(t => this.toResponseDto(t))
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch tasks'
      };
      res.status(500).json(response);
    }
  }

  async getTask(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { id } = req.params;

      const task = await this.taskService.getTask(id, userId);

      if (!task) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Task not found'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<TaskResponseDto> = {
        success: true,
        data: this.toResponseDto(task)
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch task'
      };
      res.status(500).json(response);
    }
  }

  async createTask(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const dto: CreateTaskDto = req.body;

      if (!dto.title || dto.title.trim() === '') {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Task title is required'
        };
        res.status(400).json(response);
        return;
      }

      const task = await this.taskService.createTask(userId, dto);

      const response: ApiResponse<TaskResponseDto> = {
        success: true,
        data: this.toResponseDto(task),
        message: 'Task created successfully'
      };
      res.status(201).json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create task'
      };
      res.status(500).json(response);
    }
  }

  async updateTask(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { id } = req.params;
      const dto: UpdateTaskDto = req.body;

      const task = await this.taskService.updateTask(id, userId, dto);

      if (!task) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Task not found'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<TaskResponseDto> = {
        success: true,
        data: this.toResponseDto(task),
        message: 'Task updated successfully'
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update task'
      };
      res.status(500).json(response);
    }
  }

  async deleteTask(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { id } = req.params;

      const deleted = await this.taskService.deleteTask(id, userId);

      if (!deleted) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Task not found'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<null> = {
        success: true,
        message: 'Task deleted successfully'
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete task'
      };
      res.status(500).json(response);
    }
  }
}
