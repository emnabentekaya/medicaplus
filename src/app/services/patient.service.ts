
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Patient } from '../models/patient.model';
import { PATIENTS_MOCK } from '../data/mock-data/patients.mock';
import { SupabaseService } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class PatientService {

  constructor(private supabase: SupabaseService) {}

  // Récupérer les patients fictifs (temporaire)
  getPatients(): Observable<Patient[]> {
    return of(PATIENTS_MOCK);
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
}
