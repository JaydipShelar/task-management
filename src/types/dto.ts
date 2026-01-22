import { SyncStatus } from './enums';

export interface CreateProjectDto {
  name: string;
}

export interface UpdateProjectDto {
  name?: string;
}

export interface ProjectResponseDto {
  id: string;
  name: string;
  externalId: string | null;
  syncStatus: SyncStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTaskDto {
  title: string;
  description?: string;
  projectId?: string;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  isCompleted?: boolean;
  projectId?: string;
}

export interface TaskResponseDto {
  id: string;
  title: string;
  description: string | null;
  isCompleted: boolean;
  projectId: string | null;
  externalId: string | null;
  syncStatus: SyncStatus;
  lastSyncedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserDto {
  id: string;
  email: string;
  todoistToken: string | null;
  createdAt: Date;
}

export interface ConnectTodoistDto {
  todoistToken: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
