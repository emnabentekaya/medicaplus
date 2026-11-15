import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { ClinicDataService } from '../../../core/data/clinic-data.service';
import { PatientSummary } from '../../../core/models/clinic.models';

@Component({
  selector: 'mp-patients',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './patients.component.html',
  styleUrl: './patients.component.css'
})
export class PatientsComponent {
  private readonly auth = inject(AuthService);
  private readonly data = inject(ClinicDataService);
  searchTerm = '';

  get doctorId(): string {
    return this.auth.currentUser?.doctorId ?? '';
  }

  get summaries(): PatientSummary[] {
    const normalized = this.searchTerm.trim().toLocaleLowerCase();
    return this.data.patientsForDoctor(this.doctorId).filter((summary) => {
      const patient = summary.patient;
      const fullName = patient.firstName + ' ' + patient.lastName;
      return !normalized || [fullName, patient.email, patient.phone]
        .some((value) => value.toLocaleLowerCase().includes(normalized));
    });
  }

  get allSummaries(): PatientSummary[] {
    return this.data.patientsForDoctor(this.doctorId);
  }

  get withUpcomingAppointment(): number {
    return this.allSummaries.filter((summary) => summary.nextAppointment !== null).length;
  }

  initials(summary: PatientSummary): string {
    return summary.patient.firstName.charAt(0) + summary.patient.lastName.charAt(0);
  }

  nextDate(summary: PatientSummary): string {
    if (!summary.nextAppointment) return 'Aucun rendez-vous prévu';
    const date = new Date(summary.nextAppointment.date + 'T12:00:00');
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date)
      + ' · ' + summary.nextAppointment.time;
  }
}