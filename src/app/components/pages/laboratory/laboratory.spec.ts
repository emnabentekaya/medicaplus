import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LaboratoireService } from '../../../services/laboratoire.service';
import { LaboratoryDashboard } from './laboratory';

describe('LaboratoryDashboard', () => {
  it('displays upcoming bookings across multiple dates, not only today', async () => {
    const requests = [
      {
        id: 'request-1', laboratoire_id: 'lab-1', patient_id: 'patient-1',
        date_rdv: '2026-12-06', heure_debut: '09:00:00', heure_fin: '09:30:00',
        type_analyse: 'NFS', statut: 'a_venir' as const, firstName: 'Test', lastName: 'Patient',
      },
      {
        id: 'request-2', laboratoire_id: 'lab-1', patient_id: 'patient-2',
        date_rdv: '2026-12-07', heure_debut: '10:00:00', heure_fin: '10:30:00',
        type_analyse: 'CRP', statut: 'a_venir' as const, firstName: 'Autre', lastName: 'Patient',
      },
    ];
    const getDemandesAVenir = vi.fn().mockResolvedValue(requests);
    await TestBed.configureTestingModule({
      imports: [LaboratoryDashboard],
      providers: [{ provide: LaboratoireService, useValue: { getDemandesAVenir } }],
    }).compileComponents();
    const fixture: ComponentFixture<LaboratoryDashboard> = TestBed.createComponent(LaboratoryDashboard);
    await fixture.componentInstance.load();
    fixture.detectChanges();

    expect(getDemandesAVenir).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Test Patient');
    expect(fixture.nativeElement.textContent).toContain('NFS');
    expect(fixture.nativeElement.textContent).toContain('CRP');
    expect(fixture.nativeElement.textContent).toContain('Autre Patient');
    expect(fixture.nativeElement.textContent).toContain('7 décembre');
    expect(fixture.nativeElement.textContent).toContain('À venir');
  });
});
