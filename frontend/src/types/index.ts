export interface AuthResponse {
  token: string;
  email: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TaskResponse {
  id: number;
  title: string;
  description: string | null;
  status: string;
  dueDate: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  dueDate?: string;
  tags?: string[];
}

export interface UpdateTaskRequest {
  title: string;
  description?: string;
  status: string;
  dueDate?: string;
  tags?: string[];
}

export interface TaskListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  sortBy?: string;
  sortDirection?: string;
  search?: string;
  tag?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface ErrorResponse {
  statusCode: number;
  message: string;
  errors: Record<string, string[]> | null;
}
