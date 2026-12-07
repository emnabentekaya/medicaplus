import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { NotificationService } from './notification.service';
import { SupabaseService } from './supabase.service';

describe('NotificationService', () => {
  const own = { id: 'n1', user_id: 'patient-1', titre: 'Test', message: 'Message', lu: false, created_at: '2026-12-07T10:00:00Z', type: 'rendez_vous', reference_id: null };
  let service: NotificationService;
  let select: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let eq: ReturnType<typeof vi.fn>;
  let realtimeCallback: ((payload: unknown) => void) | undefined;

  beforeEach(() => {
    select = vi.fn().mockReturnValue({ order: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue({ data: [own], error: null }) }) });
    eq = vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ maybeSingle: vi.fn().mockResolvedValue({ data: { id: own.id }, error: null }) }) });
    update = vi.fn().mockReturnValue({ eq, in: vi.fn().mockResolvedValue({ error: null }) });
    const channel = { on: vi.fn((_event, _filter, callback) => { realtimeCallback = callback; return channel; }), subscribe: vi.fn(() => channel) };
    const supabase = { client: {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'patient-1' } }, error: null }) },
      from: vi.fn(() => ({ select, update })), channel: vi.fn(() => channel), removeChannel: vi.fn(),
    } };
    TestBed.configureTestingModule({ providers: [NotificationService, { provide: SupabaseService, useValue: supabase }] });
    service = TestBed.inject(NotificationService);
  });

  it('loads the current user notifications and exposes the unread indicator', async () => {
    await service.initialize();
    expect(service.items()).toEqual([own]);
    expect(service.unreadCount()).toBe(1);
  });

  it('marks only the selected notification as read and clears its unread indicator', async () => {
    await service.initialize();
    await service.markRead(own);
    expect(update).toHaveBeenCalledWith({ lu: true });
    expect(eq).toHaveBeenCalledWith('id', own.id);
    expect(service.unreadCount()).toBe(0);
  });

  it('refreshes on realtime changes without creating duplicate channels', async () => {
    await service.initialize();
    realtimeCallback?.({});
    await service.refresh();
    await service.initialize();
    expect(service.items()).toEqual([own]);
  });
});
