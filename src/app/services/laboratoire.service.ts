import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { calculerCreneauxLaboratoire, CreneauLaboratoire, HoraireLaboratoire as HoraireRow } from '../utils/laboratoire';
import { isDoctorProfileAvatarUrl } from '../models/profile-avatar.model';

export interface HoraireLaboratoire extends HoraireRow {
  id?: string;
  laboratoire_id?: string;
  jour_semaine: number;
}

export interface LaboratoirePublic {
  id: string;
  nom: string;
  analyses_proposees: string[];
}

export interface ProfilLaboratoire extends LaboratoirePublic {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  image_url: string | null;
}


export interface MedecinOption {
  id: string;
  nom: string;
  specialite: string;
}

export type StatutDemandeAnalyse = 'a_venir' | 'realisee' | 'resultats_disponibles' | 'annule';

export interface DemandeAnalyse {
  id: string;
  laboratoire_id: string;
  patient_id: string;
  firstName: string;
  lastName: string;
  type_analyse: string;
  date_rdv: string;
  heure_debut: string;
  heure_fin: string;
  statut: StatutDemandeAnalyse;
}

@Injectable({ providedIn: 'root' })
export class LaboratoireService {
  private readonly supabase = inject(SupabaseService);

  async getLaboratoiresPublics(): Promise<LaboratoirePublic[]> {
    const { data, error } = await this.supabase.client
      .from('laboratoires_public')
      .select('id, nom, analyses_proposees')
      .order('nom');
    if (error) throw error;
    return (data ?? []) as LaboratoirePublic[];
  }

  async getMonProfil(): Promise<ProfilLaboratoire> {
    const laboratoireId = await this.getCurrentLaboratoryId();
    const [labResult, profileResult] = await Promise.all([
      this.supabase.client.from('laboratoires').select('id, nom, analyses_proposees').eq('id', laboratoireId).single(),
      this.supabase.client.from('profiles').select('firstName, lastName, email, phoneNumber, image_url').eq('id', laboratoireId).single(),
    ]);
    if (labResult.error) throw labResult.error;
    if (profileResult.error) throw profileResult.error;
    return { ...labResult.data, ...profileResult.data } as ProfilLaboratoire;
  }

  async updateMonProfil(profile: Pick<ProfilLaboratoire, 'firstName' | 'lastName' | 'phoneNumber'>,
    nom: string, analysesProposees: string[]): Promise<void> {
    const laboratoireId = await this.getCurrentLaboratoryId();
    const [profileResult, labResult] = await Promise.all([
      this.supabase.client.from('profiles').update(profile).eq('id', laboratoireId).eq('role', 'laboratoire').select('id').maybeSingle(),
      this.supabase.client.from('laboratoires').update({ nom, analyses_proposees: analysesProposees }).eq('id', laboratoireId).select('id').maybeSingle(),
    ]);
    if (profileResult.error) throw profileResult.error;
    if (labResult.error) throw labResult.error;
    if (!profileResult.data || !labResult.data) throw new Error('Le profil du laboratoire n’a pas pu être mis à jour.');
  }

  async updateMonEmail(email: string): Promise<void> {
    const { error } = await this.supabase.client.auth.updateUser({ email });
    if (error) throw error;
  }

  async selectAvatar(imageUrl: string): Promise<void> {
    if (!isDoctorProfileAvatarUrl(imageUrl)) throw new Error('Avatar indisponible');
    const laboratoireId = await this.getCurrentLaboratoryId();
    const { data, error } = await this.supabase.client.from('profiles')
      .update({ image_url: imageUrl }).eq('id', laboratoireId).eq('role', 'laboratoire').select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('L’avatar du laboratoire n’a pas pu être mis à jour.');
  }

  async getMesHoraires(): Promise<HoraireLaboratoire[]> {
    const id = await this.getCurrentLaboratoryId();
    const { data, error } = await this.supabase.client
      .from('horaires_laboratoire')
      .select('id, laboratoire_id, jour_semaine, heure_debut, heure_fin, duree_analyse_min')
      .eq('laboratoire_id', id)
      .order('jour_semaine', { ascending: true });
    if (error) throw error;
    return (data ?? []) as HoraireLaboratoire[];
  }

  async ajouterHoraire(horaire: Omit<HoraireLaboratoire, 'id' | 'laboratoire_id'>): Promise<void> {
    const laboratoireId = await this.getCurrentLaboratoryId();
    const { error } = await this.supabase.client.from('horaires_laboratoire').insert({
      laboratoire_id: laboratoireId,
      jour_semaine: horaire.jour_semaine,
      heure_debut: horaire.heure_debut,
      heure_fin: horaire.heure_fin,
      duree_analyse_min: horaire.duree_analyse_min,
    });
    if (error) throw error;
  }

