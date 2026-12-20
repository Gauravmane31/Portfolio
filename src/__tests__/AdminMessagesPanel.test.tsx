import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AdminMessageActionResult } from '@/app/actions/admin';

const mockRefresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

const mockUpdateMessageStatus = vi.fn<(fd: FormData) => Promise<AdminMessageActionResult>>();
const mockDeleteMessage = vi.fn<(fd: FormData) => Promise<AdminMessageActionResult>>();
vi.mock('@/app/actions/admin', () => ({
  updateMessageStatus: (fd: FormData) => mockUpdateMessageStatus(fd),
  deleteMessage: (fd: FormData) => mockDeleteMessage(fd),
}));

import AdminMessagesPanel, {
  type AdminContactMessage,
} from '@/components/admin/AdminMessagesPanel';

const MSG_1: AdminContactMessage = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Synthetic Tester',
  email: 'tester@example.org',
  subject: 'Synthetic test message',
  message: 'This is a synthetic message for automated tests.',
  status: 'new',
  read_at: null,
  email_delivery_status: 'sent',
  created_at: '2026-12-20T05:00:00.000Z',
};

const MSG_2: AdminContactMessage = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Second Tester',
  email: 'second@example.org',
  subject: 'Already read message',
  message: 'Second synthetic test message.',
  status: 'read',
  read_at: '2026-12-20T05:10:00.000Z',
  email_delivery_status: null,
  created_at: '2026-12-20T04:00:00.000Z',
};

describe('AdminMessagesPanel', () => {
  beforeEach(() => {
    mockRefresh.mockClear();
    mockUpdateMessageStatus.mockReset();
    mockDeleteMessage.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('updates status, filter counts, and refreshes on Mark as Read / Replied / Archive', async () => {
    mockUpdateMessageStatus
      .mockResolvedValueOnce({
        ok: true,
        id: MSG_1.id,
        status: 'read',
        read_at: '2026-12-20T06:00:00.000Z',
        message: 'Message marked as read.',
      })
      .mockResolvedValueOnce({
        ok: true,
        id: MSG_1.id,
        status: 'replied',
        read_at: '2026-12-20T06:00:00.000Z',
        message: 'Message marked as replied.',
      })
      .mockResolvedValueOnce({
        ok: true,
        id: MSG_1.id,
        status: 'archived',
        read_at: '2026-12-20T06:00:00.000Z',
        message: 'Message archived.',
      });

    render(<AdminMessagesPanel initialMessages={[MSG_1]} initialFilter="all" />);

    expect(screen.getByRole('link', { name: 'new (1)' })).toBeTruthy();

    // Mark as Read
    fireEvent.click(screen.getByRole('button', { name: 'Mark as Read' }));
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe('Message marked as read.');
    });
    expect(screen.getByRole('link', { name: 'new (0)' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'read (1)' })).toBeTruthy();

    // Mark as Replied
    fireEvent.click(screen.getByRole('button', { name: 'Mark as Replied' }));
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe('Message marked as replied.');
    });
    expect(screen.getByRole('link', { name: 'replied (1)' })).toBeTruthy();

    // Archive
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe('Message archived.');
    });
    expect(screen.getByRole('link', { name: 'archived (1)' })).toBeTruthy();
    expect(mockRefresh).toHaveBeenCalledTimes(3);
  });

  it('requires explicit confirmation before deleting and removes only the selected record', async () => {
    mockDeleteMessage.mockResolvedValueOnce({
      ok: true,
      id: MSG_1.id,
      message: 'Message deleted.',
    });

    render(<AdminMessagesPanel initialMessages={[MSG_1, MSG_2]} initialFilter="all" />);

    // Open confirmation on first message, then cancel via Escape
    const deleteButtons = screen.getAllByRole('button', { name: 'Delete' });
    fireEvent.click(deleteButtons[0]);
    expect(mockDeleteMessage).not.toHaveBeenCalled();

    const group = screen.getByRole('group', { name: 'Confirm message deletion' });
    fireEvent.keyDown(group, { key: 'Escape' });
    expect(screen.queryByRole('group', { name: 'Confirm message deletion' })).toBeNull();
    expect(mockDeleteMessage).not.toHaveBeenCalled();

    // Open confirmation again and confirm deletion
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe('Message deleted.');
    });
    expect(mockDeleteMessage).toHaveBeenCalledTimes(1);
    const calledFd = mockDeleteMessage.mock.calls[0][0];
    expect(calledFd.get('id')).toBe(MSG_1.id);
    expect(screen.queryByText('Synthetic test message')).toBeNull();
    expect(screen.getByText('Already read message')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'all (1)' })).toBeTruthy();
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('preserves active filter and updates counts when moving a message out of the filtered view', async () => {
    mockUpdateMessageStatus.mockResolvedValueOnce({
      ok: true,
      id: MSG_1.id,
      status: 'read',
      read_at: '2026-12-20T06:00:00.000Z',
      message: 'Message marked as read.',
    });

    render(<AdminMessagesPanel initialMessages={[MSG_1, MSG_2]} initialFilter="new" />);

    expect(screen.getByRole('heading', { name: 'Contact messages (1)' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mark as Read' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Contact messages (0)' })).toBeTruthy();
    });
    expect(screen.getByRole('link', { name: 'new (0)' }).getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('link', { name: 'read (2)' })).toBeTruthy();
    expect(screen.getByText('No new messages.')).toBeTruthy();
  });

  it('keeps UI unchanged and shows accessible alert when a mutation fails', async () => {
    mockUpdateMessageStatus.mockResolvedValueOnce({
      ok: false,
      code: 'db_error',
      message: 'Failed to update message status. Please try again.',
    });

    render(<AdminMessagesPanel initialMessages={[MSG_1]} initialFilter="all" />);

    fireEvent.click(screen.getByRole('button', { name: 'Mark as Read' }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Failed to update message status. Please try again.',
      );
    });
    expect(screen.getByRole('link', { name: 'new (1)' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'read (0)' })).toBeTruthy();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('prevents double submissions while a request is in flight', async () => {
    let resolveAction!: (v: AdminMessageActionResult) => void;
    mockUpdateMessageStatus.mockImplementationOnce(
      () =>
        new Promise<AdminMessageActionResult>((resolve) => {
          resolveAction = resolve;
        }),
    );

    render(<AdminMessagesPanel initialMessages={[MSG_1]} initialFilter="all" />);

    const readBtn = screen.getByRole('button', { name: 'Mark as Read' });
    fireEvent.click(readBtn);
    fireEvent.click(readBtn);

    expect(mockUpdateMessageStatus).toHaveBeenCalledTimes(1);
    expect((screen.getByRole('button', { name: 'Marking read…' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Archive' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement).disabled).toBe(true);

    resolveAction({
      ok: true,
      id: MSG_1.id,
      status: 'read',
      read_at: '2026-12-20T06:00:00.000Z',
      message: 'Message marked as read.',
    });

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe('Message marked as read.');
    });
  });
});
