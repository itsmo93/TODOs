import type { AxiosInstance } from 'axios';
import type {
  AuthResponse,
  CreateTaskRequest,
  LoginRequest,
  PagedResponse,
  RegisterRequest,
  TaskListParams,
  TaskResponse,
  UpdateTaskRequest,
} from './types.js';

export function createAuthApi(http: AxiosInstance) {
  return {
    async register(data: RegisterRequest): Promise<AuthResponse> {
      const res = await http.post<AuthResponse>('/auth/register', data);
      return res.data;
    },
    async login(data: LoginRequest): Promise<AuthResponse> {
      const res = await http.post<AuthResponse>('/auth/login', data);
      return res.data;
    },
  };
}

export function createTasksApi(http: AxiosInstance) {
  return {
    async list(params: TaskListParams): Promise<PagedResponse<TaskResponse>> {
      const res = await http.get<PagedResponse<TaskResponse>>('/tasks', { params });
      return res.data;
    },
    async get(id: number): Promise<TaskResponse> {
      const res = await http.get<TaskResponse>(`/tasks/${id}`);
      return res.data;
    },
    async create(data: CreateTaskRequest): Promise<TaskResponse> {
      const res = await http.post<TaskResponse>('/tasks', data);
      return res.data;
    },
    async update(id: number, data: UpdateTaskRequest): Promise<TaskResponse> {
      const res = await http.put<TaskResponse>(`/tasks/${id}`, data);
      return res.data;
    },
    async delete(id: number): Promise<void> {
      await http.delete(`/tasks/${id}`);
    },
  };
}