  async supprimerHoraire(id: string): Promise<void> {
    const laboratoireId = await this.getCurrentLaboratoryId();
    const { error } = await this.supabase.client.from('horaires_laboratoire')
      .delete().eq('id', id).eq('laboratoire_id', laboratoireId);
    if (error) throw error;
  }

  async getCreneauxDisponibles(laboratoireId: string, date: string): Promise<CreneauLaboratoire[]> {
    const day = new Date(`${date}T12:00:00`).getDay() || 7;
    const [hours, bookings] = await Promise.all([
      this.supabase.client.from('horaires_laboratoire')
        .select('heure_debut, heure_fin, duree_analyse_min')
        .eq('laboratoire_id', laboratoireId).eq('jour_semaine', day),
      this.getCreneauxOccupes(laboratoireId, date),
    ]);
    if (hours.error) throw hours.error;
    if (bookings.error) throw bookings.error;
    const now = new Date();
    return calculerCreneauxLaboratoire(
      (hours.data ?? []) as HoraireRow[], bookings.data ?? [], date,
      this.localDateKey(now), now.getHours() * 60 + now.getMinutes(),
    );
  }

  /**
   * Taken time ranges of a lab on a day. Uses a SECURITY DEFINER RPC (patients
   * cannot read other patients' rows under RLS); falls back to a direct query
   * if that function has not been created yet.
   */
  private async getCreneauxOccupes(laboratoireId: string, date: string) {
    const rpc = await this.supabase.client.rpc('creneaux_occupes_laboratoire', {
      p_laboratoire_id: laboratoireId, p_date: date,
    });
    if (!rpc.error) return { data: (rpc.data ?? []) as { heure_debut: string; heure_fin: string }[], error: null };
    if (rpc.error.code !== 'PGRST202') return { data: null, error: rpc.error };
    return this.supabase.client.from('rendez_vous_laboratoire')
      .select('heure_debut, heure_fin').eq('laboratoire_id', laboratoireId)
      .eq('date_rdv', date).neq('statut', 'annule');
  }

  async reserverCreneau(
    laboratoireId: string,
    typeAnalyse: string,
    date: string,
    creneau: CreneauLaboratoire,
    medecinId: string | null = null,
  ): Promise<void> {
    const { data: { user }, error: authError } = await this.supabase.client.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Utilisateur non connecté');
    const { error } = await this.supabase.client.from('rendez_vous_laboratoire').insert({
      laboratoire_id: laboratoireId,
      patient_id: user.id,
      type_analyse: typeAnalyse,
      date_rdv: date,
      heure_debut: creneau.debut,
      heure_fin: creneau.fin,
      // Only sent when chosen, so booking keeps working even before the
      // medecin_id column migration has been applied.
      ...(medecinId ? { medecin_id: medecinId } : {}),
    });
    if (error) throw error;
  }

  /** Active doctors a patient can link an analysis to. */
  async getMedecinsActifs(): Promise<MedecinOption[]> {
    const { data, error } = await this.supabase.client.from('profiles')
      .select('id, firstName, lastName, doctors!left(specialty)')
      .eq('role', 'medecin').eq('status', 'actif').order('lastName');
    if (error) throw error;
    type Row = { id: string; firstName: string | null; lastName: string | null; doctors: { specialty: string | null } | { specialty: string | null }[] | null };
    return ((data ?? []) as Row[]).map((row) => {
      const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
      return { id: row.id, nom: `Dr ${row.firstName ?? ''} ${(row.lastName ?? '').toUpperCase()}`.trim(), specialite: doctor?.specialty ?? '' };
    });
  }

  async getDemandesAVenir(date: string): Promise<DemandeAnalyse[]> {
    const laboratoireId = await this.getCurrentLaboratoryId();
    const { data, error } = await this.supabase.client.from('demandes_laboratoire')
      .select('id, laboratoire_id, patient_id, firstName, lastName, type_analyse, date_rdv, heure_debut, heure_fin, statut')
      .eq('laboratoire_id', laboratoireId).gte('date_rdv', date)
      .neq('statut', 'annule').order('date_rdv').order('heure_debut');
    if (error) throw error;
    return (data ?? []) as DemandeAnalyse[];
  }

  async marquerRealisee(id: string): Promise<void> {
    const laboratoireId = await this.getCurrentLaboratoryId();
    const { data, error } = await this.supabase.client.from('rendez_vous_laboratoire')
      .update({ statut: 'realisee' }).eq('id', id).eq('laboratoire_id', laboratoireId)
      .eq('statut', 'a_venir').select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('La demande n’est plus en attente ou ne vous appartient pas.');
  }

  private async getCurrentLaboratoryId(): Promise<string> {
    const { data: { user }, error } = await this.supabase.client.auth.getUser();
    if (error) throw error;
    if (!user) throw new Error('Utilisateur non connecté');
    return user.id;
  }

  private localDateKey(value: Date): string {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
}
