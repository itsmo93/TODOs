import { describe, it, expect } from 'vitest';
import { randomEmail, rawClient, registerAndLogin, createClient, createApis } from './helpers';

describe('Auth', () => {
  // ───── Register: success ─────

  it('register returns 201 with token and email', async () => {
    const email = randomEmail();
    const http = rawClient();
    const res = await http.post('/auth/register', { email, password: 'Password123!' });

    expect(res.status).toBe(201);
    expect(res.data.token).toBeTruthy();
    expect(res.data.email).toBe(email);
  });

  it('register token can be used for authenticated endpoints', async () => {
    const { http } = await registerAndLogin();
    const res = await http.get('/tasks');
    expect(res.status).toBe(200);
  });

  // ───── Register: validation failures ─────

  it('register duplicate email returns 409', async () => {
    const email = randomEmail();
    const http = rawClient();
    await http.post('/auth/register', { email, password: 'Password123!' });
    const res = await http.post('/auth/register', { email, password: 'Password123!' });

    expect(res.status).toBe(409);
    expect(res.data.message).toBe('Email already registered');
  });

  it('register invalid email format returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/register', { email: 'not-an-email', password: 'Password123!' });
    expect(res.status).toBe(400);
  });

  it('register short password returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/register', { email: randomEmail(), password: 'Ab1!' });
    expect(res.status).toBe(400);
  });

  it('register missing email returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/register', { password: 'Password123!' });
    expect(res.status).toBe(400);
  });

  it('register missing password returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/register', { email: randomEmail() });
    expect(res.status).toBe(400);
  });

  it('register empty body returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/register', {});
    expect(res.status).toBe(400);
  });

  it('register empty email returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/register', { email: '', password: 'Password123!' });
    expect(res.status).toBe(400);
  });

  it('register empty password returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/register', { email: randomEmail(), password: '' });
    expect(res.status).toBe(400);
  });

  // ───── Login: success ─────

  it('login valid credentials returns 200 with token and email', async () => {
    const email = randomEmail();
    const http = rawClient();
    await http.post('/auth/register', { email, password: 'Password123!' });

    const res = await http.post('/auth/login', { email, password: 'Password123!' });
    expect(res.status).toBe(200);
    expect(res.data.token).toBeTruthy();
    expect(res.data.email).toBe(email);
  });

  it('login token can be used for authenticated endpoints', async () => {
    const email = randomEmail();
    const http = rawClient();
    await http.post('/auth/register', { email, password: 'Password123!' });
    const loginRes = await http.post('/auth/login', { email, password: 'Password123!' });

    http.defaults.headers.common['Authorization'] = `Bearer ${loginRes.data.token}`;
    const tasksRes = await http.get('/tasks');
    expect(tasksRes.status).toBe(200);
  });

  // ───── Login: failures ─────

  it('login wrong password returns 401', async () => {
    const email = randomEmail();
    const http = rawClient();
    await http.post('/auth/register', { email, password: 'Password123!' });

    const res = await http.post('/auth/login', { email, password: 'WrongPassword!' });
    expect(res.status).toBe(401);
    expect(res.data.message).toBe('Invalid email or password');
  });

  it('login non-existent user returns 401', async () => {
    const http = rawClient();
    const res = await http.post('/auth/login', { email: 'nonexistent@test.com', password: 'Password123!' });
    expect(res.status).toBe(401);
    expect(res.data.message).toBe('Invalid email or password');
  });

  it('login missing email returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/login', { password: 'Password123!' });
    expect(res.status).toBe(400);
  });

  it('login missing password returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/login', { email: randomEmail() });
    expect(res.status).toBe(400);
  });

  it('login empty body returns 400', async () => {
    const http = rawClient();
    const res = await http.post('/auth/login', {});
    expect(res.status).toBe(400);
  });
});
