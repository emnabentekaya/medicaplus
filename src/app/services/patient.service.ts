import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Patient } from '../models/patient.model';
import { PATIENTS_MOCK } from '../data/mock-data/patients.mock';

@Injectable({ providedIn: 'root' })
export class PatientService {
  getPatients(): Observable<Patient[]> {
    return of(PATIENTS_MOCK);
  }
}
