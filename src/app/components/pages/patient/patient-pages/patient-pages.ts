
import { Component, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-patient-pages',
  standalone: true,
  templateUrl: './patient-pages.html',
  styleUrl: './patient-pages.scss'
})
export class PatientPages {

  page = signal('');

  constructor(private route: ActivatedRoute) {
    this.route.data.subscribe(data => {
      this.page.set(data['page']);
    });
  }

  get title(): string {
    const titles: Record<string, string> = {
      'rendez-vous': 'Mes rendez-vous',
      'consultations': 'Mes consultations',
      'resultats': 'Mes résultats médicaux',
      'profil': 'Mon profil'
    };

    return titles[this.page()] || 'Mon espace';
  }

  get description(): string {
    const descriptions: Record<string, string> = {
      'rendez-vous': 'Consultez et gérez vos rendez-vous médicaux.',
      'consultations': 'Retrouvez votre historique de consultations.',
      'resultats': 'Consultez vos résultats d’analyses médicales.',
      'profil': 'Consultez vos informations personnelles.'
    };

    return descriptions[this.page()] || '';
  }
}
