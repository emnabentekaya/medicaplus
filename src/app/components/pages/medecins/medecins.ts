import { Component, inject } from '@angular/core';
import { AsyncPipe, TitleCasePipe, UpperCasePipe } from '@angular/common';
import { MedecinService } from '../../../services/medecin.service';

@Component({
  selector: 'app-medecins',
  imports: [AsyncPipe, TitleCasePipe, UpperCasePipe],
  templateUrl: './medecins.html',
  styleUrl: './medecins.scss',
})
export class Medecins {
  private readonly medecinService = inject(MedecinService);

  protected readonly medecins$ = this.medecinService.getDoctors();
}
