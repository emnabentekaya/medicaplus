import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PatientService } from '../../../../services/patient.service';

@Component({
  selector: 'app-doctor-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DoctorDashboard {
  private readonly patientService = inject(PatientService);
  private readonly patients = toSignal(this.patientService.getPatients(), { initialValue: [] });

  protected readonly nomMedecin = 'Sami Khelifi';

  protected readonly patientsSuivis = computed(() => this.patients().length);
}
