
import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RendezVousPatient, RendezVousService } from '../../../../services/rendez-vous.service';
import { AnalyseService } from '../../../../services/analyse.service';
import { Analyse } from '../../../../models/analyse.model';
import { localDateKey } from '../../../../utils/analyse';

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
  protected readonly appointmentsError = signal(false);
  protected readonly cancellingAppointmentId = signal<string | null>(null);
  protected readonly pendingCancellationId = signal<string | null>(null);
  protected readonly cancellationError = signal('');
  protected readonly upcomingAppointments = signal<RendezVousPatient[]>([]);
  private readonly analyseService = inject(AnalyseService);
  protected readonly upcomingAnalyses = signal<Analyse[]>([]);
  protected readonly isAnalysesLoading = signal(true);
  protected readonly analysesError = signal(false);

  ngOnInit(): void {
    void this.loadUpcomingAppointments();
    void this.loadUpcomingAnalyses();
  }

  protected async loadUpcomingAnalyses(): Promise<void> {
    this.isAnalysesLoading.set(true);
    this.analysesError.set(false);
    try {
      this.upcomingAnalyses.set(await this.analyseService.getProchainesAnalysesPatient(localDateKey()));
    } catch (error) {
      console.error('Erreur lors du chargement des analyses du patient', error);
      this.upcomingAnalyses.set([]);
      this.analysesError.set(true);
    } finally {
      this.isAnalysesLoading.set(false);
    }
  }

  private async loadUpcomingAppointments(): Promise<void> {
    this.isAppointmentsLoading.set(true);
    this.appointmentsError.set(false);
    try {
      this.upcomingAppointments.set(await this.rdvService.getProchainsRendezVousPatient());
    } catch (error) {
      console.error('Erreur lors du chargement des rendez-vous du patient', error);
      this.upcomingAppointments.set([]);
      this.appointmentsError.set(true);
    } finally {
      this.isAppointmentsLoading.set(false);
    }
  }

  retryAppointments(): void {
    void this.loadUpcomingAppointments();
  }

  requestCancellation(id?: string): void {
    if (!id || this.cancellingAppointmentId()) return;
    this.pendingCancellationId.set(id);
    this.cancellationError.set('');
  }

  dismissCancellation(): void {
    if (this.cancellingAppointmentId()) return;
    this.pendingCancellationId.set(null);
    this.cancellationError.set('');
  }

  async confirmCancellation(id?: string): Promise<void> {
    if (!id || this.cancellingAppointmentId() || this.pendingCancellationId() !== id) return;
    this.cancellingAppointmentId.set(id);
    this.cancellationError.set('');
    try {
      await this.rdvService.annulerRendezVous(id);
      this.pendingCancellationId.set(null);
      await this.loadUpcomingAppointments();
    } catch (error) {
      console.error('Erreur lors de l’annulation du rendez-vous', error);
      this.cancellationError.set('Impossible d’annuler ce rendez-vous. Réessayez dans quelques instants.');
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
}

