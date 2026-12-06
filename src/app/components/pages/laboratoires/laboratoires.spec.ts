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
          getLaboratoiresPublics: async () => [
            { id: 'lab-1', nom: 'Labo Central', analyses_proposees: ['NFS', 'CRP'] },
            { id: 'lab-2', nom: 'Analyses Rapid', analyses_proposees: ['Glycémie'] },
          ],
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
    expect(fixture.nativeElement.querySelectorAll('.lab-card')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('.lab-card a')).toBeNull();
    const component = fixture.componentInstance as any;
    component.searchTerm.set('CRP');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.lab-card')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Labo Central');
    expect(fixture.nativeElement.textContent).not.toContain('Analyses Rapid');
  });
});
