
import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PatientService } from '../../../../services/patient.service';

@Component({
  selector: 'app-doctor-patients',
  imports: [RouterLink, TitleCasePipe, UpperCasePipe],
  templateUrl: './patients.html',
  styleUrl: './patients.scss',
})
export class DoctorPatients {
  private readonly patientService = inject(PatientService);

  private readonly patients = toSignal(
    this.patientService.getPatients(),
    { initialValue: [] }
  );

  protected readonly searchTerm = signal('');

  protected readonly filteredPatients = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();

    if (!term) {
      return this.patients();
    }

    return this.patients().filter((patient) =>
      [
        `${patient.prenom} ${patient.nom}`,
        patient.email,
        patient.telephone,
      ].some((value) => value.toLowerCase().includes(term))
    );
  });

  protected readonly totalPatients = computed(
    () => this.patients().length
  );

  protected readonly withUpcomingCount = computed(
    () =>
      this.patients().filter(
        (patient) => patient.prochainRendezVous !== null
      ).length
  );

  updateSearch(value: string): void {
    this.searchTerm.set(value);
  }
}
