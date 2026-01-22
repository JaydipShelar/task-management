import { Request, Response } from 'express';
import { UserService } from '../services/UserService';
import { ApiResponse, UserDto, ConnectTodoistDto } from '../types/dto';

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Email and password are required'
        };
        res.status(400).json(response);
        return;
      }

      const existingUser = await this.userService.findByEmail(email);
      if (existingUser) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Email already registered'
        };
        res.status(409).json(response);
        return;
      }

      const user = await this.userService.createUser(email, password);

      const response: ApiResponse<UserDto> = {
        success: true,
        data: {
          id: user.id,
          email: user.email,
          todoistToken: null,
          createdAt: user.createdAt
        },
        message: 'User registered successfully'
      };
      res.status(201).json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Registration failed'
      };
      res.status(500).json(response);
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Email and password are required'
        };
        res.status(400).json(response);
        return;
      }

      const user = await this.userService.findByEmail(email);
      if (!user) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Invalid credentials'
        };
        res.status(401).json(response);
        return;
      }

      const isValid = await this.userService.validatePassword(user, password);
      if (!isValid) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Invalid credentials'
        };
        res.status(401).json(response);
        return;
      }

      // For simplicity, return user ID as token (in production, use JWT)
      const response: ApiResponse<{ userId: string; token: string }> = {
        success: true,
        data: {
          userId: user.id,
          token: user.id // Simplified auth - use JWT in production
        },
        message: 'Login successful'
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Login failed'
      };
      res.status(500).json(response);
    }
  }

  async connectTodoist(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const dto: ConnectTodoistDto = req.body;

      if (!dto.todoistToken) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Todoist token is required'
        };
        res.status(400).json(response);
        return;
      }

      const syncResult = await this.userService.connectTodoist(userId, dto.todoistToken);

      const response: ApiResponse<{ projects: number; tasks: number }> = {
        success: true,
        data: syncResult,
        message: `Todoist connected. Synced ${syncResult.projects} projects and ${syncResult.tasks} tasks.`
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect Todoist'
      };
      res.status(500).json(response);
    }
  }

  async disconnectTodoist(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      await this.userService.disconnectTodoist(userId);

      const response: ApiResponse<null> = {
        success: true,
        message: 'Todoist disconnected successfully'
      };
      res.json(response);
    } catch (error) {
      const response: ApiResponse<null> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disconnect Todoist'
      };
      res.status(500).json(response);
    }
  }
}
