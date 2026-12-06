import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LaboratoirePublic, LaboratoireService } from '../../../services/laboratoire.service';

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
}

@Component({
  selector: 'app-laboratoires',
  imports: [RouterLink],
  templateUrl: './laboratoires.html',
  styleUrl: './laboratoires.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Laboratoires {
  private readonly laboratoireService = inject(LaboratoireService);
  protected readonly laboratoires = signal<LaboratoirePublic[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly searchTerm = signal('');
  protected readonly analysisFilter = signal('');
  protected readonly analyses = computed(() => [...new Set(this.laboratoires().flatMap((lab) => lab.analyses_proposees))].sort((a, b) => a.localeCompare(b, 'fr')));
  protected readonly filteredLaboratoires = computed(() => {
    const query = normalize(this.searchTerm().trim());
    const selectedAnalysis = this.analysisFilter();
    return this.laboratoires().filter((lab) =>
      (!query || normalize(`${lab.nom} ${lab.analyses_proposees.join(' ')}`).includes(query))
      && (!selectedAnalysis || lab.analyses_proposees.includes(selectedAnalysis)),
    );
  });
  protected readonly hasFilters = computed(() => Boolean(this.searchTerm().trim() || this.analysisFilter()));

  constructor() { void this.load(); }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try { this.laboratoires.set(await this.laboratoireService.getLaboratoiresPublics()); }
    catch (error) {
      console.error('Échec du chargement de l’annuaire des laboratoires', error);
      this.laboratoires.set([]);
      this.error.set(true);
    } finally { this.loading.set(false); }
  }

  protected updateSearch(event: Event): void { this.searchTerm.set((event.target as HTMLInputElement).value); }
  protected updateAnalysis(event: Event): void { this.analysisFilter.set((event.target as HTMLSelectElement).value); }
  protected clearFilters(): void { this.searchTerm.set(''); this.analysisFilter.set(''); }
}
