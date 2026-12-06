import { TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { CompteProfessionnel, StatutCompteProfessionnel } from '../models/compte-professionnel.model';
import { SupabaseService } from './supabase.service';
import { UtilisateurService } from './utilisateur.service';

const titleCase = new TitleCasePipe();
const upperCase = new UpperCasePipe();

interface ProfileRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  created_at: string;
  role: 'medecin' | 'laboratoire';
  doctors: { specialty: string; professionalId: string } | null;
  laboratoires: { nom: string; analyses_proposees: string[] } | null;
}

@Injectable({ providedIn: 'root' })
export class CompteProfessionnelService {
  private readonly supabase = inject(SupabaseService);
  private readonly utilisateurService = inject(UtilisateurService);

  private readonly comptesEnAttenteSignal = signal<CompteProfessionnel[]>([]);
  private readonly comptesRejetesSignal = signal<CompteProfessionnel[]>([]);

  readonly comptesEnAttente = this.comptesEnAttenteSignal.asReadonly();
  readonly comptesRejetes = this.comptesRejetesSignal.asReadonly();

  async chargerComptesEnAttente(): Promise<void> {
    this.comptesEnAttenteSignal.set(await this.fetchByStatus('en_attente', true));
  }

  async chargerComptesRejetes(): Promise<void> {
    this.comptesRejetesSignal.set(await this.fetchByStatus('refuse', false));
  }

  async approve(id: string): Promise<void> {
    const { error } = await this.supabase.client.from('profiles').update({ status: 'actif' }).eq('id', id);
    if (!error) {
      this.comptesEnAttenteSignal.update((liste) => liste.filter((compte) => compte.id !== id));
      void this.utilisateurService.charger();
    }
  }

  async reject(id: string): Promise<void> {
    const { error } = await this.supabase.client.from('profiles').update({ status: 'refuse' }).eq('id', id);
    if (!error) {
      this.comptesEnAttenteSignal.update((liste) => liste.filter((compte) => compte.id !== id));
      void this.chargerComptesRejetes();
    }
  }

  private async fetchByStatus(
    statut: StatutCompteProfessionnel,
    ascending: boolean,
  ): Promise<CompteProfessionnel[]> {
    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('id, firstName, lastName, email, phoneNumber, created_at, role, doctors(specialty, professionalId), laboratoires(nom, analyses_proposees)')
      .eq('status', statut)
      .in('role', ['medecin', 'laboratoire'])
      .order('created_at', { ascending })
      .returns<ProfileRow[]>();

    if (error || !data) {
      return [];
    }

    return data.map((row) => ({
      id: row.id,
      type: row.role as 'medecin' | 'laboratoire',
      nom: row.role === 'laboratoire'
        ? row.laboratoires?.nom ?? `Laboratoire ${titleCase.transform(row.lastName)}`
        : `Dr ${titleCase.transform(row.firstName)} ${upperCase.transform(row.lastName)}`,
      email: row.email,
      telephone: row.phoneNumber,
      specialiteOuAnalyses: row.role === 'laboratoire'
        ? (row.laboratoires?.analyses_proposees ?? []).join(', ')
        : row.doctors?.specialty ?? '',
      dateDemande: row.created_at.slice(0, 10),
      statut,
    }));
  }
}
