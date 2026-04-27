import type { CreateTaskRequest, PagedResponse, TaskListParams, TaskResponse, UpdateTaskRequest } from '../types';
import apiClient from './client';

export async function getTasks(params: TaskListParams): Promise<PagedResponse<TaskResponse>> {
  const response = await apiClient.get<PagedResponse<TaskResponse>>('/tasks', { params });
  return response.data;
}

export async function getTask(id: number): Promise<TaskResponse> {
  const response = await apiClient.get<TaskResponse>(`/tasks/${id}`);
  return response.data;
}

export async function createTask(data: CreateTaskRequest): Promise<TaskResponse> {
  const response = await apiClient.post<TaskResponse>('/tasks', data);
  return response.data;
}

export async function updateTask(id: number, data: UpdateTaskRequest): Promise<TaskResponse> {
  const response = await apiClient.put<TaskResponse>(`/tasks/${id}`, data);
  return response.data;
}

export async function deleteTask(id: number): Promise<void> {
  await apiClient.delete(`/tasks/${id}`);
}
