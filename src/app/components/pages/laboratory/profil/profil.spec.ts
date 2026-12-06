import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LaboratoireService } from '../../../../services/laboratoire.service';
import { LaboratoryProfil } from './profil';

describe('LaboratoryProfil', () => {
  it('saves the laboratory name and normalized proposed analyses', async () => {
    const updateMonProfil = vi.fn().mockResolvedValue(undefined);
    await TestBed.configureTestingModule({
      imports: [LaboratoryProfil],
      providers: [{ provide: LaboratoireService, useValue: {
        getMonProfil: vi.fn().mockResolvedValue({ id: 'lab-1', nom: 'Labo Central', analyses_proposees: ['NFS'] }),
        updateMonProfil,
      } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(LaboratoryProfil);
    const component = fixture.componentInstance as any;
    component.form.setValue({ nom: 'Labo Nord', analyses: 'CRP\nNFS, CRP' });

    await component.save();

    expect(updateMonProfil).toHaveBeenCalledWith('Labo Nord', ['CRP', 'NFS']);
    expect(component.success()).toContain('mis à jour');
  });
});
