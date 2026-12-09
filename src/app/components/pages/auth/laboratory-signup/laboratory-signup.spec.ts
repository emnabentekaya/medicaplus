import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { SupabaseService } from '../../../../services/supabase.service';
import { LaboratorySignup } from './laboratory-signup';

describe('LaboratorySignup', () => {
  let fixture: ComponentFixture<LaboratorySignup>;
  let signUp: ReturnType<typeof vi.fn>;
  let signOut: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    signUp = vi.fn().mockResolvedValue({
      data: { user: { id: 'lab-1' }, session: null },
      error: null,
    });
    signOut = vi.fn().mockResolvedValue({ error: null });
    await TestBed.configureTestingModule({
      imports: [LaboratorySignup],
      providers: [
        provideRouter([]),
        { provide: SupabaseService, useValue: { client: { auth: { signUp, signOut } } } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(LaboratorySignup);
  });

  it('submits laboratory role, contact data, and normalized analysis list for admin approval', async () => {
    const component = fixture.componentInstance as any;
    component.form.setValue({
      nomLaboratoire: 'Labo Central', prenom: 'Nadia', nom: 'Ben Ali',
      email: 'lab@example.tn', telephone: '+216 70 000 001',
      analyses: ['NFS', ' CRP ', 'NFS'], password: 'secure-pass-123',
    });

    await component.submit();

    expect(signUp).toHaveBeenCalledWith({
      email: 'lab@example.tn',
      password: 'secure-pass-123',
      options: { data: expect.objectContaining({
        role: 'laboratoire', firstName: 'Nadia', lastName: 'Ben Ali',
        nomLaboratoire: 'Labo Central', analysesProposees: ['NFS', 'CRP'],
      }) },
    });
    expect(component.submitted()).toBe(true);
    expect(signOut).not.toHaveBeenCalled();
  });

  it('signs out immediately when signup returns a session for a pending account', async () => {
    signUp.mockResolvedValue({ data: { user: { id: 'lab-2' }, session: { access_token: 'test' } }, error: null });
    const component = fixture.componentInstance as any;
    component.form.setValue({
      nomLaboratoire: 'Labo Test', prenom: 'Meriem', nom: 'Ali', email: 'test@example.tn',
      telephone: '+216 70 000 003', analyses: ['NFS'], password: 'secure-pass-123',
    });

    await component.submit();

    expect(signOut).toHaveBeenCalledOnce();
    expect(component.confirmationRequired()).toBe(false);
    expect(component.submitted()).toBe(true);
  });
});
