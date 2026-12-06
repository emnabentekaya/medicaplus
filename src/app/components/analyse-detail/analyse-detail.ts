import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Analyse, RoleAnalyse, STATUT_ANALYSE_LABELS } from '../../models/analyse.model';
import { AnalyseService } from '../../services/analyse.service';
import { LaboratoireService } from '../../services/laboratoire.service';

const BACK_LINKS: Record<RoleAnalyse, { url: string; label: string }> = {
  laboratoire: { url: '/laboratoire/analyses', label: 'Résultats d’analyses' },
  medecin: { url: '/medecin/analyses', label: 'Analyses de mes patients' },
  patient: { url: '/patient/analyses', label: 'Mes analyses' },
};

/**
 * One analysis, seen by the lab (publishes the result), the linked doctor
 * (writes a medical review) or the patient (reads both). Role comes from
 * the route's `data.role`.
 */
@Component({
  selector: 'app-analyse-detail',
  imports: [RouterLink],
  templateUrl: './analyse-detail.html',
  styleUrl: './analyse-detail.scss',
})
export class AnalyseDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly analyseService = inject(AnalyseService);
  private readonly laboratoireService = inject(LaboratoireService);

  protected readonly role = (this.route.snapshot.data['role'] ?? 'patient') as RoleAnalyse;
  protected readonly back = BACK_LINKS[this.role];
  private readonly id = this.route.snapshot.paramMap.get('id') ?? '';

  protected readonly analyse = signal<Analyse | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly resultUrl = signal<string | null>(null);
  protected readonly resultUrlError = signal(false);

  // Lab
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly uploading = signal(false);
  protected readonly uploadError = signal('');
  protected readonly uploadSuccess = signal(false);
  protected readonly marking = signal(false);
  protected readonly markError = signal(false);

  // Doctor
  protected readonly editingReview = signal(false);
  protected readonly reviewDraft = signal('');
  protected readonly savingReview = signal(false);
  protected readonly reviewError = signal(false);
  protected readonly reviewSaved = signal(false);

  protected readonly hasResult = computed(() => {
    const a = this.analyse();
    return !!a && a.statut === 'resultats_disponibles' && !!a.resultat_path;
  });
  protected readonly isImage = computed(() => /\.(png|jpe?g|webp)$/i.test(this.analyse()?.resultat_path ?? ''));
  protected readonly canUpload = computed(() => {
    const statut = this.analyse()?.statut;
    return this.role === 'laboratoire' && (statut === 'realisee' || statut === 'resultats_disponibles');
  });

  constructor() { void this.load(); }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(false);
    try {
      const analyse = await this.analyseService.getAnalyse(this.id, this.role);
      this.analyse.set(analyse);
      await this.loadResultUrl();
    } catch (error) {
      console.error('Chargement de l’analyse impossible', error);
      this.loadError.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  private async loadResultUrl(): Promise<void> {
    this.resultUrl.set(null);
    this.resultUrlError.set(false);
    const path = this.analyse()?.resultat_path;
    if (!path || !this.hasResult()) return;
    try { this.resultUrl.set(await this.analyseService.getUrlResultat(path)); }
    catch (error) {
      console.error('Lien du résultat indisponible', error);
      this.resultUrlError.set(true);
    }
  }

  // ---- Lab -----------------------------------------------------------------
  protected async markAsRealized(): Promise<void> {
    const analyse = this.analyse();
    if (!analyse || this.marking()) return;
    this.marking.set(true);
    this.markError.set(false);
    try {
      await this.laboratoireService.marquerRealisee(analyse.id);
      await this.load();
    } catch (error) {
      console.error('Mise à jour impossible', error);
      this.markError.set(true);
    } finally {
      this.marking.set(false);
    }
  }

  protected fileChosen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.uploadSuccess.set(false);
    this.uploadError.set('');
    if (!file) { this.selectedFile.set(null); return; }
    const invalid = this.analyseService.validerFichierResultat(file);
    if (invalid) {
      this.uploadError.set(invalid);
      this.selectedFile.set(null);
      input.value = '';
      return;
    }
    this.selectedFile.set(file);
  }

  protected async upload(input: HTMLInputElement): Promise<void> {
    const analyse = this.analyse();
    const file = this.selectedFile();
    if (!analyse || !file || this.uploading()) return;
    this.uploading.set(true);
    this.uploadError.set('');
    this.uploadSuccess.set(false);
    try {
      await this.analyseService.uploaderResultat(analyse, file);
      this.selectedFile.set(null);
      input.value = '';
      this.uploadSuccess.set(true);
      await this.load();
    } catch (error) {
      console.error('Publication du résultat impossible', JSON.stringify(error), error);
      // Storage errors are Error instances, PostgREST errors are plain objects.
      const { message, code } = (error ?? {}) as { message?: string; code?: string };
      this.uploadError.set(message
        ? `La publication a échoué : ${message}${code ? ` [${code}]` : ''}`
        : 'La publication a échoué. Réessayez.');
    } finally {
      this.uploading.set(false);
    }
  }

  // ---- Doctor --------------------------------------------------------------
  protected startReview(): void {
    this.reviewDraft.set(this.analyse()?.avis_medecin ?? '');
    this.reviewError.set(false);
    this.reviewSaved.set(false);
    this.editingReview.set(true);
  }

  protected cancelReview(): void {
    this.editingReview.set(false);
    this.reviewError.set(false);
  }

  protected async saveReview(): Promise<void> {
    const analyse = this.analyse();
    if (!analyse || this.savingReview()) return;
    this.savingReview.set(true);
    this.reviewError.set(false);
    try {
      await this.analyseService.enregistrerAvis(analyse.id, this.reviewDraft());
      this.editingReview.set(false);
      this.reviewSaved.set(true);
      await this.load();
    } catch (error) {
      console.error('Enregistrement de l’avis impossible', error);
      this.reviewError.set(true);
    } finally {
      this.savingReview.set(false);
    }
  }

  // ---- Formatting ----------------------------------------------------------
  protected statusLabel(statut: Analyse['statut']): string { return STATUT_ANALYSE_LABELS[statut]; }

  protected formatDate(date: string): string {
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      .format(new Date(`${date}T12:00:00`));
  }

  protected formatDateTime(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      .format(new Date(value));
  }

  protected formatSize(bytes: number): string {
    return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} Ko` : `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
  }
}
