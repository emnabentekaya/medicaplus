import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LaboratoirePublic, LaboratoireService } from '../../../services/laboratoire.service';

@Component({
  selector: 'app-laboratoires',
  imports: [RouterLink],
  templateUrl: './laboratoires.html',
  styleUrl: './laboratoires.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Laboratoires implements OnInit {
  private readonly laboratoireService = inject(LaboratoireService);
  protected readonly laboratoires = signal<LaboratoirePublic[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);

  ngOnInit(): void { void this.load(); }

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
}
