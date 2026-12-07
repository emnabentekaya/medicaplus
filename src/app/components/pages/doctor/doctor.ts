import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DoctorSidebar } from '../../doctor-sidebar/doctor-sidebar';
import { MedecinService } from '../../../services/medecin.service';
import { NotificationCenter } from '../../notification-center/notification-center';

@Component({
  selector: 'app-doctor',
  imports: [RouterOutlet, DoctorSidebar, NotificationCenter],
  templateUrl: './doctor.html',
  styleUrl: './doctor.scss',
})
export class Doctor {
  private readonly medecinService = inject(MedecinService);
  protected readonly menuOpen = signal(false);
  protected readonly profileAvatar = signal<string | null>(null);

  constructor() {
    void this.loadProfileAvatar();
  }

  private async loadProfileAvatar(): Promise<void> {
    try {
      const profile = await this.medecinService.getMyProfile();
      this.profileAvatar.set(profile.image_url ?? null);
    } catch (error) {
      console.error('Erreur lors du chargement de l’avatar médecin', error);
    }
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }
}
