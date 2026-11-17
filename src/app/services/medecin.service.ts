
import { Injectable, inject } from '@angular/core';
import { Observable, from, map } from 'rxjs';
import { Medecin } from '../models/medecin.model';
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
  doctors: {
    specialty: string;
    professionalId: string;
  } | null;
}

@Injectable({ providedIn: 'root' })
export class MedecinService {
  private readonly supabase = inject(SupabaseService);

  // Récupérer le profil du médecin connecté
  async getMyProfile(): Promise<MyProfileRow> {
    const { data: { user }, error: authError } =
      await this.supabase.client.auth.getUser();

    if (authError || !user) {
      throw new Error('Utilisateur non connecté');
    }

    const { data, error } = await this.supabase.client
      .from('profiles')
      .select(
        'id, firstName, lastName, email, phoneNumber, image_url, doctors(specialty, professionalId)'
      )
      .eq('id', user.id)
      .eq('role', 'medecin')
      .single()
      .returns<MyProfileRow>();

    if (error) {
      throw error;
    }

    // Synchroniser l'email après confirmation dans Supabase Auth
    if (user.email && data.email !== user.email) {
      const { error: updateError } = await this.supabase.client
        .from('profiles')
        .update({ email: user.email })
        .eq('id', user.id)
        .eq('role', 'medecin');

      if (!updateError) {
        data.email = user.email;
      }
    }

    return data;
  }

  // Récupérer la liste des médecins
  getDoctors(): Observable<Medecin[]> {
    return from(
      this.supabase.client
        .from('profiles')
        .select(`
          id,
          firstName,
          lastName,
          email,
          phoneNumber,
          image_url,
          doctors(specialty)
        `)
        .eq('role', 'medecin')
        .eq('status', 'actif')
        .returns<ProfileRow[]>()
    ).pipe(
      map(({ data, error }) => {
        if (error || !data) {
          console.error('Erreur récupération médecins :', error);
          return [];
        }

        return data.map((row) => ({
          id: row.id,
          prenom: row.firstName,
          nom: row.lastName,
          specialite: row.doctors?.specialty ?? '',
          telephone: row.phoneNumber,
          email: row.email,
          image_url: row.image_url ?? null,
        }));
      })
    );
  }

  // Modifier le téléphone
  async updateMyPhoneNumber(phoneNumber: string): Promise<void> {
    const { data: { user }, error: authError } =
      await this.supabase.client.auth.getUser();

    if (authError || !user) {
      throw new Error('Utilisateur non connecté');
    }

    const { error } = await this.supabase.client
      .from('profiles')
      .update({ phoneNumber })
      .eq('id', user.id)
      .eq('role', 'medecin');

    if (error) {
      throw error;
    }
  }

  // Demander le changement d'adresse email
  async updateMyEmail(email: string): Promise<void> {
    const { data: { user }, error: authError } =
      await this.supabase.client.auth.getUser();

    if (authError || !user) {
      throw new Error('Utilisateur non connecté');
    }

    const { error } = await this.supabase.client.auth.updateUser({
      email
    });

    if (error) {
      throw error;
    }
  }

  // Upload d'une photo personnelle désactivé (nécessite des policies RLS Storage)
  // async uploadProfilePhoto(file: File): Promise<string> {
  //   const { data: { user }, error: authError } =
  //     await this.supabase.client.auth.getUser();

  //   if (authError || !user) {
  //     throw new Error('Utilisateur non connecté');
  //   }

  //   const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  //   if (!allowedTypes.includes(file.type)) {
  //     throw new Error('Format accepté : JPG, PNG ou WEBP.');
  //   }

  //   if (file.size > 2 * 1024 * 1024) {
  //     throw new Error('La photo ne doit pas dépasser 2 Mo.');
  //   }

  //   const extension = file.name.split('.').pop()?.toLowerCase() || 'png';
  //   const filePath = `${user.id}/avatar.${extension}`;

  //   const { error: uploadError } = await this.supabase.client.storage
  //     .from('profile-photos')
  //     .upload(filePath, file, {
  //       upsert: true,
  //       contentType: file.type
  //     });

  //   if (uploadError) {
  //     throw uploadError;
  //   }

  //   const { data } = this.supabase.client.storage
  //     .from('profile-photos')
  //     .getPublicUrl(filePath);

  //   const imageUrl = `${data.publicUrl}?t=${Date.now()}`;

  //   const { error: updateError } = await this.supabase.client
  //     .from('profiles')
  //     .update({ image_url: imageUrl })
  //     .eq('id', user.id)
  //     .eq('role', 'medecin');

  //   if (updateError) {
  //     throw updateError;
  //   }

  //   return imageUrl;
  // }

  // Choisir un avatar de la galerie
  async selectAvatar(avatarUrl: string): Promise<void> {
    const { data: { user }, error: authError } =
      await this.supabase.client.auth.getUser();

    if (authError || !user) {
      throw new Error('Utilisateur non connecté');
    }

    const { error } = await this.supabase.client
      .from('profiles')
      .update({ image_url: avatarUrl })
      .eq('id', user.id)
      .eq('role', 'medecin');

    if (error) {
      throw error;
    }
  }

  // async deleteProfilePhoto(): Promise<void> {
  //   const { data: { user }, error: authError } =
  //     await this.supabase.client.auth.getUser();

  //   if (authError || !user) {
  //     throw new Error('Utilisateur non connecté');
  //   }

  //   const { data: files, error: listError } =
  //     await this.supabase.client.storage
  //       .from('profile-photos')
  //       .list(user.id);

  //   if (listError) {
  //     throw listError;
  //   }

  //   const avatarFiles = (files || [])
  //     .filter(file => /^avatar\.(jpg|jpeg|png|webp)$/i.test(file.name))
  //     .map(file => `${user.id}/${file.name}`);

  //   if (avatarFiles.length > 0) {
  //     const { error: deleteError } = await this.supabase.client.storage
  //       .from('profile-photos')
  //       .remove(avatarFiles);

  //     if (deleteError) {
  //       throw deleteError;
  //     }
  //   }

  //   const { error } = await this.supabase.client
  //     .from('profiles')
  //     .update({ image_url: null })
  //     .eq('id', user.id)
  //     .eq('role', 'medecin');

  //   if (error) {
  //     throw error;
  //   }
  // }
}
