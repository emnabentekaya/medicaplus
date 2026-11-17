import { Component, Input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.scss',
})
export class AuthLayout {
  @Input({ required: true }) kicker!: string;
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
}
