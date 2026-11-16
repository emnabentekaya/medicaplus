import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RendezVousService, HoraireMedecin } from '../../../../services/rendez-vous.service';

@Component({
  selector: 'app-doctor-disponibilites',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './disponibilites.html',
  styleUrl: './disponibilites.scss'
})
export class DoctorDisponibilites implements OnInit {
  private readonly rdvService = inject(RendezVousService);
  private readonly fb = inject(FormBuilder);

  protected readonly horaires = signal<HoraireMedecin[]>([]);
  protected readonly isLoading = signal(false);

  protected readonly jours = [
    { id: 1, nom: 'Lundi' }, { id: 2, nom: 'Mardi' }, { id: 3, nom: 'Mercredi' },
    { id: 4, nom: 'Jeudi' }, { id: 5, nom: 'Vendredi' }, { id: 6, nom: 'Samedi' }, { id: 7, nom: 'Dimanche' }
  ];

  protected readonly form = this.fb.group({
    jour_semaine: [1, Validators.required],
    heure_debut: ['08:00', Validators.required],
    heure_fin: ['17:00', Validators.required],
    duree_consultation_min: [30, Validators.required]
  });

  ngOnInit() { this.chargerHoraires(); }

  async chargerHoraires() {
    try {
      this.isLoading.set(true);
      this.horaires.set(await this.rdvService.getMesHoraires());
    } catch (e) { console.error(e); } 
    finally { this.isLoading.set(false); }
  }

  async onSubmit() {
    if (this.form.invalid) return;
    if (this.form.value.heure_debut! >= this.form.value.heure_fin!) {
      alert("L'heure de fin doit être après l'heure de début.");
      return;
    }
    try {
      await this.rdvService.ajouterHoraire(this.form.value as any);
      this.chargerHoraires();
    } catch (e) { console.error(e); }
  }

  async supprimer(id?: string) {
    if (id && confirm('Supprimer cette plage horaire ?')) {
      await this.rdvService.supprimerHoraire(id);
      this.chargerHoraires();
    }
  }
}