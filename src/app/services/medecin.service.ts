import { Injectable, inject } from '@angular/core';
import { Observable, from, map } from 'rxjs';
import { Medecin } from '../models/medecin.model';
import { isDoctorProfileAvatarUrl } from '../models/profile-avatar.model';
import { SupabaseService } from './supabase.service';

interface ProfileRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  image_url: string | null;
  doctors: { specialty: string } | null;
}

interface MyProfileRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  image_url: string | null;
  doctors: { specialty: string; professionalId: string } | null;
}

@Injectable({ providedIn: 'root' })
export class MedecinService {
  private readonly supabase = inject(SupabaseService);

  async getMyProfile() {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError || !user) {
      throw new Error('Utilisateur non connecté');
    }

    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('id, firstName, lastName, email, phoneNumber, image_url, doctors(specialty, professionalId)')
      .eq('id', user.id)
      .eq('role', 'medecin')
      .single()
      .returns<MyProfileRow>();

    if (error) {
      throw error;
    }

    if (user.email && data.email !== user.email) {
      const { error: updateError } = await this.supabase.client
        .from('profiles')
        .update({ email: user.email })
        .eq('id', user.id)
        .eq('role', 'medecin');

      if (!updateError) data.email = user.email;
    }

    return data;
  }

  getDoctors(): Observable<Medecin[]> {
    return from(
      this.supabase.client
        .from('profiles')
        .select('id, firstName, lastName, email, phoneNumber, image_url, doctors(specialty)')
        .eq('role', 'medecin')
        .eq('status', 'actif')
        .returns<ProfileRow[]>(),
    ).pipe(
      map(({ data, error }) => {
        if (error) {
          throw error;
        }

        if (!data) {
          throw new Error('La liste des médecins est indisponible.');
        }

        return data.map((row) => ({
          id: row.id,
          prenom: row.firstName,
          nom: row.lastName,
          specialite: row.doctors?.specialty ?? '',
          image_url: row.image_url ?? null,
          telephone: row.phoneNumber,
          email: row.email,
        }));
      }),
    );
  }

  async updateMyPhoneNumber(phoneNumber: string): Promise<void> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('profiles')
      .update({ phoneNumber })
      .eq('id', user.id)
      .eq('role', 'medecin')
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new Error('Votre numéro de téléphone n’a pas pu être mis à jour.');
  }

  async updateMyEmail(email: string): Promise<void> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { error } = await this.supabase.client.auth.updateUser({ email });
    if (error) throw error;
  }

  async selectAvatar(avatarUrl: string): Promise<void> {
    if (!isDoctorProfileAvatarUrl(avatarUrl)) {
      throw new Error('Cet avatar n’est pas disponible.');
    }

    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('profiles')
      .update({ image_url: avatarUrl })
      .eq('id', user.id)
      .eq('role', 'medecin')
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new Error('Votre avatar n’a pas pu être enregistré.');
  }
}
