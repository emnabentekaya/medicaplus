
import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MedecinService } from '../../../../services/medecin.service';

interface MonProfilMedecin {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phoneNumber: string | null;
  image_url: string | null;
  doctors: {
    specialty: string;
    professionalId: string;
  } | null;
}

@Component({
  selector: 'app-doctor-profil',
  imports: [TitleCasePipe, UpperCasePipe, FormsModule],
  templateUrl: './profil.html',
  styleUrl: './profil.scss',
})
export class DoctorProfil implements OnInit {
  private readonly medecinService = inject(MedecinService);

  protected readonly profil = signal<MonProfilMedecin | null>(null);

  protected readonly isProfilLoading = signal(false);
  protected readonly isUploadingPhoto = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isEditing = signal(false);
  protected readonly showAvatarGallery = signal(false);

  protected readonly messageProfil = signal('');
  protected readonly erreurProfil = signal('');

  protected readonly editEmail = signal('');
  protected readonly editPhoneNumber = signal('');

  protected readonly avatarsPatients = [
    { nom: 'Homme 1', url: '/assets/avatars/patients/patient-01-homme.png' },
    { nom: 'Femme 1', url: '/assets/avatars/patients/patient-02-femme.png' },
    { nom: 'Homme 2', url: '/assets/avatars/patients/patient-03-homme.png' },
    { nom: 'Femme 2', url: '/assets/avatars/patients/patient-04-femme.png' },
    { nom: 'Femme avec hijab', url: '/assets/avatars/patients/patient-05-femme-hijab.png' },
    { nom: 'Homme 3', url: '/assets/avatars/patients/patient-06-homme.png' },
    { nom: 'Femme 3', url: '/assets/avatars/patients/patient-07-femme.png' },
    { nom: 'Homme 4', url: '/assets/avatars/patients/patient-08-homme.png' },
  ];

  ngOnInit(): void {
    void this.chargerProfil();
  }

  private async chargerProfil(): Promise<void> {
    this.isProfilLoading.set(true);

    try {
      const data = await this.medecinService.getMyProfile();

      this.profil.set(data);
      this.editEmail.set(data.email ?? '');
      this.editPhoneNumber.set(data.phoneNumber ?? '');
    } catch (error) {
      console.error('Erreur chargement profil médecin :', error);
      this.profil.set(null);
      this.erreurProfil.set('Impossible de charger votre profil.');
    } finally {
      this.isProfilLoading.set(false);
    }
  }

  commencerModification(): void {
    const p = this.profil();

    if (!p) return;

    this.editEmail.set(p.email ?? '');
    this.editPhoneNumber.set(p.phoneNumber ?? '');
    this.isEditing.set(true);
    this.messageProfil.set('');
    this.erreurProfil.set('');
  }

  annulerModification(): void {
    const p = this.profil();

    if (p) {
      this.editEmail.set(p.email ?? '');
      this.editPhoneNumber.set(p.phoneNumber ?? '');
    }

    this.isEditing.set(false);
    this.erreurProfil.set('');
  }

  // Upload d'une photo personnelle désactivé (nécessite des policies RLS Storage)
  // ouvrirSelectionPhoto(input: HTMLInputElement): void {
  //   input.click();
  // }

  // async changerPhoto(event: Event): Promise<void> {
  //   const input = event.target as HTMLInputElement;
  //   const file = input.files?.[0];

  //   if (!file) return;

  //   this.isUploadingPhoto.set(true);
  //   this.messageProfil.set('');
  //   this.erreurProfil.set('');

  //   try {
  //     await this.medecinService.uploadProfilePhoto(file);
  //     await this.chargerProfil();
  //     this.messageProfil.set('Votre photo de profil a été modifiée.');
  //   } catch (error) {
  //     console.error(error);
  //     this.erreurProfil.set(
  //       error instanceof Error ? error.message : 'Erreur lors du changement de photo.'
  //     );
  //   } finally {
  //     this.isUploadingPhoto.set(false);
  //     input.value = '';
  //   }
  // }

  async choisirAvatar(avatarUrl: string): Promise<void> {
    this.isUploadingPhoto.set(true);
    this.messageProfil.set('');
    this.erreurProfil.set('');

    try {
      await this.medecinService.selectAvatar(avatarUrl);
      await this.chargerProfil();

      this.showAvatarGallery.set(false);
      this.messageProfil.set('Votre avatar a été modifié avec succès.');
    } catch (error) {
      console.error(error);
      this.erreurProfil.set('Erreur lors du choix de votre avatar.');
    } finally {
      this.isUploadingPhoto.set(false);
    }
  }

  // async supprimerPhoto(): Promise<void> {
  //   this.isUploadingPhoto.set(true);
  //   this.messageProfil.set('');
  //   this.erreurProfil.set('');

  //   try {
  //     await this.medecinService.deleteProfilePhoto();
  //     await this.chargerProfil();

  //     this.messageProfil.set('Votre photo a été supprimée.');
  //   } catch (error) {
  //     console.error(error);
  //     this.erreurProfil.set('Erreur lors de la suppression de la photo.');
  //   } finally {
  //     this.isUploadingPhoto.set(false);
  //   }
  // }

  async enregistrerProfil(): Promise<void> {
    const p = this.profil();

    if (!p) return;

    const email = this.editEmail().trim();
    const phone = this.editPhoneNumber().trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.erreurProfil.set('Veuillez saisir une adresse email valide.');
      return;
    }

    if (!phone) {
      this.erreurProfil.set('Veuillez saisir votre numéro de téléphone.');
      return;
    }

    this.isSaving.set(true);
    this.messageProfil.set('');
    this.erreurProfil.set('');

    try {
      await this.medecinService.updateMyPhoneNumber(phone);

      if (email !== (p.email ?? '')) {
        await this.medecinService.updateMyEmail(email);

        this.messageProfil.set(
          'Téléphone enregistré. Une confirmation de changement d’email peut vous être envoyée par Supabase.'
        );
      } else {
        this.messageProfil.set('Vos informations ont été enregistrées.');
      }

      this.isEditing.set(false);
      await this.chargerProfil();
    } catch (error) {
      console.error(error);
      this.erreurProfil.set(
        error instanceof Error ? error.message : 'Erreur lors de l’enregistrement.'
      );
    } finally {
      this.isSaving.set(false);
    }
  }
}
