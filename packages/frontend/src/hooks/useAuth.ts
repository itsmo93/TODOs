import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { login as loginApi, register as registerApi } from '../api/auth';
import { useAuthContext } from '../context/useAuthContext';
import type { LoginRequest, RegisterRequest } from '../types';

export function useLogin() {
  const auth = useAuthContext();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data: LoginRequest) => loginApi(data),
    onSuccess: (response) => {
      auth.login(response.token);
      navigate('/');
    },
  });
}

export function useRegister() {
  const auth = useAuthContext();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data: RegisterRequest) => registerApi(data),
    onSuccess: (response) => {
      auth.login(response.token);
      navigate('/');
    },
  });
}

export function useLogout() {
  const auth = useAuthContext();
  const navigate = useNavigate();

  return () => {
    auth.logout();
    navigate('/login');
  };
}
