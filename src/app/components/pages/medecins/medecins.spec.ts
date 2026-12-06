import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Medecin } from '../../../models/medecin.model';
import { MedecinService } from '../../../services/medecin.service';
import { Medecins } from './medecins';

const doctors: Medecin[] = [
  {
    id: '1',
    prenom: 'Amel',
    nom: 'Haddad',
    specialite: 'Médecine générale',
    image_url: null,
    telephone: '+216 71 000 001',
    email: 'amel@example.tn',
  },
  {
    id: '2',
    prenom: 'Sami',
    nom: 'Ben Youssef',
    specialite: 'Cardiologie',
    image_url: null,
    telephone: '00216 (71) 000-002',
    email: 'sami@example.tn',
  },
  {
    id: '3',
    prenom: 'Meriem',
    nom: 'Hassine',
    specialite: 'Pédiatrie',
    image_url: null,
    telephone: '71-000-003',
    email: 'meriem@example.tn',
  },
];

describe('Medecins', () => {
  let fixture: ComponentFixture<Medecins>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Medecins],
      providers: [
        {
          provide: MedecinService,
          useValue: { getDoctors: () => of(doctors) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Medecins);
    fixture.detectChanges();
  });

  it('filters names and specialties without requiring accent marks', () => {
    const input = fixture.nativeElement.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;

    input.value = 'medecine generale';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('.doctor-card');
    expect(cards).toHaveLength(1);
    expect(cards[0].textContent).toContain('Amel HADDAD');
  });

  it('filters by specialty and can clear the filter', () => {
    const select = fixture.nativeElement.querySelector(
      '.doctor-specialty-filter select',
    ) as HTMLSelectElement;

    select.value = 'Cardiologie';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.doctor-card')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Sami BEN YOUSSEF');

    const clearButton = fixture.nativeElement.querySelector(
      '.clear-filters',
    ) as HTMLButtonElement;
    clearButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.doctor-card')).toHaveLength(3);
  });

  it('displays Tunisian phone numbers consistently across stored formats', () => {
    const phoneLinks = fixture.nativeElement.querySelectorAll(
      '.doctor-contact-row a[aria-label^="Téléphone"]',
    ) as NodeListOf<HTMLAnchorElement>;

    expect(phoneLinks).toHaveLength(3);
    expect(phoneLinks[0].textContent.trim()).toBe('+216 71 000 001');
    expect(phoneLinks[0].getAttribute('href')).toBe('tel:+21671000001');
    expect(phoneLinks[1].textContent.trim()).toBe('+216 71 000 002');
    expect(phoneLinks[1].getAttribute('href')).toBe('tel:+21671000002');
    expect(phoneLinks[2].textContent.trim()).toBe('+216 71 000 003');
    expect(phoneLinks[2].getAttribute('href')).toBe('tel:+21671000003');
  });
});
