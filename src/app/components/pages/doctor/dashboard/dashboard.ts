
import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PatientService } from '../../../../services/patient.service';
import { SupabaseService } from '../../../../services/supabase.service';

@Component({
  selector: 'app-doctor-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DoctorDashboard implements OnInit {

  private readonly patientService = inject(PatientService);
  private readonly supabase = inject(SupabaseService);

  // On garde les données statiques des patients
  private readonly patients = toSignal(
    this.patientService.getPatients(),
    { initialValue: [] }
  );

  protected readonly nomMedecin = signal('Médecin');

  protected readonly patientsSuivis = computed(
    () => this.patients().length
  );

  async ngOnInit() {
    const { data: { user } } =
      await this.supabase.client.auth.getUser();

    if (!user) return;

    const { data } = await this.supabase.client
      .from('profiles')
      .select('firstName, lastName')
      .eq('id', user.id)
      .single();

    if (data) {
      this.nomMedecin.set(`${data.firstName} ${data.lastName}`);
    }
  }
}
