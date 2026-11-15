import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'mp-pending',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './pending.component.html',
  styleUrl: './auth-pages.component.css'
})
export class PendingComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  email = '';

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      this.email = params.get('email') ?? '';
    });
  }

  get isPending(): boolean {
    return this.auth.pendingAccount(this.email)?.status === 'PENDING';
  }
}
