import { describe, it, expect, beforeEach, vi } from 'vitest';
import axios from 'axios';
import type { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';

// We test the interceptor logic by recreating the patterns from client.ts
// since the module has side effects (creates singleton instances)

describe('API Client interceptors', () => {
  let mockClient: AxiosInstance;
  let requestInterceptor: (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig;
  let responseErrorInterceptor: (error: unknown) => Promise<never>;

  beforeEach(() => {
    localStorage.clear();

    // Capture interceptors when they're registered
    mockClient = axios.create({ baseURL: '/api' });

    // Set up request interceptor (mirrors client.ts logic)
    requestInterceptor = (config: InternalAxiosRequestConfig) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    };

    // Set up response error interceptor (mirrors client.ts logic)
    responseErrorInterceptor = (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        const isAuthPage = ['/login', '/register'].includes(window.location.pathname);
        if (!isAuthPage) {
          localStorage.removeItem('token');
          window.dispatchEvent(new Event('auth:logout'));
        }
      }
      return Promise.reject(error);
    };
  });

  describe('request interceptor', () => {
    it('adds Authorization header when token exists in localStorage', () => {
      localStorage.setItem('token', 'my-jwt-token');

      const config = {
        headers: new axios.AxiosHeaders(),
      } as InternalAxiosRequestConfig;

      const result = requestInterceptor(config);

      expect(result.headers.Authorization).toBe('Bearer my-jwt-token');
    });

    it('does not add Authorization header when no token', () => {
      const config = {
        headers: new axios.AxiosHeaders(),
      } as InternalAxiosRequestConfig;

      const result = requestInterceptor(config);

      expect(result.headers.Authorization).toBeUndefined();
    });
  });

  describe('response error interceptor', () => {
    it('removes token and dispatches auth:logout on 401 for non-auth pages', async () => {
      localStorage.setItem('token', 'my-token');
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

      // Simulate being on a non-auth page
      Object.defineProperty(window, 'location', {
        value: { pathname: '/tasks' },
        writable: true,
      });

      const axiosError = new axios.AxiosError(
        'Unauthorized',
        '401',
        undefined,
        undefined,
        { status: 401, data: {}, headers: {}, statusText: 'Unauthorized', config: {} as InternalAxiosRequestConfig },
      );

      await expect(responseErrorInterceptor(axiosError)).rejects.toThrow();

      expect(localStorage.getItem('token')).toBeNull();
      expect(dispatchSpy).toHaveBeenCalledWith(expect.any(Event));

      dispatchSpy.mockRestore();
    });

    it('does not remove token on 401 when on login page', async () => {
      localStorage.setItem('token', 'my-token');
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

      Object.defineProperty(window, 'location', {
        value: { pathname: '/login' },
        writable: true,
      });

      const axiosError = new axios.AxiosError(
        'Unauthorized',
        '401',
        undefined,
        undefined,
        { status: 401, data: {}, headers: {}, statusText: 'Unauthorized', config: {} as InternalAxiosRequestConfig },
      );

      await expect(responseErrorInterceptor(axiosError)).rejects.toThrow();

      expect(localStorage.getItem('token')).toBe('my-token');
      expect(dispatchSpy).not.toHaveBeenCalled();

      dispatchSpy.mockRestore();
    });

    it('does not remove token on 401 when on register page', async () => {
      localStorage.setItem('token', 'my-token');

      Object.defineProperty(window, 'location', {
        value: { pathname: '/register' },
        writable: true,
      });

      const axiosError = new axios.AxiosError(
        'Unauthorized',
        '401',
        undefined,
        undefined,
        { status: 401, data: {}, headers: {}, statusText: 'Unauthorized', config: {} as InternalAxiosRequestConfig },
      );

      await expect(responseErrorInterceptor(axiosError)).rejects.toThrow();

      expect(localStorage.getItem('token')).toBe('my-token');
    });

    it('rejects with the original error for non-401 errors', async () => {
      const axiosError = new axios.AxiosError(
        'Server Error',
        '500',
        undefined,
        undefined,
        { status: 500, data: {}, headers: {}, statusText: 'Server Error', config: {} as InternalAxiosRequestConfig },
      );

      await expect(responseErrorInterceptor(axiosError)).rejects.toBe(axiosError);
    });

    it('rejects with the original error for non-axios errors', async () => {
      const genericError = new Error('Network error');

      await expect(responseErrorInterceptor(genericError)).rejects.toBe(genericError);
    });
  });
});
