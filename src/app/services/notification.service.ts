import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseClient } from '@supabase/supabase-js';
import { SupabaseService } from './supabase.service';

export interface NotificationItem {
  id: string; user_id: string; titre: string; message: string; lu: boolean;
  created_at: string; type: string; reference_id: string | null;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly supabase = inject(SupabaseService);
  private readonly state = signal<NotificationItem[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal(false);
  private channel: ReturnType<SupabaseClient['channel']> | null = null;
  private fallbackTimer: ReturnType<typeof setInterval> | null = null;
  private userId: string | null = null;
  private pending: Promise<void> | null = null;
  readonly items = this.state.asReadonly();
  readonly unreadCount = computed(() => this.state().filter((item) => !item.lu).length);
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  async initialize(): Promise<void> {
    const { data: { user }, error } = await this.supabase.client.auth.getUser();
    if (error) throw error;
    if (!user) return;
    if (this.userId !== user.id) {
      if (this.channel) void this.supabase.client.removeChannel(this.channel);
      this.userId = user.id;
      this.state.set([]);
      this.channel = this.supabase.client.channel(`notifications:${user.id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => void this.refresh())
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            if (this.fallbackTimer) clearInterval(this.fallbackTimer);
            this.fallbackTimer = null;
          } else if (!this.fallbackTimer) {
            this.fallbackTimer = setInterval(() => void this.refresh(), 30_000);
          }
        });
    }
    await this.refresh();
  }

  async refresh(): Promise<void> {
    if (this.pending) return this.pending;
    this.loadingState.set(true);
    this.errorState.set(false);
    this.pending = (async () => {
      try {
        const { data, error } = await this.supabase.client.from('notifications').select('*').order('created_at', { ascending: false }).limit(100);
        if (error) throw error;
        this.state.set((data ?? []) as NotificationItem[]);
      } catch (error) {
        console.error('Impossible de charger les notifications', error);
        this.errorState.set(true);
      } finally {
        this.loadingState.set(false);
        this.pending = null;
      }
    })();
    return this.pending;
  }

  async markRead(item: NotificationItem): Promise<void> {
    if (item.lu) return;
    const { data, error } = await this.supabase.client.from('notifications').update({ lu: true }).eq('id', item.id).select('id').maybeSingle();
    if (error) throw error;
    if (data) this.state.update((items) => items.map((current) => current.id === item.id ? { ...current, lu: true } : current));
  }

  async markAllRead(): Promise<void> {
    const ids = this.state().filter((item) => !item.lu).map((item) => item.id);
    if (!ids.length) return;
    const { error } = await this.supabase.client.from('notifications').update({ lu: true }).in('id', ids);
    if (error) throw error;
    this.state.update((items) => items.map((item) => ({ ...item, lu: true })));
  }
}
