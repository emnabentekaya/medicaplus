import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import {
  Analyse,
  ANALYSE_COLUMNS,
  RESULTAT_TAILLE_MAX,
  RESULTAT_TYPES_ACCEPTES,
  RoleAnalyse,
} from '../models/analyse.model';

const BUCKET = 'analysis-results';

type AnalyseRow = Omit<Analyse, 'laboratoireNom' | 'patientNom' | 'medecinNom' | 'medecinSpecialite'>;

interface NomRow { id: string; firstName: string | null; lastName: string | null }
interface MedecinRow extends NomRow { doctors: { specialty: string | null } | { specialty: string | null }[] | null }

/**
 * Lab analysis results workflow, shared by the three roles involved.
 * Every query is additionally scoped by RLS (see supabase/migrations).
 */
@Injectable({ providedIn: 'root' })
export class AnalyseService {
  private readonly supabase = inject(SupabaseService);

  async getAnalyse(id: string, role: RoleAnalyse): Promise<Analyse | null> {
    const { data, error } = await this.supabase.client.from('rendez_vous_laboratoire')
      .select(ANALYSE_COLUMNS).eq('id', id).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const [analyse] = await this.enrichir([data as unknown as AnalyseRow], role);
    return analyse;
  }

  /** All the patient's lab bookings, most recent first. */
  async getAnalysesPatient(): Promise<Analyse[]> {
    const uid = await this.currentUserId();
    const { data, error } = await this.supabase.client.from('rendez_vous_laboratoire')
      .select(ANALYSE_COLUMNS).eq('patient_id', uid)
      .order('date_rdv', { ascending: false }).order('heure_debut', { ascending: false });
    if (error) throw error;
    return this.enrichir((data ?? []) as unknown as AnalyseRow[], 'patient');
  }

  /** Upcoming lab appointments of the patient, soonest first. */
  async getProchainesAnalysesPatient(today: string): Promise<Analyse[]> {
    const uid = await this.currentUserId();
    const { data, error } = await this.supabase.client.from('rendez_vous_laboratoire')
      .select(ANALYSE_COLUMNS).eq('patient_id', uid).eq('statut', 'a_venir').gte('date_rdv', today)
      .order('date_rdv').order('heure_debut');
    if (error) throw error;
    return this.enrichir((data ?? []) as unknown as AnalyseRow[], 'patient');
  }

  /** Analyses a patient linked to the current doctor. */
  async getAnalysesMedecin(): Promise<Analyse[]> {
    const uid = await this.currentUserId();
    const { data, error } = await this.supabase.client.from('rendez_vous_laboratoire')
      .select(ANALYSE_COLUMNS).eq('medecin_id', uid).neq('statut', 'annule')
      .order('date_rdv', { ascending: false });
    if (error) throw error;
    return this.enrichir((data ?? []) as unknown as AnalyseRow[], 'medecin');
  }

  /** Performed analyses of the current lab (awaiting or with a published result). */
  async getAnalysesLaboratoire(): Promise<Analyse[]> {
    const uid = await this.currentUserId();
    const { data, error } = await this.supabase.client.from('rendez_vous_laboratoire')
      .select(ANALYSE_COLUMNS).eq('laboratoire_id', uid).in('statut', ['realisee', 'resultats_disponibles'])
      .order('date_rdv', { ascending: false }).order('heure_debut', { ascending: false });
    if (error) throw error;
    return this.enrichir((data ?? []) as unknown as AnalyseRow[], 'laboratoire');
  }

  /** Short-lived link to a private result file. */
  async getUrlResultat(path: string): Promise<string> {
    const { data, error } = await this.supabase.client.storage.from(BUCKET).createSignedUrl(path, 600);
    if (error) throw error;
    return data.signedUrl;
  }

  validerFichierResultat(file: File): string | null {
    if (!RESULTAT_TYPES_ACCEPTES.includes(file.type)) return 'Format non accepté : PDF, JPG, PNG ou WebP uniquement.';
    if (file.size > RESULTAT_TAILLE_MAX) return 'Le fichier dépasse 10 Mo.';
    return null;
  }

