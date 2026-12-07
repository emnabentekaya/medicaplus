import { Component, inject, signal } from '@angular/core';
import { NotificationItem, NotificationService } from '../../services/notification.service';

@Component({ selector: 'app-notification-center', standalone: true, templateUrl: './notification-center.html', styleUrl: './notification-center.scss' })
export class NotificationCenter {
  protected readonly service = inject(NotificationService);
  protected readonly open = signal(false);
  protected readonly actionError = signal(false);
  constructor() { void this.initialize(); }
  private async initialize(): Promise<void> { try { await this.service.initialize(); } catch { this.actionError.set(true); } }
  protected async toggle(): Promise<void> { this.open.update((value) => !value); if (this.open()) await this.initialize(); }
  protected async markRead(item: NotificationItem): Promise<void> { this.actionError.set(false); try { await this.service.markRead(item); } catch { this.actionError.set(true); } }
  protected async markAllRead(): Promise<void> { this.actionError.set(false); try { await this.service.markAllRead(); } catch { this.actionError.set(true); } }
  protected formatDate(value: string): string { return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); }
}
