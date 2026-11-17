import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';

interface Etape {
  numero: string;
  titre: string;
  description: string;
}

@Component({
  selector: 'app-home',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly etapes: Etape[] = [
    {
      numero: '01',
      titre: 'Choisissez un médecin',
      description: 'Explorez l’annuaire et consultez les spécialités.',
    },
    {
      numero: '02',
      titre: 'Sélectionnez un créneau',
      description: 'Consultez les disponibilités et choisissez une date et une heure.',
    },
    {
      numero: '03',
      titre: 'Retrouvez votre rendez-vous',
      description: 'Connectez-vous à votre espace patient pour confirmer et suivre vos réservations.',
    },
  ];
}
