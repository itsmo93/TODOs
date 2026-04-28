import { describe, it, expect } from 'vitest';
import { randomEmail, rawClient, registerAndLogin } from './helpers';

describe('Tasks', () => {
  // ───── Authentication required ─────

  it('GET /tasks unauthenticated returns 401', async () => {
    const http = rawClient();
    expect((await http.get('/tasks')).status).toBe(401);
  });

  it('GET /tasks/:id unauthenticated returns 401', async () => {
    const http = rawClient();
    expect((await http.get('/tasks/1')).status).toBe(401);
  });

  it('POST /tasks unauthenticated returns 401', async () => {
    const http = rawClient();
    expect((await http.post('/tasks', { title: 'Test' })).status).toBe(401);
  });

  it('PUT /tasks/:id unauthenticated returns 401', async () => {
    const http = rawClient();
    expect((await http.put('/tasks/1', { title: 'Test', status: 'Pending' })).status).toBe(401);
  });

  it('DELETE /tasks/:id unauthenticated returns 401', async () => {
    const http = rawClient();
    expect((await http.delete('/tasks/1')).status).toBe(401);
  });

  it('GET /tasks with invalid token returns 401', async () => {
    const http = rawClient('invalid.jwt.token');
    expect((await http.get('/tasks')).status).toBe(401);
  });

  // ───── Create Task ─────

  it('create task with minimal fields returns 201', async () => {
    const { apis } = await registerAndLogin();
    const task = await apis.tasks.create({ title: 'Minimal Task' });

    expect(task.id).toBeGreaterThan(0);
    expect(task.title).toBe('Minimal Task');
    expect(task.status).toBe('Pending');
    expect(task.description).toBeNull();
    expect(task.dueDate).toBeNull();
    expect(task.tags).toEqual([]);
  });

  it('create task with all fields returns 201', async () => {
    const { apis } = await registerAndLogin();
    const task = await apis.tasks.create({
      title: 'Full Task',
      description: 'A detailed description',
      dueDate: '2026-12-31',
      tags: ['urgent', 'work'],
    });

    expect(task.title).toBe('Full Task');
    expect(task.description).toBe('A detailed description');
    expect(task.status).toBe('Pending');
    expect(task.dueDate).toBe('2026-12-31');
    expect(task.tags).toEqual(['urgent', 'work']);
  });

  it('create task has timestamps', async () => {
    const { apis } = await registerAndLogin();
    const task = await apis.tasks.create({ title: 'Timestamp Task' });
    expect(task.createdAt).toBeTruthy();
    expect(task.updatedAt).toBeTruthy();
  });

  it('create task missing title returns 400', async () => {
    const { token } = await registerAndLogin();
    const http = rawClient(token);
    const res = await http.post('/tasks', { description: 'No title here' });
    expect(res.status).toBe(400);
  });

  it('create task empty title returns 400', async () => {
    const { token } = await registerAndLogin();
    const http = rawClient(token);
    const res = await http.post('/tasks', { title: '' });
    expect(res.status).toBe(400);
  });

  it('create task empty body returns 400', async () => {
    const { token } = await registerAndLogin();
    const http = rawClient(token);
    const res = await http.post('/tasks', {});
    expect(res.status).toBe(400);
  });

  // ───── Get Task by ID ─────

  it('get own task returns 200', async () => {
    const { apis } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'Get By Id', description: 'desc', tags: ['tag1'] });
    const fetched = await apis.tasks.get(created.id);

    expect(fetched.id).toBe(created.id);
    expect(fetched.title).toBe('Get By Id');
    expect(fetched.description).toBe('desc');
  });

  it('get non-existent task returns 404', async () => {
    const { token } = await registerAndLogin();
    const http = rawClient(token);
    const res = await http.get('/tasks/99999');
    expect(res.status).toBe(404);
    expect(res.data.message).toBe('Task not found');
  });

  it('get other user task returns 404', async () => {
    const userA = await registerAndLogin();
    const task = await userA.apis.tasks.create({ title: "A's task" });

    const userB = await registerAndLogin();
    const http = rawClient(userB.token);
    const res = await http.get(`/tasks/${task.id}`);
    expect(res.status).toBe(404);
  });

  // ───── Update Task ─────

  it('update all fields returns 200', async () => {
    const { apis } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'Original' });

    const updated = await apis.tasks.update(created.id, {
      title: 'Updated Title',
      description: 'Updated description',
      status: 'In Progress',
      dueDate: '2026-06-15',
      tags: ['updated', 'important'],
    });

    expect(updated.title).toBe('Updated Title');
    expect(updated.description).toBe('Updated description');
    expect(updated.status).toBe('In Progress');
    expect(updated.dueDate).toBe('2026-06-15');
    expect(updated.tags).toEqual(['updated', 'important']);
  });

  it('update status to Completed returns 200', async () => {
    const { apis } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'To Complete' });
    const updated = await apis.tasks.update(created.id, { title: 'To Complete', status: 'Completed' });
    expect(updated.status).toBe('Completed');
  });

  it('update non-existent task returns 404', async () => {
    const { token } = await registerAndLogin();
    const http = rawClient(token);
    const res = await http.put('/tasks/99999', { title: 'Nope', status: 'Pending' });
    expect(res.status).toBe(404);
  });

  it('update other user task returns 404', async () => {
    const userA = await registerAndLogin();
    const task = await userA.apis.tasks.create({ title: "A's Task" });

    const userB = await registerAndLogin();
    const http = rawClient(userB.token);
    const res = await http.put(`/tasks/${task.id}`, { title: 'Hacked', status: 'Completed' });
    expect(res.status).toBe(404);
  });

  it('update missing title returns 400', async () => {
    const { apis, token } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'Has Title' });
    const http = rawClient(token);
    const res = await http.put(`/tasks/${created.id}`, { status: 'Pending' });
    expect(res.status).toBe(400);
  });

  it('update missing status returns 400', async () => {
    const { apis, token } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'Has Title' });
    const http = rawClient(token);
    const res = await http.put(`/tasks/${created.id}`, { title: 'Updated' });
    expect(res.status).toBe(400);
  });

  it('update invalid status returns 400', async () => {
    const { apis, token } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'Task' });
    const http = rawClient(token);
    const res = await http.put(`/tasks/${created.id}`, { title: 'Task', status: 'InvalidStatus' });
    expect(res.status).toBe(400);
  });

  it('update clears optional fields', async () => {
    const { apis } = await registerAndLogin();
    const created = await apis.tasks.create({
      title: 'Full Task',
      description: 'Has desc',
      tags: ['tag1'],
      dueDate: '2026-12-31',
    });

    const updated = await apis.tasks.update(created.id, {
      title: 'Cleared Task',
      status: 'Pending',
      description: undefined,
      tags: undefined,
      dueDate: undefined,
    });

    expect(updated.title).toBe('Cleared Task');
    expect(updated.description).toBeNull();
    expect(updated.dueDate).toBeNull();
    expect(updated.tags).toEqual([]);
  });

  // ───── Delete Task ─────

  it('delete own task returns 204', async () => {
    const { apis, token } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'To Delete' });

    await apis.tasks.delete(created.id);

    const http = rawClient(token);
    const res = await http.get(`/tasks/${created.id}`);
    expect(res.status).toBe(404);
  });

  it('delete non-existent task returns 404', async () => {
    const { token } = await registerAndLogin();
    const http = rawClient(token);
    const res = await http.delete('/tasks/99999');
    expect(res.status).toBe(404);
  });

  it('delete other user task returns 404 and original still exists', async () => {
    const userA = await registerAndLogin();
    const task = await userA.apis.tasks.create({ title: "A's Task" });

    const userB = await registerAndLogin();
    const http = rawClient(userB.token);
    const res = await http.delete(`/tasks/${task.id}`);
    expect(res.status).toBe(404);

    // A's task still exists
    const fetched = await userA.apis.tasks.get(task.id);
    expect(fetched.title).toBe("A's Task");
  });

  it('delete already deleted returns 404', async () => {
    const { apis, token } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'Delete Twice' });
    await apis.tasks.delete(created.id);

    const http = rawClient(token);
    const res = await http.delete(`/tasks/${created.id}`);
    expect(res.status).toBe(404);
  });

  // ───── Pagination ─────

  it('default pagination returns paged response', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Paged Task' });

    const res = await apis.tasks.list({});
    expect(res.items).toBeDefined();
    expect(res.page).toBe(1);
    expect(res.pageSize).toBe(10);
    expect(res.totalCount).toBeGreaterThanOrEqual(1);
  });

  it('custom pageSize is respected', async () => {
    const { apis } = await registerAndLogin();
    for (let i = 1; i <= 3; i++) await apis.tasks.create({ title: `Task ${i}` });

    const res = await apis.tasks.list({ pageSize: 2 });
    expect(res.pageSize).toBe(2);
    expect(res.items.length).toBeLessThanOrEqual(2);
    expect(res.totalCount).toBeGreaterThanOrEqual(3);
  });

  it('second page returns different items', async () => {
    const { apis } = await registerAndLogin();
    for (let i = 1; i <= 3; i++) await apis.tasks.create({ title: `Page2 Task ${i}` });

    const page1 = await apis.tasks.list({ page: 1, pageSize: 2 });
    const page2 = await apis.tasks.list({ page: 2, pageSize: 2 });

    expect(page1.items.length).toBe(2);
    expect(page2.items.length).toBeGreaterThanOrEqual(1);
    expect(page1.items[0].id).not.toBe(page2.items[0].id);
  });

  it('beyond last page returns empty items', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Only Task' });

    const res = await apis.tasks.list({ page: 999, pageSize: 10 });
    expect(res.items.length).toBe(0);
  });

  // ───── User isolation ─────

  it('user A tasks not visible to user B', async () => {
    const userA = await registerAndLogin();
    await userA.apis.tasks.create({ title: 'User A Task' });

    const userB = await registerAndLogin();
    const res = await userB.apis.tasks.list({});
    expect(res.items.length).toBe(0);
  });

  // ───── Status filter ─────

  it('filter by status returns matching only', async () => {
    const { apis } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'Pending Task' });
    await apis.tasks.update(created.id, { title: 'Completed Task', status: 'Completed' });
    await apis.tasks.create({ title: 'Still Pending' });

    const res = await apis.tasks.list({ status: 'Pending' });
    for (const item of res.items) {
      expect(item.status).toBe('Pending');
    }
  });

  it('filter by invalid status returns 400', async () => {
    const { token } = await registerAndLogin();
    const http = rawClient(token);
    const res = await http.get('/tasks?status=InvalidStatus');
    expect(res.status).toBe(400);
    expect(res.data.message).toBe('Validation failed');
  });

  // ───── Search ─────

  it('search by title returns matching', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Buy groceries' });
    await apis.tasks.create({ title: 'Clean house' });

    const res = await apis.tasks.list({ search: 'groceries' });
    expect(res.items.length).toBeGreaterThanOrEqual(1);
    for (const item of res.items) {
      expect(item.title.toLowerCase()).toContain('groceries');
    }
  });

  it('search by description returns matching', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Task One', description: 'Contains the keyword unicorn' });
    await apis.tasks.create({ title: 'Task Two', description: 'Nothing special' });

    const res = await apis.tasks.list({ search: 'unicorn' });
    expect(res.items.length).toBe(1);
  });

  it('search is case insensitive', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'UPPERCASE TASK' });

    const res = await apis.tasks.list({ search: 'uppercase' });
    expect(res.items.length).toBeGreaterThanOrEqual(1);
  });

  it('search no match returns empty', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Normal Task' });

    const res = await apis.tasks.list({ search: 'zzzznonexistent' });
    expect(res.items.length).toBe(0);
  });

  // ───── Tag filter ─────

  it('filter by tag returns matching', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Tagged Task', tags: ['urgent', 'work'] });
    await apis.tasks.create({ title: 'Other Task', tags: ['personal'] });

    const res = await apis.tasks.list({ tag: 'urgent' });
    expect(res.items.length).toBeGreaterThanOrEqual(1);
    for (const item of res.items) {
      expect(item.tags).toContain('urgent');
    }
  });

  it('filter by non-existent tag returns empty', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Tagged Task', tags: ['work'] });

    const res = await apis.tasks.list({ tag: 'nonexistenttag' });
    expect(res.items.length).toBe(0);
  });

  // ───── Due date range filter ─────

  it('filter by due date range returns matching', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Due Soon', dueDate: '2026-06-15' });
    await apis.tasks.create({ title: 'Due Later', dueDate: '2026-12-31' });
    await apis.tasks.create({ title: 'No Due Date' });

    const res = await apis.tasks.list({ dueDateFrom: '2026-06-01', dueDateTo: '2026-06-30' });
    expect(res.items.length).toBe(1);
    expect(res.items[0].title).toBe('Due Soon');
  });

  it('filter by dueDateFrom returns on or after', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Early Task', dueDate: '2026-01-01' });
    await apis.tasks.create({ title: 'Late Task', dueDate: '2026-12-01' });

    const res = await apis.tasks.list({ dueDateFrom: '2026-06-01' });
    expect(res.items.length).toBe(1);
    expect(res.items[0].title).toBe('Late Task');
  });

  it('filter by dueDateTo returns on or before', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Early Task', dueDate: '2026-01-01' });
    await apis.tasks.create({ title: 'Late Task', dueDate: '2026-12-01' });

    const res = await apis.tasks.list({ dueDateTo: '2026-06-01' });
    expect(res.items.length).toBe(1);
    expect(res.items[0].title).toBe('Early Task');
  });

  // ───── Sorting ─────

  it('sort by createdAt ascending', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'First' });
    await apis.tasks.create({ title: 'Second' });

    const res = await apis.tasks.list({ sortBy: 'createdAt', sortDirection: 'asc' });
    expect(res.items.length).toBeGreaterThanOrEqual(2);
    expect(new Date(res.items[0].createdAt).getTime()).toBeLessThanOrEqual(new Date(res.items[1].createdAt).getTime());
  });

  it('sort by createdAt descending', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'First' });
    await apis.tasks.create({ title: 'Second' });

    const res = await apis.tasks.list({ sortBy: 'createdAt', sortDirection: 'desc' });
    expect(res.items.length).toBeGreaterThanOrEqual(2);
    expect(new Date(res.items[0].createdAt).getTime()).toBeGreaterThanOrEqual(new Date(res.items[1].createdAt).getTime());
  });

  it('sort by dueDate ascending', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Later', dueDate: '2026-12-31' });
    await apis.tasks.create({ title: 'Sooner', dueDate: '2026-01-01' });

    const res = await apis.tasks.list({ sortBy: 'dueDate', sortDirection: 'asc' });
    expect(res.items.length).toBeGreaterThanOrEqual(2);
    expect(res.items[0].dueDate).toBe('2026-01-01');
    expect(res.items[1].dueDate).toBe('2026-12-31');
  });

  it('sort by status ascending', async () => {
    const { apis } = await registerAndLogin();
    const created = await apis.tasks.create({ title: 'Task A' });
    await apis.tasks.update(created.id, { title: 'Task A', status: 'Completed' });
    await apis.tasks.create({ title: 'Task B' }); // Pending

    const res = await apis.tasks.list({ sortBy: 'status', sortDirection: 'asc' });
    expect(res.items.length).toBeGreaterThanOrEqual(2);
    expect(res.items[0].status.localeCompare(res.items[1].status)).toBeLessThanOrEqual(0);
  });

  it('default sort is createdAt descending', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Older Task' });
    await apis.tasks.create({ title: 'Newer Task' });

    const res = await apis.tasks.list({});
    expect(res.items.length).toBeGreaterThanOrEqual(2);
    expect(new Date(res.items[0].createdAt).getTime()).toBeGreaterThanOrEqual(new Date(res.items[1].createdAt).getTime());
  });

  // ───── Sort validation ─────

  it('invalid sortBy returns 400', async () => {
    const { token } = await registerAndLogin();
    const http = rawClient(token);
    const res = await http.get('/tasks?sortBy=invalidField');
    expect(res.status).toBe(400);
    expect(res.data.message).toBe('Validation failed');
    expect(res.data.errors.sortBy).toBeDefined();
  });

  it('invalid sortDirection returns 400', async () => {
    const { token } = await registerAndLogin();
    const http = rawClient(token);
    const res = await http.get('/tasks?sortDirection=invalid');
    expect(res.status).toBe(400);
    expect(res.data.message).toBe('Validation failed');
    expect(res.data.errors.sortDirection).toBeDefined();
  });

  // ───── Combined filters ─────

  it('combined status and search filter', async () => {
    const { apis } = await registerAndLogin();
    await apis.tasks.create({ title: 'Buy milk' });
    const bread = await apis.tasks.create({ title: 'Buy bread' });
    await apis.tasks.update(bread.id, { title: 'Buy bread', status: 'Completed' });
    await apis.tasks.create({ title: 'Clean house' });

    const res = await apis.tasks.list({ status: 'Pending', search: 'buy' });
    expect(res.items.length).toBe(1);
    expect(res.items[0].title).toBe('Buy milk');
  });

  // ───── Empty state ─────

  it('no tasks returns empty list', async () => {
    const { apis } = await registerAndLogin();
    const res = await apis.tasks.list({});
    expect(res.items.length).toBe(0);
    expect(res.totalCount).toBe(0);
    expect(res.page).toBe(1);
  });

  // ───── Full lifecycle ─────

  it('create → read → update → verify → delete → verify', async () => {
    const { apis, token } = await registerAndLogin();

    // Create
    const created = await apis.tasks.create({
      title: 'Lifecycle Task',
      description: 'Test full lifecycle',
      tags: ['test'],
    });
    expect(created.id).toBeGreaterThan(0);

    // Read
    const fetched = await apis.tasks.get(created.id);
    expect(fetched.title).toBe('Lifecycle Task');

    // Update
    const updated = await apis.tasks.update(created.id, {
      title: 'Updated Lifecycle Task',
      description: 'Updated description',
      status: 'In Progress',
      tags: ['test', 'updated'],
    });
    expect(updated.title).toBe('Updated Lifecycle Task');
    expect(updated.status).toBe('In Progress');

    // Verify update persisted
    const refetched = await apis.tasks.get(created.id);
    expect(refetched.title).toBe('Updated Lifecycle Task');
    expect(refetched.status).toBe('In Progress');

    // Delete
    await apis.tasks.delete(created.id);

    // Verify deleted
    const http = rawClient(token);
    const res = await http.get(`/tasks/${created.id}`);
    expect(res.status).toBe(404);
  });
});
