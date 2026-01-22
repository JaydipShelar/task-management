export interface TodoistProject {
  id: string;
  name: string;
}

export interface TodoistTask {
  id: string;
  project_id: string;
  content: string;
  description: string;
  is_completed: boolean;
  created_at: string;
}

export interface CreateTodoistProject {
  name: string;
}

export interface UpdateTodoistProject {
  name?: string;
}

export interface CreateTodoistTask {
  content: string;
  description?: string;
  project_id?: string;
}

export interface UpdateTodoistTask {
  content?: string;
  description?: string;
}
