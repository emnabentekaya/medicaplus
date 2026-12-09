import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationItem, NotificationService } from '../../services/notification.service';

/** Where a notification leads, by its `type` (types come from the DB triggers). */
const NOTIFICATION_LINKS: Record<string, (item: NotificationItem) => { url: string; label: string }> = {
  resultats_analyse: () => ({ url: '/patient/analyses', label: 'Voir mes analyses' }),
  avis_medical: () => ({ url: '/patient/analyses', label: 'Voir mes analyses' }),
  avis_a_donner: (item) => ({
    url: item.reference_id ? `/medecin/analyses/${item.reference_id}` : '/medecin/analyses',
    label: 'Donner mon avis',
  }),
};

@Component({ selector: 'app-notification-center', standalone: true, templateUrl: './notification-center.html', styleUrl: './notification-center.scss' })
export class NotificationCenter {
  protected readonly service = inject(NotificationService);
  private readonly router = inject(Router);
  protected readonly open = signal(false);
  protected readonly actionError = signal(false);
  constructor() { void this.initialize(); }
  private async initialize(): Promise<void> { try { await this.service.initialize(); } catch { this.actionError.set(true); } }
  protected async toggle(): Promise<void> { this.open.update((value) => !value); if (this.open()) await this.initialize(); }
  protected async markRead(item: NotificationItem): Promise<void> { this.actionError.set(false); try { await this.service.markRead(item); } catch { this.actionError.set(true); } }
  protected async markAllRead(): Promise<void> { this.actionError.set(false); try { await this.service.markAllRead(); } catch { this.actionError.set(true); } }
  protected linkFor(item: NotificationItem): { url: string; label: string } | null { return NOTIFICATION_LINKS[item.type]?.(item) ?? null; }
  protected async openLink(item: NotificationItem): Promise<void> {
    const link = this.linkFor(item);
    if (!link) return;
    this.open.set(false);
    void this.markRead(item);
    await this.router.navigateByUrl(link.url);
  }
  protected formatDate(value: string): string { return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); }
}
