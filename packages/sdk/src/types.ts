// Re-export generated request types from OpenAPI spec
export type { components } from './generated/schema.js';

// Request types (derived from OpenAPI-generated schema)
export type RegisterRequest = import('./generated/schema.js').components['schemas']['RegisterRequest'];
export type LoginRequest = import('./generated/schema.js').components['schemas']['LoginRequest'];
export type CreateTaskRequest = import('./generated/schema.js').components['schemas']['CreateTaskRequest'];
export type UpdateTaskRequest = import('./generated/schema.js').components['schemas']['UpdateTaskRequest'];

// Response types (match actual API responses)
export interface AuthResponse {
  token: string;
  email: string;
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

// Query params for task listing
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
