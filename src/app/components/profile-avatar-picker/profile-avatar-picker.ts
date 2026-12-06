import { Component, input, output, signal } from '@angular/core';

export interface ProfileAvatarOption {
  nom: string;
  url: string;
}

@Component({
  selector: 'app-profile-avatar-picker',
  templateUrl: './profile-avatar-picker.html',
  styleUrl: './profile-avatar-picker.scss',
})
export class ProfileAvatarPicker {
  readonly avatars = input.required<readonly ProfileAvatarOption[]>();
  readonly selectedUrl = input<string | null>(null);
  readonly saving = input(false);
  readonly avatarSelected = output<string>();
  protected readonly expanded = signal(false);

  protected toggle(): void { this.expanded.update((open) => !open); }
  protected select(url: string): void {
    if (!this.saving()) this.avatarSelected.emit(url);
  }
}
