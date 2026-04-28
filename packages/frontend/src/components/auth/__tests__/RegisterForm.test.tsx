import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../../../context/AuthContext';
import RegisterForm from '../RegisterForm';
import { describe, it, expect, vi } from 'vitest';

vi.mock('../../../api/client', () => ({
  tasksApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  authApi: { login: vi.fn(), register: vi.fn() },
  default: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
}));

function renderRegisterForm() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <RegisterForm />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('RegisterForm', () => {
  it('renders email and password fields with a submit button', () => {
    renderRegisterForm();

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /register/i })).toBeInTheDocument();
  });

  it('shows a link to the login page', () => {
    renderRegisterForm();

    const link = screen.getByRole('link', { name: /log in/i });
    expect(link).toHaveAttribute('href', '/login');
  });

  it('has required attributes on email and password inputs', () => {
    renderRegisterForm();

    expect(screen.getByLabelText(/email/i)).toBeRequired();
    expect(screen.getByLabelText(/password/i)).toBeRequired();
  });

  it('displays the heading "Create Account"', () => {
    renderRegisterForm();

    expect(screen.getByRole('heading', { name: /create account/i })).toBeInTheDocument();
  });

  it('shows validation error for invalid email', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    await user.type(screen.getByLabelText(/email/i), 'bademail');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    // Use fireEvent.submit to bypass native HTML5 email validation in jsdom
    fireEvent.submit(screen.getByRole('button', { name: /register/i }));

    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
  });

  it('shows validation error for short password', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    await user.type(screen.getByLabelText(/email/i), 'user@example.com');
    await user.type(screen.getByLabelText(/password/i), 'short');
    await user.click(screen.getByRole('button', { name: /register/i }));

    expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
  });

  it('shows both validation errors when email and password are invalid', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    await user.type(screen.getByLabelText(/email/i), 'bademail');
    await user.type(screen.getByLabelText(/password/i), 'short');
    fireEvent.submit(screen.getByRole('button', { name: /register/i }));

    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
  });

  it('sets aria-invalid on email field when there is an email error', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    await user.type(screen.getByLabelText(/email/i), 'bademail');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    fireEvent.submit(screen.getByRole('button', { name: /register/i }));

    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('sets aria-invalid on password field when there is a password error', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    await user.type(screen.getByLabelText(/email/i), 'user@example.com');
    await user.type(screen.getByLabelText(/password/i), 'short');
    await user.click(screen.getByRole('button', { name: /register/i }));

    expect(screen.getByLabelText(/password/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('does not show validation errors when inputs are valid before submit', () => {
    renderRegisterForm();

    expect(screen.queryByText(/please enter a valid email/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/password must be at least/i)).not.toBeInTheDocument();
  });
});
