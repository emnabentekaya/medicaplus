import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { SupabaseService } from '../../../../services/supabase.service';
import { LaboratoryLogin } from './laboratory-login';

describe('LaboratoryLogin', () => {
  it('rejects a pending laboratory account and signs out the pending session', async () => {
    const signOut = vi.fn().mockResolvedValue({ error: null });
    const profileQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { role: 'laboratoire', status: 'en_attente' }, error: null }),
    };
    const supabase = {
      client: {
        auth: {
          signInWithPassword: vi.fn().mockResolvedValue({ data: { user: { id: 'lab-1' } }, error: null }),
          signOut,
        },
        from: vi.fn(() => profileQuery),
      },
    };
    await TestBed.configureTestingModule({
      imports: [LaboratoryLogin],
      providers: [provideRouter([]), { provide: SupabaseService, useValue: supabase }],
    }).compileComponents();
    const fixture: ComponentFixture<LaboratoryLogin> = TestBed.createComponent(LaboratoryLogin);
    const component = fixture.componentInstance as any;
    component.form.setValue({ email: 'lab@example.tn', password: 'secure-pass-123' });

    await component.submit();

    expect(signOut).toHaveBeenCalledOnce();
    expect(component.errorMessage()).toContain('attente de validation');
  });
});
