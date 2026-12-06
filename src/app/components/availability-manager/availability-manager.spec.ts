import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AvailabilityManager, AvailabilityManagerConfig } from './availability-manager';

describe('AvailabilityManager', () => {
  it('reuses the same weekly schedule form with a domain adapter', async () => {
    const add = vi.fn().mockResolvedValue(undefined);
    const config: AvailabilityManagerConfig = {
      title: 'Mes disponibilités',
      description: 'Créneaux d’analyse.',
      durationLabel: 'analyse',
      minimumDuration: 5,
      load: vi.fn().mockResolvedValue([]),
      add,
      remove: vi.fn().mockResolvedValue(undefined),
    };
    await TestBed.configureTestingModule({ imports: [AvailabilityManager] }).compileComponents();
    const fixture = TestBed.createComponent(AvailabilityManager);
    fixture.componentRef.setInput('config', config);
    fixture.detectChanges();
    const component = fixture.componentInstance as any;
    component.form.setValue({ jour_semaine: 2, heure_debut: '09:00', heure_fin: '12:00', duree_min: 20 });

    await component.onSubmit();

    expect(add).toHaveBeenCalledWith({ jour_semaine: 2, heure_debut: '09:00', heure_fin: '12:00', duree_min: 20 });
    expect(fixture.nativeElement.textContent).toContain('Mes disponibilités');
  });

  it('rejects durations below the domain minimum', async () => {
    const add = vi.fn();
    const config: AvailabilityManagerConfig = {
      title: 'Disponibilités laboratoire', description: 'Créneaux.', durationLabel: 'analyse',
      minimumDuration: 15, load: vi.fn().mockResolvedValue([]), add, remove: vi.fn(),
    };
    await TestBed.configureTestingModule({ imports: [AvailabilityManager] }).compileComponents();
    const fixture = TestBed.createComponent(AvailabilityManager);
    fixture.componentRef.setInput('config', config);
    fixture.detectChanges();
    (fixture.componentInstance as any).form.setValue({
      jour_semaine: 1, heure_debut: '09:00', heure_fin: '10:00', duree_min: 10,
    });

    await (fixture.componentInstance as any).onSubmit();
    fixture.detectChanges();

    expect(add).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('La durée minimale est de 15 minutes.');
  });
});
