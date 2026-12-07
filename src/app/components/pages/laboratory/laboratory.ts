import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LaboratorySidebar } from '../../laboratory-sidebar/laboratory-sidebar';
import { DemandeAnalyse, LaboratoireService } from '../../../services/laboratoire.service';
import { NotificationCenter } from '../../notification-center/notification-center';

@Component({
  selector: 'app-laboratory',
  imports: [RouterOutlet, LaboratorySidebar, NotificationCenter],
  templateUrl: './laboratory.html',
  styleUrl: './laboratory.scss',
})
export class Laboratory {
  protected readonly menuOpen = signal(false);
  protected toggleMenu(): void { this.menuOpen.update((open) => !open); }
  protected closeMenu(): void { this.menuOpen.set(false); }
}

@Component({
  selector: 'app-laboratory-dashboard',
  imports: [RouterLink],
  templateUrl: './laboratory-dashboard.html',
  styleUrl: './laboratory-dashboard.scss',
})
export class LaboratoryDashboard {
  private readonly laboratoireService = inject(LaboratoireService);
  protected readonly requests = signal<DemandeAnalyse[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly updatingId = signal<string | null>(null);
  protected readonly actionErrorId = signal<string | null>(null);
  protected readonly today = this.localDateKey(new Date());
  protected readonly todayCount = computed(() => this.requests().filter((request) => request.date_rdv === this.today).length);
  protected readonly upcomingCount = computed(() => this.requests().filter((request) => request.statut === 'a_venir').length);
  protected readonly resultsCount = computed(() => this.requests().filter((request) => request.statut === 'resultats_disponibles').length);

  constructor() { void this.load(); }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try { this.requests.set(await this.laboratoireService.getDemandesAVenir(this.today)); }
    catch (error) {
      console.error('Échec du chargement des demandes laboratoire', error);
      this.error.set(true);
      this.requests.set([]);
    } finally { this.loading.set(false); }
  }

  protected async markAsRealized(request: DemandeAnalyse): Promise<void> {
    if (this.updatingId()) return;
    this.updatingId.set(request.id);
    this.actionErrorId.set(null);
    try {
      await this.laboratoireService.marquerRealisee(request.id);
      await this.load();
    } catch (error) {
      console.error('Échec de la mise à jour de la demande laboratoire', error);
      this.actionErrorId.set(request.id);
    } finally { this.updatingId.set(null); }
  }

  protected statusLabel(status: DemandeAnalyse['statut']): string {
    return ({ a_venir: 'À venir', realisee: 'Réalisée', resultats_disponibles: 'Résultats disponibles', annule: 'Annulée' })[status];
  }

  protected formatDate(date: string): string {
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
      .format(new Date(`${date}T12:00:00`));
  }

  private localDateKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
}
