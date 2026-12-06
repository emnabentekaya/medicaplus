import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Analyse } from '../../../../models/analyse.model';
import { AnalyseService } from '../../../../services/analyse.service';
import { formatAnalyseDate } from '../../../../utils/analyse';

@Component({
  selector: 'app-laboratory-analyses',
  imports: [RouterLink],
  templateUrl: './analyses.html',
  styleUrl: './analyses.scss',
})
export class LaboratoryAnalyses {
  private readonly analyseService = inject(AnalyseService);
  protected readonly analyses = signal<Analyse[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly toPublish = computed(() => this.analyses().filter((a) => a.statut === 'realisee'));
  protected readonly published = computed(() => this.analyses().filter((a) => a.statut === 'resultats_disponibles'));
  protected readonly formatDate = formatAnalyseDate;

  constructor() { void this.load(); }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try { this.analyses.set(await this.analyseService.getAnalysesLaboratoire()); }
    catch (error) {
      console.error('Chargement des analyses impossible', error);
      this.error.set(true);
    } finally { this.loading.set(false); }
  }
}
