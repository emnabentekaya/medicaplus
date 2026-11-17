import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MedecinService } from '../../../../services/medecin.service';

interface MonProfilMedecin {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phoneNumber: string | null;
  doctors: { specialty: string; professionalId: string } | null;
}

@Component({
  selector: 'app-doctor-profil',
  imports: [TitleCasePipe, UpperCasePipe],
  templateUrl: './profil.html',
  styleUrl: './profil.scss',
})
export class DoctorProfil implements OnInit {
  private readonly medecinService = inject(MedecinService);

  protected readonly profil = signal<MonProfilMedecin | null>(null);
  protected readonly isLoading = signal(false);

  ngOnInit(): void {
    this.chargerProfil();
  }

  private async chargerProfil(): Promise<void> {
    this.isLoading.set(true);
    try {
      const data = await this.medecinService.getMyProfile();
      this.profil.set(data);
    } catch (error) {
      console.error('Erreur lors du chargement du profil médecin', error);
      this.profil.set(null);
    } finally {
      this.isLoading.set(false);
    }
  }
}
