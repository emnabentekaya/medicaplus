import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { catchError, map, of, startWith } from 'rxjs';
import { Medecin } from '../../../models/medecin.model';
import { MedecinService } from '../../../services/medecin.service';

interface DoctorDirectoryState {
  status: 'loading' | 'ready' | 'error';
  medecins: Medecin[];
}

const loadingState: DoctorDirectoryState = {
  status: 'loading',
  medecins: [],
};

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr');
}

function tunisianNationalDigits(value: string): string {
  let digits = value.replace(/\D/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('216')) {
    digits = digits.slice(3);
  }
  if (digits.length === 9 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  return digits;
}

@Component({
  selector: 'app-medecins',
  imports: [TitleCasePipe, UpperCasePipe],
  templateUrl: './medecins.html',
  styleUrl: './medecins.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Medecins {
  private readonly medecinService = inject(MedecinService);

  protected readonly searchTerm = signal('');
  protected readonly specialtyFilter = signal('');

  protected readonly directoryState = toSignal(
    this.medecinService.getDoctors().pipe(
      map((medecins): DoctorDirectoryState => ({ status: 'ready', medecins })),
      catchError((error: unknown) => {
        console.error('Erreur lors du chargement de l’annuaire médical.', error);
        return of<DoctorDirectoryState>({ status: 'error', medecins: [] });
      }),
      startWith(loadingState),
    ),
    { initialValue: loadingState },
  );

  protected readonly specialties = computed(() => {
    const state = this.directoryState();
    if (state.status !== 'ready') {
      return [];
    }

    return [...new Set(state.medecins.map(({ specialite }) => specialite.trim()).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'fr'));
  });

  protected readonly filteredDoctors = computed(() => {
    const state = this.directoryState();
    if (state.status !== 'ready') {
      return [];
    }

    const query = normalizeSearch(this.searchTerm().trim());
    const specialty = this.specialtyFilter();

    return state.medecins.filter((medecin) => {
      const fullName = normalizeSearch(`${medecin.prenom} ${medecin.nom}`);
      const matchesQuery =
        !query ||
        fullName.includes(query) ||
        normalizeSearch(medecin.specialite).includes(query);
      const matchesSpecialty = !specialty || medecin.specialite.trim() === specialty;

      return matchesQuery && matchesSpecialty;
    });
  });

  protected readonly hasFilters = computed(
    () => Boolean(this.searchTerm().trim() || this.specialtyFilter()),
  );

  protected formatPhoneNumber(value: string): string {
    const digits = tunisianNationalDigits(value);
    if (!digits) {
      return 'Numéro non renseigné';
    }

    if (digits.length !== 8) {
      return `+216 ${digits}`;
    }

    return `+216 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }

  protected telephoneHref(value: string): string | null {
    const digits = tunisianNationalDigits(value);
    return digits.length === 8 ? `tel:+216${digits}` : null;
  }

  updateSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }

  updateSpecialty(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.specialtyFilter.set(event.target.value);
    }
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.specialtyFilter.set('');
  }
}
