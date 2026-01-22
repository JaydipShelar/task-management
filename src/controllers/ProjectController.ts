import { Request, Response } from 'express';
import { ProjectService } from '../services/ProjectService';
import { CreateProjectDto, UpdateProjectDto, ApiResponse, ProjectResponseDto } from '../types/dto';
import { Project } from '../entities/Project';

export class ProjectController {
  private projectService: ProjectService;

  constructor() {
    this.projectService = new ProjectService();
  }

  private toResponseDto(project: Project): ProjectResponseDto {
    return {
      id: project.id,
      name: project.name,
      externalId: project.externalId,
      syncStatus: project.syncStatus,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt
    };
  }

  async getProjects(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const projects = await this.projectService.getProjects(userId);
      
      const response: ApiResponse<ProjectResponseDto[]> = {
        success: true,
        data: projects.map(p => this.toResponseDto(p))
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch projects'
      };
      res.status(500).json(response);
    }
  }

  async getProject(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { id } = req.params;
      
      const project = await this.projectService.getProject(id, userId);
      
      if (!project) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Project not found'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<ProjectResponseDto> = {
        success: true,
        data: this.toResponseDto(project)
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch project'
      };
      res.status(500).json(response);
    }
  }

  async createProject(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const dto: CreateProjectDto = req.body;

      if (!dto.name || dto.name.trim() === '') {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Project name is required'
        };
        res.status(400).json(response);
        return;
      }

      const project = await this.projectService.createProject(userId, dto);

      const response: ApiResponse<ProjectResponseDto> = {
        success: true,
        data: this.toResponseDto(project),
        message: 'Project created successfully'
      };
      res.status(201).json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create project'
      };
      res.status(500).json(response);
    }
  }

  async updateProject(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { id } = req.params;
      const dto: UpdateProjectDto = req.body;

      const project = await this.projectService.updateProject(id, userId, dto);

      if (!project) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Project not found'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<ProjectResponseDto> = {
        success: true,
        data: this.toResponseDto(project),
        message: 'Project updated successfully'
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update project'
      };
      res.status(500).json(response);
    }
  }

  async deleteProject(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { id } = req.params;

      const deleted = await this.projectService.deleteProject(id, userId);

      if (!deleted) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Project not found'
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<null> = {
        success: true,
        message: 'Project deleted successfully'
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete project'
      };
      res.status(500).json(response);
    }
  }
}
