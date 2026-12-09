import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.scss'
})
export class AuthComponent {
  isLoginMode = true;

  email = '';
  jelszo = '';
  nev = '';
  szerepkor: 'FELHASZNALO' | 'SZERVEZO' = 'FELHASZNALO';

  errorMessage = '';

  constructor(private userService: UserService, private router: Router) {}

  toggleMode(): void {
    this.isLoginMode = !this.isLoginMode;
    this.errorMessage = '';
  }

  onSubmit(): void {
    this.errorMessage = '';

    if (this.isLoginMode) {
      this.userService.login(this.email, this.jelszo).subscribe({
        next: () => {
          this.router.navigate(['/profil']);
        },
        error: (err) => {
          this.errorMessage = err.error?.message || 'Hiba történt a bejelentkezés során!';
        }
      });
    } else {
      this.userService.register(this.nev, this.email, this.jelszo, this.szerepkor).subscribe({
        next: () => {
          this.router.navigate(['/profil']);
        },
        error: (err) => {
          this.errorMessage = err.error?.message || 'Hiba történt a regisztráció során!';
        }
      });
    }
  }
}