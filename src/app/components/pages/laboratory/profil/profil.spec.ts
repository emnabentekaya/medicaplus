import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LaboratoireService } from '../../../../services/laboratoire.service';
import { LaboratoryProfil } from './profil';

describe('LaboratoryProfil', () => {
  it('updates the shared profile fields and laboratory name/analyses', async () => {
    const updateMonProfil = vi.fn().mockResolvedValue(undefined);
    const updateMonEmail = vi.fn().mockResolvedValue(undefined);
    const profile = {
      id: 'lab-1', nom: 'Labo Central', analyses_proposees: ['NFS'],
      firstName: 'Nadia', lastName: 'Ben Ali', email: 'lab@example.tn',
      phoneNumber: '+216 70 000 001', image_url: null,
    };
    await TestBed.configureTestingModule({
      imports: [LaboratoryProfil],
      providers: [{ provide: LaboratoireService, useValue: {
        getMonProfil: vi.fn().mockResolvedValue(profile), updateMonProfil, updateMonEmail,
      } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(LaboratoryProfil);
    const component = fixture.componentInstance as any;
    await component.load();
    component.beginEdit();
    component.editFirstName.set('Meriem');
    component.editLastName.set('Trabelsi');
    component.editPhoneNumber.set('+216 70 000 002');
    component.editLabName.set('Labo Nord');
    component.editAnalyses.set(['CRP', 'NFS', ' CRP ']);

    await component.save();

    expect(updateMonProfil).toHaveBeenCalledWith(
      { firstName: 'Meriem', lastName: 'Trabelsi', phoneNumber: '+216 70 000 002' },
      'Labo Nord',
      ['CRP', 'NFS'],
    );
    expect(updateMonEmail).not.toHaveBeenCalled();
    expect(component.message()).toContain('enregistrées');
  });
});
