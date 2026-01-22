import axios, { AxiosInstance, AxiosError } from 'axios';
import { appConfig } from '../config';
import {
  TodoistProject,
  TodoistTask,
  CreateTodoistProject,
  UpdateTodoistProject,
  CreateTodoistTask,
  UpdateTodoistTask
} from '../types/todoist';

export class TodoistClient {
  private client: AxiosInstance;

  constructor(token: string) {
    this.client = axios.create({
      baseURL: appConfig.todoist.apiUrl,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
  }

  // Projects
  async getProjects(): Promise<TodoistProject[]> {
    const response = await this.client.get<{ results: TodoistProject[] }>('/projects');
    return response.data.results || [];
  }

  async getProject(id: string): Promise<TodoistProject> {
    const response = await this.client.get<TodoistProject>(`/projects/${id}`);
    return response.data;
  }

  async createProject(data: CreateTodoistProject): Promise<TodoistProject> {
    const response = await this.client.post<TodoistProject>('/projects', data);
    return response.data;
  }

  async updateProject(id: string, data: UpdateTodoistProject): Promise<TodoistProject> {
    const response = await this.client.post<TodoistProject>(`/projects/${id}`, data);
    return response.data;
  }

  async deleteProject(id: string): Promise<void> {
    await this.client.delete(`/projects/${id}`);
  }

  // Tasks
  async getTasks(projectId?: string): Promise<TodoistTask[]> {
    const params = projectId ? { project_id: projectId } : {};
    const response = await this.client.get<{ results: TodoistTask[] }>('/tasks', { params });
    return response.data.results || [];
  }

  async getTask(id: string): Promise<TodoistTask> {
    const response = await this.client.get<TodoistTask>(`/tasks/${id}`);
    return response.data;
  }

  async createTask(data: CreateTodoistTask): Promise<TodoistTask> {
    const response = await this.client.post<TodoistTask>('/tasks', data);
    return response.data;
  }

  async updateTask(id: string, data: UpdateTodoistTask): Promise<TodoistTask> {
    const response = await this.client.post<TodoistTask>(`/tasks/${id}`, data);
    return response.data;
  }

  async closeTask(id: string): Promise<void> {
    await this.client.post(`/tasks/${id}/close`);
  }

  async reopenTask(id: string): Promise<void> {
    await this.client.post(`/tasks/${id}/reopen`);
  }

  async deleteTask(id: string): Promise<void> {
    await this.client.delete(`/tasks/${id}`);
  }
}
