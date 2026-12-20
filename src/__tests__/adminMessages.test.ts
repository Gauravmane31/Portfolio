import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mockRevalidatePath = vi.fn();
vi.mock('next/cache', () => ({
  revalidatePath: (path: string) => mockRevalidatePath(path),
}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock('next/headers', () => ({
  headers: () => ({ get: () => null }),
  cookies: () => ({ getAll: () => [], set: vi.fn() }),
}));

const mockAdminClientRef: { current: unknown } = { current: null };
const mockAuthClientRef: { current: unknown } = { current: null };

vi.mock('@/lib/supabase/admin', () => ({
  getAdminClient: () => mockAdminClientRef.current,
}));
vi.mock('@supabase/ssr', () => ({
  createServerClient: () => mockAuthClientRef.current,
}));

import { deleteMessage, updateMessageStatus } from '@/app/actions/admin';
import { isValidUuid } from '@/lib/validation';

const SYNTHETIC_ID = '11111111-1111-4111-8111-111111111111';
const EXISTING_READ_AT = '2026-12-19T10:00:00.000Z';

function makeForm(entries: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

function setAuthUser(user: Record<string, unknown> | null, error: unknown = null) {
  mockAuthClientRef.current = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user }, error }),
    },
  };
}

function setValidAdmin() {
  setAuthUser({
    id: 'admin-user-id',
    email: 'admin@portfolio.dev',
    email_confirmed_at: '2026-01-01T00:00:00.000Z',
    is_anonymous: false,
    app_metadata: { role: 'admin' },
  });
}

function createMockDb({
  existing = { id: SYNTHETIC_ID, status: 'new', read_at: null as string | null } as Record<
    string,
    unknown
  > | null,
  lookupError = null as { code?: string; message: string } | null,
  updateData = [{ id: SYNTHETIC_ID, status: 'read', read_at: '2026-12-20T06:00:00.000Z' }] as
    | Array<Record<string, unknown>>
    | null,
  updateError = null as { code?: string; message: string } | null,
  deleteData = [{ id: SYNTHETIC_ID }] as Array<Record<string, unknown>> | null,
  deleteError = null as { code?: string; message: string } | null,
} = {}) {
  const lookupMaybeSingle = vi.fn().mockResolvedValue({ data: existing, error: lookupError });
  const updateSelect = vi.fn().mockResolvedValue({ data: updateData, error: updateError });
  const updateEq = vi.fn().mockReturnValue({ select: updateSelect });
  const updateFn = vi.fn().mockReturnValue({ eq: updateEq });

  const deleteSelect = vi.fn().mockResolvedValue({ data: deleteData, error: deleteError });
  const deleteEq = vi.fn().mockReturnValue({ select: deleteSelect });
  const deleteFn = vi.fn().mockReturnValue({ eq: deleteEq });

  const selectEq = vi.fn().mockReturnValue({ maybeSingle: lookupMaybeSingle });
  const selectFn = vi.fn().mockReturnValue({ eq: selectEq });

  const fromFn = vi.fn().mockReturnValue({
    select: selectFn,
    update: updateFn,
    delete: deleteFn,
  });

  return {
    db: { from: fromFn },
    spies: { fromFn, selectFn, selectEq, lookupMaybeSingle, updateFn, updateEq, updateSelect, deleteFn, deleteEq, deleteSelect },
  };
}

