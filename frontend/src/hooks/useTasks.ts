import { useQuery } from '@tanstack/react-query';
import { getTasks, getTask } from '../api/tasks';
import type { TaskListParams } from '../types';

export function useTasks(params: TaskListParams) {
  return useQuery({
    queryKey: ['tasks', params],
    queryFn: () => getTasks(params),
    retry: 1,
  });
}

export function useTask(id: number) {
  return useQuery({
    queryKey: ['tasks', id],
    queryFn: () => getTask(id),
    retry: 1,
  });
}
