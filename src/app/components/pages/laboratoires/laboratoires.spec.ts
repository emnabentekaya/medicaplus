import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LaboratoireService } from '../../../services/laboratoire.service';
import { Laboratoires } from './laboratoires';

describe('Laboratoires directory', () => {
  it('lists active laboratories and the analyses they offer', async () => {
    await TestBed.configureTestingModule({
      imports: [Laboratoires],
      providers: [
        provideRouter([]),
        { provide: LaboratoireService, useValue: {
          getLaboratoiresPublics: async () => [{ id: 'lab-1', nom: 'Labo Central', analyses_proposees: ['NFS', 'CRP'] }],
        } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(Laboratoires);
    fixture.detectChanges();
    await fixture.componentInstance.load();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Labo Central');
    expect(fixture.nativeElement.textContent).toContain('NFS');
    expect(fixture.nativeElement.textContent).toContain('CRP');
    expect(fixture.nativeElement.querySelector('a[routerLink="/patient/analyses/nouveau"]')).toBeTruthy();
  });
});
