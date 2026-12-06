
import { Injectable, inject, signal } from '@angular/core';
import { Observable, from } from 'rxjs';
import { Patient } from '../models/patient.model';
import { isPatientProfileAvatarUrl } from '../models/profile-avatar.model';
import { SupabaseService } from './supabase.service';

interface PatientProfileRow {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phoneNumber: string | null;
  image_url: string | null;
}

interface RendezVousPatientRow {
  date_rdv: string;
  statut: string;
  patient: PatientProfileRow | PatientProfileRow[] | null;
}

@Injectable({
  providedIn: 'root'
})
export class PatientService {

  private readonly supabase = inject(SupabaseService);
  readonly profileAvatar = signal<string | null>(null);

  // Récupérer les patients du médecin connecté, à partir de ses rendez-vous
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
      .select('firstName, lastName, email, phoneNumber, image_url')
      .eq('id', user.id)
      .eq('role', 'patient')
      .single();

    if (error) {
      throw error;
    }

    this.profileAvatar.set(data.image_url ?? null);
    return data;
  }

  // Récupérer les infos d'un patient précis (dossier côté médecin)
  async getPatientInfo(patientId: string): Promise<Patient | null> {
    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('id, firstName, lastName, email, phoneNumber, image_url')
      .eq('id', patientId)
      .eq('role', 'patient')
      .single();

    if (error || !data) {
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

  private async loadPatients(): Promise<Patient[]> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('rendez_vous')
      .select('date_rdv, statut, patient:profiles!rendez_vous_patient_id_fkey(id, firstName, lastName, email, phoneNumber, image_url)')
      .eq('medecin_id', user.id);

    if (error) throw error;
    if (!data) throw new Error('Impossible de charger les patients.');

    const now = new Date();
    const today = `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}-${`${now.getDate()}`.padStart(2, '0')}`;
    const patients = new Map<string, Patient>();

    for (const rdv of data as RendezVousPatientRow[]) {
      const profil = Array.isArray(rdv.patient) ? rdv.patient[0] : rdv.patient;
      if (!profil) {
        continue;
      }

      const estAVenir = rdv.statut === 'confirme' && rdv.date_rdv >= today;
      const existant = patients.get(profil.id);

      if (existant) {
        existant.nombreRendezVous += 1;
        if (estAVenir && (!existant.prochainRendezVous || rdv.date_rdv < existant.prochainRendezVous)) {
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

  async updateMyProfile(firstName: string, lastName: string, phoneNumber: string) {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('profiles')
      .update({ firstName, lastName, phoneNumber })
      .eq('id', user.id)
      .eq('role', 'patient')
      .select('firstName, lastName, email, phoneNumber, image_url')
      .single();

    if (error) throw error;
    return data;
  }

  async selectAvatar(avatarUrl: string): Promise<void> {
    if (!isPatientProfileAvatarUrl(avatarUrl)) {
      throw new Error('Cet avatar n’est pas disponible.');
    }

    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');

    const { data, error } = await this.supabase.client
      .from('profiles')
      .update({ image_url: avatarUrl })
      .eq('id', user.id)
      .eq('role', 'patient')
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new Error('Votre avatar n’a pas pu être enregistré.');
    this.profileAvatar.set(avatarUrl);
  }
}
