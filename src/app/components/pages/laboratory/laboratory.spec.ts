import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LaboratoireService } from '../../../services/laboratoire.service';
import { LaboratoryDashboard } from './laboratory';

describe('LaboratoryDashboard', () => {
  it('loads only the signed-in laboratory view and displays the daily request details', async () => {
    const requests = [{
      id: 'request-1', laboratoire_id: 'lab-1', patient_id: 'patient-1',
      date_rdv: '2026-12-06', heure_debut: '09:00:00', heure_fin: '09:30:00',
      type_analyse: 'NFS', statut: 'a_venir' as const, firstName: 'Test', lastName: 'Patient',
    }];
    const getDemandesDuJour = vi.fn().mockResolvedValue(requests);
    await TestBed.configureTestingModule({
      imports: [LaboratoryDashboard],
      providers: [{ provide: LaboratoireService, useValue: { getDemandesDuJour } }],
    }).compileComponents();
    const fixture: ComponentFixture<LaboratoryDashboard> = TestBed.createComponent(LaboratoryDashboard);
    await fixture.componentInstance.load();
    fixture.detectChanges();

    expect(getDemandesDuJour).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Test Patient');
    expect(fixture.nativeElement.textContent).toContain('NFS');
    expect(fixture.nativeElement.textContent).toContain('À venir');
  });
});
