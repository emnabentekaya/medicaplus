import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-role-choice',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './role-choice.html',
  styleUrl: './role-choice.scss',
})
export class RoleChoice {}
