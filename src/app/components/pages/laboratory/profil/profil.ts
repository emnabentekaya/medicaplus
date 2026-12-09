import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DOCTOR_PROFILE_AVATARS } from '../../../../models/profile-avatar.model';
import { LaboratoireService, ProfilLaboratoire } from '../../../../services/laboratoire.service';
import { ProfileAvatarPicker } from '../../../profile-avatar-picker/profile-avatar-picker';
import { AnalysesInput } from '../../../analyses-input/analyses-input';

@Component({
  selector: 'app-laboratory-profile',
  imports: [TitleCasePipe, UpperCasePipe, FormsModule, ProfileAvatarPicker, AnalysesInput],
  templateUrl: './profil.html',
  styleUrl: './profil.scss',
})
export class LaboratoryProfil implements OnInit {
  private readonly laboratoireService = inject(LaboratoireService);
  protected readonly profil = signal<ProfilLaboratoire | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly saving = signal(false);
  protected readonly savingAvatar = signal(false);
  protected readonly isEditing = signal(false);
  protected readonly avatars = DOCTOR_PROFILE_AVATARS;
  protected readonly editFirstName = signal('');
  protected readonly editLastName = signal('');
  protected readonly editEmail = signal('');
  protected readonly editPhoneNumber = signal('');
  protected readonly editLabName = signal('');
  protected readonly editAnalyses = signal<string[]>([]);
  protected readonly message = signal('');
  protected readonly error = signal('');

  ngOnInit(): void { void this.load(); }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(false);
    try {
      const profile = await this.laboratoireService.getMonProfil();
      this.profil.set(profile);
      this.setEditValues(profile);
    } catch (error) {
      console.error('Chargement du profil laboratoire impossible', error);
      this.profil.set(null);
      this.loadError.set(true);
    } finally { this.loading.set(false); }
  }

  protected beginEdit(): void {
    const profile = this.profil();
    if (!profile) return;
    this.setEditValues(profile);
    this.isEditing.set(true);
    this.message.set('');
    this.error.set('');
  }

  protected cancelEdit(): void {
    this.isEditing.set(false);
    this.error.set('');
    if (this.profil()) this.setEditValues(this.profil()!);
  }

  protected async save(): Promise<void> {
    const profile = this.profil();
    if (!profile || this.saving()) return;
    const firstName = this.editFirstName().trim();
    const lastName = this.editLastName().trim();
    const email = this.editEmail().trim();
    const phoneNumber = this.editPhoneNumber().trim();
    const nom = this.editLabName().trim();
    const analyses = [...new Set(this.editAnalyses().map((item) => item.trim()).filter(Boolean))];

    if (!firstName || !lastName || !phoneNumber || nom.length < 2 || analyses.length === 0) {
      this.error.set('Complétez les informations et indiquez au moins une analyse.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.error.set('Saisissez une adresse e-mail valide.');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.message.set('');
    try {
      await this.laboratoireService.updateMonProfil({ firstName, lastName, phoneNumber }, nom, analyses);
      const emailChanged = email !== profile.email;
      if (emailChanged) await this.laboratoireService.updateMonEmail(email);
      await this.load();
      this.isEditing.set(false);
      this.message.set(emailChanged
        ? 'Profil enregistré. Supabase peut demander une confirmation pour le changement d’adresse e-mail.'
        : 'Les informations du laboratoire ont été enregistrées.');
    } catch (error) {
      console.error('Mise à jour du profil laboratoire impossible', error);
      this.error.set('La mise à jour a échoué. Vérifiez les informations et réessayez.');
    } finally { this.saving.set(false); }
  }

  protected async selectAvatar(url: string): Promise<void> {
    this.savingAvatar.set(true);
    this.error.set('');
    this.message.set('');
    try {
      await this.laboratoireService.selectAvatar(url);
      this.profil.update((profile) => profile ? { ...profile, image_url: url } : profile);
      this.message.set('Votre avatar a été enregistré.');
    } catch (error) {
      console.error('Enregistrement de l’avatar laboratoire impossible', error);
      this.error.set('L’avatar n’a pas pu être enregistré. Réessayez.');
    } finally { this.savingAvatar.set(false); }
  }

  private setEditValues(profile: ProfilLaboratoire): void {
    this.editFirstName.set(profile.firstName ?? '');
    this.editLastName.set(profile.lastName ?? '');
    this.editEmail.set(profile.email ?? '');
    this.editPhoneNumber.set(profile.phoneNumber ?? '');
    this.editLabName.set(profile.nom);
    this.editAnalyses.set([...profile.analyses_proposees]);
  }
}
