import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SupabaseService } from '../../../services/supabase.service';
import { LaboratoryDashboard } from './laboratory';

describe('LaboratoryDashboard', () => {
  it('loads only the signed-in laboratory view and displays the daily request details', async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      neq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({
        data: [{
          id: 'request-1', date_rdv: '2026-12-06', heure_debut: '09:00:00', heure_fin: '09:30:00',
          type_analyse: 'NFS', statut: 'a_venir', firstName: 'Test', lastName: 'Patient',
        }],
        error: null,
      }),
    };
    const from = vi.fn().mockReturnValue(query);
    await TestBed.configureTestingModule({
      imports: [LaboratoryDashboard],
      providers: [{ provide: SupabaseService, useValue: { client: { from } } }],
    }).compileComponents();
    const fixture: ComponentFixture<LaboratoryDashboard> = TestBed.createComponent(LaboratoryDashboard);
    await fixture.componentInstance.load();
    fixture.detectChanges();

    expect(from).toHaveBeenCalledWith('demandes_laboratoire');
    expect(query.order).toHaveBeenCalledWith('heure_debut');
    expect(fixture.nativeElement.textContent).toContain('Test Patient');
    expect(fixture.nativeElement.textContent).toContain('NFS');
    expect(fixture.nativeElement.textContent).toContain('À venir');
  });
});
