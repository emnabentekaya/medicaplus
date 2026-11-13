import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Medecin } from '../models/medecin.model';
import { MEDECINS_MOCK } from '../data/mock-data/medecins.mock';

@Injectable({ providedIn: 'root' })
export class MedecinService {
  getMedecins(): Observable<Medecin[]> {
    return of(MEDECINS_MOCK);
  }
}