  /**
   * Lab: upload the result file then publish it on the booking
   * (statut → resultats_disponibles). Replaces any previous file.
   */
  async uploaderResultat(analyse: Analyse, file: File): Promise<void> {
    const invalid = this.validerFichierResultat(file);
    if (invalid) throw new Error(invalid);
    const laboratoireId = await this.currentUserId();
    if (analyse.laboratoire_id !== laboratoireId) throw new Error('Cette analyse ne vous appartient pas.');

    const extension = (file.name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const path = `${laboratoireId}/${analyse.id}/${Date.now()}.${extension}`;
    const storage = this.supabase.client.storage.from(BUCKET);

    const { error: uploadError } = await storage.upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) throw uploadError;

    const { data, error } = await this.supabase.client.from('rendez_vous_laboratoire')
      .update({
        resultat_path: path,
        resultat_nom: file.name,
        resultat_publie_le: new Date().toISOString(),
        statut: 'resultats_disponibles',
      })
      .eq('id', analyse.id).eq('laboratoire_id', laboratoireId)
      .in('statut', ['realisee', 'resultats_disponibles'])
      .select('id').maybeSingle();

    if (error || !data) {
      await storage.remove([path]);
      throw error ?? new Error('L’analyse doit être marquée réalisée avant de publier un résultat.');
    }
    if (analyse.resultat_path && analyse.resultat_path !== path) {
      const { error: removeError } = await storage.remove([analyse.resultat_path]);
      if (removeError) console.warn('Ancien résultat non supprimé', removeError);
    }
  }

  /** Doctor: save (or clear) the medical review of a linked analysis. */
  async enregistrerAvis(id: string, avis: string): Promise<void> {
    const medecinId = await this.currentUserId();
    const { data, error } = await this.supabase.client.from('rendez_vous_laboratoire')
      .update({ avis_medecin: avis.trim() || null })
      .eq('id', id).eq('medecin_id', medecinId).eq('statut', 'resultats_disponibles')
      .select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Les résultats ne sont pas disponibles ou l’analyse ne vous est pas liée.');
  }

  private async enrichir(rows: AnalyseRow[], role: RoleAnalyse): Promise<Analyse[]> {
    if (!rows.length) return [];
    const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => !!v))];
    const labIds = unique(rows.map((r) => r.laboratoire_id));
    const medecinIds = unique(rows.map((r) => r.medecin_id));
    const patientIds = unique(rows.map((r) => r.patient_id));

    const [labs, medecins, patients] = await Promise.all([
      this.safe(async () => {
        const { data, error } = await this.supabase.client.from('laboratoires_public').select('id, nom').in('id', labIds);
        if (error) throw error;
        return new Map((data ?? []).map((l: { id: string; nom: string }) => [l.id, l.nom]));
      }),
      this.safe(async () => {
        if (!medecinIds.length) return new Map<string, { nom: string; specialite: string }>();
        const { data, error } = await this.supabase.client.from('profiles')
          .select('id, firstName, lastName, doctors!left(specialty)').in('id', medecinIds);
        if (error) throw error;
        return new Map(((data ?? []) as MedecinRow[]).map((m) => {
          const doctor = Array.isArray(m.doctors) ? m.doctors[0] : m.doctors;
          return [m.id, { nom: `Dr ${this.nomComplet(m)}`, specialite: doctor?.specialty ?? '' }];
        }));
      }),
      this.safe(async () => {
        // The lab cannot read patient profiles directly; the demandes view exposes names.
        const query = role === 'laboratoire'
          ? this.supabase.client.from('demandes_laboratoire').select('id, patient_id, firstName, lastName').in('id', rows.map((r) => r.id))
          : this.supabase.client.from('profiles').select('id, firstName, lastName').in('id', patientIds);
        const { data, error } = await query;
        if (error) throw error;
        return new Map(((data ?? []) as (NomRow & { patient_id?: string })[])
          .map((p) => [p.patient_id ?? p.id, this.nomComplet(p)]));
      }),
    ]);

    return rows.map((row) => ({
      ...row,
      laboratoireNom: labs?.get(row.laboratoire_id) ?? 'Laboratoire',
      patientNom: patients?.get(row.patient_id) ?? 'Patient',
      medecinNom: row.medecin_id ? medecins?.get(row.medecin_id)?.nom ?? 'Médecin' : '',
      medecinSpecialite: row.medecin_id ? medecins?.get(row.medecin_id)?.specialite ?? '' : '',
    }));
  }

  private nomComplet(row: NomRow): string {
    const first = (row.firstName ?? '').trim();
    const last = (row.lastName ?? '').trim().toUpperCase();
    return [first.charAt(0).toUpperCase() + first.slice(1), last].filter(Boolean).join(' ');
  }

  private async safe<T>(load: () => Promise<T>): Promise<T | null> {
    try { return await load(); }
    catch (error) { console.warn('Noms d’affichage indisponibles', error); return null; }
  }

  private async currentUserId(): Promise<string> {
    const { data: { user }, error } = await this.supabase.client.auth.getUser();
    if (error) throw error;
    if (!user) throw new Error('Utilisateur non connecté');
    return user.id;
  }
}
