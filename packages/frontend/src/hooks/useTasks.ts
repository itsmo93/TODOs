import { useQuery } from '@tanstack/react-query';
import { tasksApi } from '../api/client';
import type { TaskListParams } from '@todos/sdk';

export function useTasks(params: TaskListParams) {
  return useQuery({
    queryKey: ['tasks', params],
    queryFn: () => tasksApi.list(params),
    retry: 1,
  });
}

export function useTask(id: number) {
  return useQuery({
    queryKey: ['tasks', id],
    queryFn: () => tasksApi.get(id),
    retry: 1,
  });
}
