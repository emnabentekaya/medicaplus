import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MedecinService } from '../../../../services/medecin.service';
import { FormsModule } from '@angular/forms';
import { DOCTOR_PROFILE_AVATARS } from '../../../../models/profile-avatar.model';
import { ProfileAvatarPicker } from '../../../profile-avatar-picker/profile-avatar-picker';

interface MonProfilMedecin {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phoneNumber: string | null;
  image_url: string | null;
  doctors: { specialty: string; professionalId: string } | null;
}

@Component({
  selector: 'app-doctor-profil',
  imports: [TitleCasePipe, UpperCasePipe, FormsModule, ProfileAvatarPicker],
  templateUrl: './profil.html',
  styleUrl: './profil.scss',
})
export class DoctorProfil implements OnInit {
  private readonly medecinService = inject(MedecinService);

  protected readonly profil = signal<MonProfilMedecin | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly avatars = DOCTOR_PROFILE_AVATARS;
  protected readonly isEditing = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isSavingAvatar = signal(false);
  protected readonly editEmail = signal('');
  protected readonly editPhoneNumber = signal('');
  protected readonly profileMessage = signal('');
  protected readonly profileError = signal('');

  ngOnInit(): void {
    this.chargerProfil();
  }

  protected async chargerProfil(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(false);
    try {
      const data = await this.medecinService.getMyProfile();
      this.profil.set(data);
      this.editEmail.set(data.email ?? '');
      this.editPhoneNumber.set(data.phoneNumber ?? '');
    } catch (error) {
      console.error('Erreur lors du chargement du profil mÃ©decin', error);
      this.profil.set(null);
      this.loadError.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  commencerModification(): void {
    const profile = this.profil();
    if (!profile) return;
    this.editEmail.set(profile.email ?? '');
    this.editPhoneNumber.set(profile.phoneNumber ?? '');
    this.profileError.set('');
    this.profileMessage.set('');
    this.isEditing.set(true);
  }

  annulerModification(): void {
    this.isEditing.set(false);
    this.profileError.set('');
  }

  async enregistrerProfil(): Promise<void> {
    const profile = this.profil();
    if (!profile) return;

    const email = this.editEmail().trim();
    const phoneNumber = this.editPhoneNumber().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.profileError.set('Veuillez saisir une adresse email valide.');
      return;
    }
    if (!phoneNumber) {
      this.profileError.set('Veuillez saisir votre numÃ©ro de tÃ©lÃ©phone.');
      return;
    }

    this.isSaving.set(true);
    this.profileError.set('');
    this.profileMessage.set('');
    try {
      await this.medecinService.updateMyPhoneNumber(phoneNumber);
      const emailChanged = email !== (profile.email ?? '');
      if (emailChanged) await this.medecinService.updateMyEmail(email);
      this.isEditing.set(false);
      await this.chargerProfil();
      this.profileMessage.set(emailChanged
        ? 'TÃ©lÃ©phone enregistrÃ©. Supabase peut vous demander de confirmer le changement dâ€™adresse email.'
        : 'Vos informations ont Ã©tÃ© enregistrÃ©es.');
    } catch (error) {
      console.error('Erreur lors de la modification du profil mÃ©decin', error);
      this.profileError.set('La modification du profil a Ã©chouÃ©. VÃ©rifiez les informations et rÃ©essayez.');
    } finally {
      this.isSaving.set(false);
    }
  }

  async choisirAvatar(avatarUrl: string): Promise<void> {
    this.isSavingAvatar.set(true);
    this.profileError.set('');
    this.profileMessage.set('');
    try {
      await this.medecinService.selectAvatar(avatarUrl);
      this.profil.update((profile) => profile ? { ...profile, image_url: avatarUrl } : profile);
      this.profileMessage.set('Votre avatar a Ã©tÃ© enregistrÃ©.');
    } catch (error) {
      console.error('Erreur lors de la sÃ©lection de lâ€™avatar mÃ©decin', error);
      this.profileError.set('La sÃ©lection de lâ€™avatar a Ã©chouÃ©. RÃ©essayez.');
    } finally {
      this.isSavingAvatar.set(false);
    }
  }
}
