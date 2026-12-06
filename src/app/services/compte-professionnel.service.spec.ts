import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { CompteProfessionnelService } from './compte-professionnel.service';
import { SupabaseService } from './supabase.service';
import { UtilisateurService } from './utilisateur.service';

describe('CompteProfessionnelService laboratory approvals', () => {
  it('includes pending laboratories and their proposed analyses for admin review', async () => {
    const result = {
      data: [
        {
          id: 'lab-1', firstName: 'Nadia', lastName: 'Ben Ali', email: 'lab@example.tn',
          phoneNumber: '+216 70 000 001', created_at: '2026-12-06T10:00:00Z', role: 'laboratoire',
          doctors: null, laboratoires: { nom: 'Labo Central', analyses_proposees: ['NFS', 'CRP'] },
        },
        {
          id: 'doctor-1', firstName: 'Sami', lastName: 'Ali', email: 'doctor@example.tn',
          phoneNumber: '+216 70 000 002', created_at: '2026-12-06T09:00:00Z', role: 'medecin',
          doctors: { specialty: 'Cardiologie', professionalId: '1234' }, laboratoires: null,
        },
      ],
      error: null,
    };
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      returns: vi.fn().mockResolvedValue(result),
    };
    const supabase = { client: { from: vi.fn(() => query) } };

    await TestBed.configureTestingModule({
      providers: [
        CompteProfessionnelService,
        { provide: SupabaseService, useValue: supabase },
        { provide: UtilisateurService, useValue: { charger: vi.fn() } },
        provideRouter([]),
      ],
    }).compileComponents();

    const service = TestBed.inject(CompteProfessionnelService);
    await service.chargerComptesEnAttente();

    expect(query.in).toHaveBeenCalledWith('role', ['medecin', 'laboratoire']);
    expect(service.comptesEnAttente()).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: 'lab-1', type: 'laboratoire', nom: 'Labo Central', specialiteOuAnalyses: 'NFS, CRP',
      }),
      expect.objectContaining({ id: 'doctor-1', type: 'medecin', specialiteOuAnalyses: 'Cardiologie' }),
    ]));
  });
});
