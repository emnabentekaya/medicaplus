
import { Injectable, inject } from '@angular/core';
import { Observable, from } from 'rxjs';
import { Patient } from '../models/patient.model';
import { SupabaseService } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class PatientService {

  private readonly supabase = inject(SupabaseService);

  // Récupérer les patients du médecin connecté
  getPatients(): Observable<Patient[]> {
    return from(this.loadPatients());
  }

  // Récupérer le profil du patient connecté
  async getMyProfile() {
    const { data: { user }, error: authError } =
      await this.supabase.client.auth.getUser();

    if (authError || !user) {
      throw new Error('Utilisateur non connecté');
    }

    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .eq('role', 'patient')
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  // Récupérer les informations d'un patient précis
  async getPatientInfo(patientId: string): Promise<Patient | null> {
    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('id, firstName, lastName, email, phoneNumber, image_url')
      .eq('id', patientId)
      .eq('role', 'patient')
      .single();

    if (error || !data) {
      console.error('Erreur récupération patient :', error);
      return null;
    }

    return {
      id: data.id,
      prenom: data.firstName ?? '',
      nom: data.lastName ?? '',
      email: data.email ?? '',
      telephone: data.phoneNumber ?? '',
      image_url: data.image_url ?? null,
      nombreRendezVous: 0,
      prochainRendezVous: null,
    };
  }

  // Charger les patients à partir des rendez-vous du médecin
  private async loadPatients(): Promise<Patient[]> {

    const { data: { user }, error: authError } =
      await this.supabase.client.auth.getUser();

    if (authError || !user) {
      console.error('Utilisateur non connecté :', authError);
      return [];
    }

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .select(`
        date_rdv,
        statut,
        patient:profiles!rendez_vous_patient_id_fkey(
          id,
          firstName,
          lastName,
          email,
          phoneNumber,
          image_url
        )
      `)
      .eq('medecin_id', user.id);

    if (error || !data) {
      console.error('Erreur lors du chargement des patients :', error);
      return [];
    }

    const today = new Date().toISOString().slice(0, 10);

    const patients = new Map<string, Patient>();

    for (const rdv of data as any[]) {

      const profil = rdv.patient;

      if (!profil) {
        continue;
      }

      const estAVenir =
        rdv.statut === 'confirme' && rdv.date_rdv >= today;

      const existant = patients.get(profil.id);

      if (existant) {

        existant.nombreRendezVous += 1;

        if (
          estAVenir &&
          (
            !existant.prochainRendezVous ||
            rdv.date_rdv < existant.prochainRendezVous
          )
        ) {
          existant.prochainRendezVous = rdv.date_rdv;
        }

        continue;
      }

      patients.set(profil.id, {
        id: profil.id,
        prenom: profil.firstName ?? '',
        nom: profil.lastName ?? '',
        email: profil.email ?? '',
        telephone: profil.phoneNumber ?? '',
        image_url: profil.image_url ?? null,
        nombreRendezVous: 1,
        prochainRendezVous: estAVenir ? rdv.date_rdv : null,
      });
    }

    return Array.from(patients.values());
  }

  // Modifier les informations du profil du patient
  async updateMyProfile(
    firstName: string,
    lastName: string,
    phoneNumber: string
  ) {

    const { data: { user }, error: authError } =
      await this.supabase.client.auth.getUser();

    if (authError || !user) {
      throw new Error('Utilisateur non connecté');
    }

    const { data, error } = await this.supabase.client
      .from('profiles')
      .update({
        firstName: firstName,
        lastName: lastName,
        phoneNumber: phoneNumber
      })
      .eq('id', user.id)
      .eq('role', 'patient')
      .select()
      .single();

    if (error) {
      console.error('Erreur Supabase détaillée :', JSON.stringify(error, null, 2));
      throw error;
    }

    return data;
  }

  // Upload/suppression de photo personnelle désactivés (nécessitent des policies RLS Storage)
  // async uploadProfilePhoto(file: File): Promise<string> {

  //   const { data: { user }, error: authError } =
  //     await this.supabase.client.auth.getUser();

  //   if (authError || !user) {
  //     throw new Error('Utilisateur non connecté');
  //   }

  //   if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
  //     throw new Error('Format accepté : JPG, PNG ou WEBP');
  //   }

  //   if (file.size > 2 * 1024 * 1024) {
  //     throw new Error('La photo ne doit pas dépasser 2 Mo');
  //   }

  //   const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  //   const filePath = `${user.id}/avatar.${extension}`;

  //   const { error: uploadError } = await this.supabase.client.storage
  //     .from('profile-photos')
  //     .upload(filePath, file, { upsert: true });

  //   if (uploadError) {
  //     throw uploadError;
  //   }

  //   const { data } = this.supabase.client.storage
  //     .from('profile-photos')
  //     .getPublicUrl(filePath);

  //   const imageUrl = data.publicUrl;

  //   const { error: updateError } = await this.supabase.client
  //     .from('profiles')
  //     .update({ image_url: imageUrl })
  //     .eq('id', user.id)
  //     .eq('role', 'patient');

  //   if (updateError) {
  //     throw updateError;
  //   }

  //   return imageUrl;
  // }

  // async deleteProfilePhoto() {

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

  //   if (files?.length) {

  //     const paths = files.map(file => `${user.id}/${file.name}`);

  //     const { error: deleteError } =
  //       await this.supabase.client.storage
  //         .from('profile-photos')
  //         .remove(paths);

  //     if (deleteError) {
  //       throw deleteError;
  //     }
  //   }

  //   const { error } = await this.supabase.client
  //     .from('profiles')
  //     .update({ image_url: null })
  //     .eq('id', user.id)
  //     .eq('role', 'patient');

  //   if (error) {
  //     throw error;
  //   }
  // }

  // Choisir un avatar proposé par MédicaPlus
  async selectAvatar(avatarUrl: string) {

    const { data: { user }, error: authError } =
      await this.supabase.client.auth.getUser();

    if (authError || !user) {
      throw new Error('Utilisateur non connecté');
    }

    const { error } = await this.supabase.client
      .from('profiles')
      .update({ image_url: avatarUrl })
      .eq('id', user.id)
      .eq('role', 'patient');

    if (error) {
      throw error;
    }
  }
}
