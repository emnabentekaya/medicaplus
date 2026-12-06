import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Analyse, STATUT_ANALYSE_LABELS } from '../../../../models/analyse.model';
import { AnalyseService } from '../../../../services/analyse.service';
import { formatAnalyseDate, localDateKey } from '../../../../utils/analyse';

@Component({
  selector: 'app-patient-analyses',
  imports: [RouterLink],
  templateUrl: './analyses.html',
  styleUrl: './analyses.scss',
})
export class PatientAnalyses {
  private readonly analyseService = inject(AnalyseService);
  private readonly today = localDateKey();
  protected readonly analyses = signal<Analyse[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly upcoming = computed(() => this.analyses()
    .filter((a) => a.statut === 'a_venir' && a.date_rdv >= this.today)
    .sort((x, y) => (x.date_rdv + x.heure_debut).localeCompare(y.date_rdv + y.heure_debut)));
  /** Done (or past) but no result yet. */
  protected readonly inProgress = computed(() => this.analyses()
    .filter((a) => a.statut === 'realisee' || (a.statut === 'a_venir' && a.date_rdv < this.today)));
  protected readonly results = computed(() => this.analyses().filter((a) => a.statut === 'resultats_disponibles'));
  protected readonly formatDate = formatAnalyseDate;

  constructor() { void this.load(); }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try { this.analyses.set(await this.analyseService.getAnalysesPatient()); }
    catch (error) {
      console.error('Chargement des analyses impossible', error);
      this.error.set(true);
    } finally { this.loading.set(false); }
  }

  protected statusLabel(a: Analyse): string {
    return a.statut === 'a_venir' ? 'Résultat en attente' : STATUT_ANALYSE_LABELS[a.statut];
  }
}
