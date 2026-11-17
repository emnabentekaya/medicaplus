
import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RendezVousPatient, RendezVousService } from '../../../../services/rendez-vous.service';

@Component({
  selector: 'app-patient-dashboard',
  standalone: true,
  imports: [RouterLink, TitleCasePipe, UpperCasePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class PatientDashboard implements OnInit {
  private readonly rdvService = inject(RendezVousService);
  protected readonly isAppointmentsLoading = signal(true);
  protected readonly cancellingAppointmentId = signal<string | null>(null);
  protected readonly upcomingAppointments = signal<RendezVousPatient[]>([]);

  ngOnInit(): void {
    void this.loadUpcomingAppointments();
  }

  private async loadUpcomingAppointments(): Promise<void> {
    this.isAppointmentsLoading.set(true);
    try {
      this.upcomingAppointments.set(await this.rdvService.getProchainsRendezVousPatient());
    } catch (error) {
      console.error('Erreur lors du chargement des rendez-vous du patient', error);
      this.upcomingAppointments.set([]);
    } finally {
      this.isAppointmentsLoading.set(false);
    }
  }

  async cancelAppointment(id?: string): Promise<void> {
    if (!id || this.cancellingAppointmentId()) return;

    if (!confirm('Annuler ce rendez-vous ?')) return;

    this.cancellingAppointmentId.set(id);
    try {
      await this.rdvService.annulerRendezVous(id);
      await this.loadUpcomingAppointments();
    } catch (error) {
      console.error('Erreur lors de l’annulation du rendez-vous', error);
      alert(`Impossible d’annuler ce rendez-vous. ${this.getErrorMessage(error)}`);
    } finally {
      this.cancellingAppointmentId.set(null);
    }
  }

  formatDate(date: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date(`${date}T00:00:00`));
  }

  formatTime(time: string): string {
    return time.slice(0, 5);
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'message' in error) {
      return String(error.message);
    }

    return 'Consultez la console pour plus de détails.';
  }
}

