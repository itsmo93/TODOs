import axios, { type AxiosInstance } from 'axios';
import { createAuthApi, createTasksApi } from '@todos/sdk';

const BASE_URL = process.env.API_URL ?? 'http://localhost:5079/api';

let counter = 0;

export function randomEmail(): string {
  return `test_${Date.now()}_${counter++}@test.com`;
}

export function createClient(): AxiosInstance {
  return axios.create({ baseURL: BASE_URL });
}

export function createApis(http: AxiosInstance) {
  return {
    auth: createAuthApi(http),
    tasks: createTasksApi(http),
  };
}

export async function registerAndLogin(email?: string) {
  const http = createClient();
  const apis = createApis(http);
  const e = email ?? randomEmail();
  const res = await apis.auth.register({ email: e, password: 'Password123!' });
  http.defaults.headers.common['Authorization'] = `Bearer ${res.token}`;
  return { http, apis, token: res.token, email: e };
}

/** Raw POST/PUT/GET/DELETE for tests that need to send malformed data */
export function rawClient(token?: string): AxiosInstance {
  const http = createClient();
  if (token) {
    http.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }
  // Don't throw on non-2xx so tests can assert status codes
  http.defaults.validateStatus = () => true;
  return http;
}
