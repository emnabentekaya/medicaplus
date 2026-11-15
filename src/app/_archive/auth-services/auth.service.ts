import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, catchError, map, Observable, of, tap, throwError } from 'rxjs';
import { DEMO_ACCOUNTS } from '../data/demo-data';
import { AccountRole, AccountStatus, DoctorRegistration, SessionUser, UserAccount } from '../models/clinic.models';
import { AuthApiService } from './auth-api.service';

const ACCOUNTS_KEY = 'medicaplus.accounts.v1';
const SESSION_KEY = 'medicaplus.session.v1';

export type SignInFailure = 'INVALID_CREDENTIALS' | 'ROLE_MISMATCH' | 'PENDING' | 'REJECTED' | 'INACTIVE';
export type SignInResult = { user: SessionUser } | { error: SignInFailure };

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(AuthApiService);
  private readonly userSubject = new BehaviorSubject<SessionUser | null>(this.restoreSession());
  readonly user$ = this.userSubject.asObservable();

  get currentUser(): SessionUser | null {
    return this.userSubject.value;
  }

  get accounts(): UserAccount[] {
    const stored = localStorage.getItem(ACCOUNTS_KEY);
    if (!stored) {
      this.saveAccounts(DEMO_ACCOUNTS);
      return DEMO_ACCOUNTS;
    }
    try {
      return JSON.parse(stored) as UserAccount[];
    } catch {
      this.saveAccounts(DEMO_ACCOUNTS);
      return DEMO_ACCOUNTS;
    }
  }

  emailExists(email: string): boolean {
    const normalized = email.trim().toLocaleLowerCase();
    return this.accounts.some((account) => account.email.toLocaleLowerCase() === normalized);
  }

  registerDoctor(registration: DoctorRegistration): boolean {
    if (this.emailExists(registration.email)) {
      return false;
    }
    const doctorId = 'doctor-' + crypto.randomUUID();
    const account: UserAccount = {
      ...registration,
      id: 'user-' + crypto.randomUUID(),
      email: registration.email.trim().toLocaleLowerCase(),
      role: 'MEDECIN',
      status: 'PENDING',
      doctorId
    };
    this.saveAccounts([...this.accounts, account]);
    return true;
  }

  signIn(email: string, password: string, expectedRole: AccountRole): SignInResult {
    const account = this.accounts.find((entry) =>
      entry.email.toLocaleLowerCase() === email.trim().toLocaleLowerCase()
    );
    if (!account || account.password !== password) {
      return { error: 'INVALID_CREDENTIALS' };
    }
    if (account.role !== expectedRole) {
      return { error: 'ROLE_MISMATCH' };
    }
    if (account.status === 'PENDING') {
      return { error: 'PENDING' };
    }
    if (account.status === 'REJECTED') {
      return { error: 'REJECTED' };
    }
    if (account.status !== 'ACTIVE') {
      return { error: 'INACTIVE' };
    }
    const user: SessionUser = {
      id: account.id,
      email: account.email,
      firstName: account.firstName,
      lastName: account.lastName,
      role: account.role,
      doctorId: account.doctorId,
      specialty: account.specialty
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    this.userSubject.next(user);
    return { user };
  }

  signInPatient(email: string, password: string): Observable<SessionUser> {
    return this.api.loginPatient(email, password).pipe(
      tap((user) => {
        this.userSubject.next(user);
      })
    );
  }

  restoreRemoteSession(): Observable<SessionUser | null> {
    if (this.currentUser) {
      return of(this.currentUser);
    }
    return this.api.currentUser().pipe(
      tap((user) => this.userSubject.next(user)),
      map((user) => user),
      catchError((error: unknown) => {
        if (error instanceof Error && 'status' in error && (error.status === 401 || error.status === 403)) {
          return of(null);
        }
        return throwError(() => error);
      })
    );
  }

  pendingAccount(email: string): UserAccount | null {
    return this.accounts.find((account) =>
      account.email.toLocaleLowerCase() === email.trim().toLocaleLowerCase()
    ) ?? null;
  }

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
    this.userSubject.next(null);
  }

  private restoreSession(): SessionUser | null {
    const stored = localStorage.getItem(SESSION_KEY);
    if (!stored) {
      return null;
    }
    try {
      const session = JSON.parse(stored) as SessionUser;
      const account = this.accounts.find((entry) => entry.id === session.id);
      return account?.status === 'ACTIVE' && account.role === 'MEDECIN' ? session : null;
    } catch {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
  }

  private saveAccounts(accounts: UserAccount[]): void {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  }
}