describe('Admin contact message Server Actions', () => {
  beforeEach(() => {
    mockRevalidatePath.mockClear();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://proj.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-test-key');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    setValidAdmin();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    mockAdminClientRef.current = null;
    mockAuthClientRef.current = null;
  });

  it('validates UUID format strictly', () => {
    expect(isValidUuid(SYNTHETIC_ID)).toBe(true);
    expect(isValidUuid('11111111-1111-4111-8111-111111111111'.toUpperCase())).toBe(true);
    expect(isValidUuid('not-a-uuid')).toBe(false);
    expect(isValidUuid('')).toBe(false);
    expect(isValidUuid('12345')).toBe(false);
    expect(isValidUuid(null)).toBe(false);
  });

  it('marks a new message as read and sets read_at', async () => {
    const { db, spies } = createMockDb({
      existing: { id: SYNTHETIC_ID, status: 'new', read_at: null },
      updateData: [{ id: SYNTHETIC_ID, status: 'read', read_at: '2026-12-20T06:30:00.000Z' }],
    });
    mockAdminClientRef.current = db;

    const res = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'read' }));
    expect(res).toMatchObject({
      ok: true,
      id: SYNTHETIC_ID,
      status: 'read',
      message: 'Message marked as read.',
    });
    expect(spies.updateFn).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'read', read_at: expect.any(String) }),
    );
    expect(spies.updateEq).toHaveBeenCalledWith('id', SYNTHETIC_ID);
    expect(mockRevalidatePath).toHaveBeenCalledWith('/admin');
  });

  it('marks a message as replied and preserves existing read_at', async () => {
    const { db, spies } = createMockDb({
      existing: { id: SYNTHETIC_ID, status: 'read', read_at: EXISTING_READ_AT },
      updateData: [{ id: SYNTHETIC_ID, status: 'replied', read_at: EXISTING_READ_AT }],
    });
    mockAdminClientRef.current = db;

    const res = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'replied' }));
    expect(res).toEqual({
      ok: true,
      id: SYNTHETIC_ID,
      status: 'replied',
      read_at: EXISTING_READ_AT,
      message: 'Message marked as replied.',
    });
    expect(spies.updateFn).toHaveBeenCalledWith({ status: 'replied' });
    expect(mockRevalidatePath).toHaveBeenCalledWith('/admin');
  });

  it('archives a message without overwriting read_at', async () => {
    const { db, spies } = createMockDb({
      existing: { id: SYNTHETIC_ID, status: 'replied', read_at: EXISTING_READ_AT },
      updateData: [{ id: SYNTHETIC_ID, status: 'archived', read_at: EXISTING_READ_AT }],
    });
    mockAdminClientRef.current = db;

    const res = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'archived' }));
    expect(res).toEqual({
      ok: true,
      id: SYNTHETIC_ID,
      status: 'archived',
      read_at: EXISTING_READ_AT,
      message: 'Message archived.',
    });
    expect(spies.updateFn).toHaveBeenCalledWith({ status: 'archived' });
    expect(mockRevalidatePath).toHaveBeenCalledWith('/admin');
  });

  it('clears read_at when marking a message as new', async () => {
    const { db, spies } = createMockDb({
      existing: { id: SYNTHETIC_ID, status: 'archived', read_at: EXISTING_READ_AT },
      updateData: [{ id: SYNTHETIC_ID, status: 'new', read_at: null }],
    });
    mockAdminClientRef.current = db;

    const res = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'new' }));
    expect(res).toEqual({
      ok: true,
      id: SYNTHETIC_ID,
      status: 'new',
      read_at: null,
      message: 'Message marked as new.',
    });
    expect(spies.updateFn).toHaveBeenCalledWith({ status: 'new', read_at: null });
  });

  it('deletes only the selected synthetic message record', async () => {
    const { db, spies } = createMockDb({ deleteData: [{ id: SYNTHETIC_ID }] });
    mockAdminClientRef.current = db;

    const res = await deleteMessage(makeForm({ id: SYNTHETIC_ID }));
    expect(res).toEqual({
      ok: true,
      id: SYNTHETIC_ID,
      message: 'Message deleted.',
    });
    expect(spies.fromFn).toHaveBeenCalledWith('contact_messages');
    expect(spies.deleteEq).toHaveBeenCalledWith('id', SYNTHETIC_ID);
    expect(spies.deleteSelect).toHaveBeenCalledWith('id');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/admin');
  });

  it('rejects invalid status values without touching the database', async () => {
    const { db, spies } = createMockDb();
    mockAdminClientRef.current = db;

    for (const status of ['deleted', 'pending', '', 'READ']) {
      const res = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status }));
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.code).toBe('invalid_input');
    }
    expect(spies.fromFn).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it('rejects invalid message IDs without touching the database', async () => {
    const { db, spies } = createMockDb();
    mockAdminClientRef.current = db;

    for (const badId of ['', 'not-a-uuid', "1111' OR '1'='1", '1234']) {
      const upd = await updateMessageStatus(makeForm({ id: badId, status: 'read' }));
      expect(upd.ok).toBe(false);
      if (!upd.ok) expect(upd.code).toBe('invalid_input');

      const del = await deleteMessage(makeForm({ id: badId }));
      expect(del.ok).toBe(false);
      if (!del.ok) expect(del.code).toBe('invalid_input');
    }
    expect(spies.fromFn).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it('rejects unauthenticated requests', async () => {
    setAuthUser(null, { message: 'session missing' });
    const { db, spies } = createMockDb();
    mockAdminClientRef.current = db;

    const upd = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'read' }));
    expect(upd.ok).toBe(false);
    if (!upd.ok) expect(upd.code).toBe('unauthorized');

    const del = await deleteMessage(makeForm({ id: SYNTHETIC_ID }));
    expect(del.ok).toBe(false);
    if (!del.ok) expect(del.code).toBe('unauthorized');

    expect(spies.fromFn).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it('rejects non-admin, unconfirmed, and anonymous users', async () => {
    const { db, spies } = createMockDb();
    mockAdminClientRef.current = db;

    const unauthorizedUsers = [
      { email: 'user@example.com', email_confirmed_at: '2026-01-01', app_metadata: {} },
      { email: 'admin@portfolio.dev', email_confirmed_at: null, app_metadata: { role: 'admin' } },
      {
        email: 'admin@portfolio.dev',
        is_anonymous: true,
        email_confirmed_at: '2026-01-01',
        app_metadata: { role: 'admin' },
      },
    ];

    for (const user of unauthorizedUsers) {
      setAuthUser(user);
      const upd = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'archived' }));
      expect(upd.ok).toBe(false);
      if (!upd.ok) expect(upd.code).toBe('unauthorized');

      const del = await deleteMessage(makeForm({ id: SYNTHETIC_ID }));
      expect(del.ok).toBe(false);
      if (!del.ok) expect(del.code).toBe('unauthorized');
    }
    expect(spies.fromFn).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it('returns config_missing when the service-role client is unavailable', async () => {
    mockAdminClientRef.current = null;
    const upd = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'read' }));
    expect(upd.ok).toBe(false);
    if (!upd.ok) expect(upd.code).toBe('config_missing');
  });

  it('handles missing records on update and delete without reporting success', async () => {
    const missingLookup = createMockDb({ existing: null });
    mockAdminClientRef.current = missingLookup.db;
    const r1 = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'read' }));
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.code).toBe('not_found');

    const emptyUpdate = createMockDb({ updateData: [] });
    mockAdminClientRef.current = emptyUpdate.db;
    const r2 = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'replied' }));
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.code).toBe('not_found');

    const emptyDelete = createMockDb({ deleteData: [] });
    mockAdminClientRef.current = emptyDelete.db;
    const r3 = await deleteMessage(makeForm({ id: SYNTHETIC_ID }));
    expect(r3.ok).toBe(false);
    if (!r3.ok) expect(r3.code).toBe('not_found');

    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it('returns db_error without leaking internal errors on Supabase failures', async () => {
    const lookupFail = createMockDb({ lookupError: { code: '42703', message: 'internal_secret_col' } });
    mockAdminClientRef.current = lookupFail.db;
    const r1 = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'read' }));
    expect(r1.ok).toBe(false);
    if (!r1.ok) {
      expect(r1.code).toBe('db_error');
      expect(r1.message).not.toContain('internal_secret_col');
    }

    const updateFail = createMockDb({ updateError: { code: '23514', message: 'check_violation_secret' } });
    mockAdminClientRef.current = updateFail.db;
    const r2 = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'archived' }));
    expect(r2.ok).toBe(false);
    if (!r2.ok) {
      expect(r2.code).toBe('db_error');
      expect(r2.message).not.toContain('check_violation_secret');
    }

    const deleteFail = createMockDb({ deleteError: { code: '42501', message: 'rls_denied_secret' } });
    mockAdminClientRef.current = deleteFail.db;
    const r3 = await deleteMessage(makeForm({ id: SYNTHETIC_ID }));
    expect(r3.ok).toBe(false);
    if (!r3.ok) {
      expect(r3.code).toBe('db_error');
      expect(r3.message).not.toContain('rls_denied_secret');
    }

    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it('catches unexpected thrown exceptions and returns db_error', async () => {
    mockAdminClientRef.current = {
      from: () => {
        throw new Error('network boom');
      },
    };
    const r1 = await updateMessageStatus(makeForm({ id: SYNTHETIC_ID, status: 'read' }));
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.code).toBe('db_error');

    const r2 = await deleteMessage(makeForm({ id: SYNTHETIC_ID }));
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.code).toBe('db_error');

    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });
});
