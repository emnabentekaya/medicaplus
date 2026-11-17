import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Patient } from '../../../../models/patient.model';
import { PatientService } from '../../../../services/patient.service';

@Component({
  selector: 'app-doctor-patients',
  imports: [RouterLink, TitleCasePipe, UpperCasePipe],
  templateUrl: './patients.html',
  styleUrl: './patients.scss',
})
export class DoctorPatients implements OnInit {
  private readonly patientService = inject(PatientService);

  protected readonly patients = signal<Patient[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly searchTerm = signal('');

  protected readonly filteredPatients = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) {
      return this.patients();
    }
    return this.patients().filter((patient) =>
      [`${patient.prenom} ${patient.nom}`, patient.email, patient.telephone].some((value) =>
        value.toLowerCase().includes(term),
      ),
    );
  });

  protected readonly totalPatients = computed(() => this.patients().length);

  protected readonly withUpcomingCount = computed(
    () => this.patients().filter((patient) => patient.prochainRendezVous !== null).length,
  );

  ngOnInit(): void {
    void this.loadPatients();
  }

  protected async loadPatients(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(false);
    try {
      this.patients.set(await firstValueFrom(this.patientService.getPatients()));
    } catch (error) {
      console.error('Erreur lors du chargement des patients du médecin', error);
      this.patients.set([]);
      this.loadError.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  updateSearch(value: string): void {
    this.searchTerm.set(value);
  }
}
