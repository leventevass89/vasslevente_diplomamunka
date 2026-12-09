import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService } from '../../services/user.service';
import { Felhasznalo } from '../../models/user.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit {
  user: Felhasznalo | null = null;

  // Szerkesztő űrlap mezői
  editNev: string = '';
  editEmail: string = '';
  jelenlegiJelszo: string = '';
  ujJelszo: string = '';
  ujJelszoMegerosites: string = '';

  isEditing = false;
  isSaving = false;
  successMessage = '';
  errorMessage = '';

  constructor(private userService: UserService, private router: Router) {}

  ngOnInit(): void {
    this.userService.currentUser$.subscribe(user => {
      this.user = user;
      if (!user) {
        this.router.navigate(['/login']);
        return;
      }
      if (!this.isEditing) {
        this.editNev = user.nev;
        this.editEmail = user.email;
      }
    });
  }

  startEdit(): void {
    if (!this.user) return;
    this.isEditing = true;
    this.successMessage = '';
    this.errorMessage = '';
    this.editNev = this.user.nev;
    this.editEmail = this.user.email;
    this.jelenlegiJelszo = '';
    this.ujJelszo = '';
    this.ujJelszoMegerosites = '';
  }

  cancelEdit(): void {
    this.isEditing = false;
    this.errorMessage = '';
    this.jelenlegiJelszo = '';
    this.ujJelszo = '';
    this.ujJelszoMegerosites = '';
  }

  saveProfile(): void {
    if (!this.user) return;
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.editNev.trim() || !this.editEmail.trim()) {
      this.errorMessage = 'A név és az email cím megadása kötelező!';
      return;
    }

    const emailValtozik = this.editEmail.trim().toLowerCase() !== this.user.email.toLowerCase();
    const jelszoValtozik = this.ujJelszo.trim().length > 0;

    if (jelszoValtozik) {
      if (this.ujJelszo.trim().length < 6) {
        this.errorMessage = 'Az új jelszónak legalább 6 karakter hosszúnak kell lennie!';
        return;
      }
      if (this.ujJelszo !== this.ujJelszoMegerosites) {
        this.errorMessage = 'Az új jelszó és a megerősítés nem egyezik meg!';
        return;
      }
    }

    if ((emailValtozik || jelszoValtozik) && !this.jelenlegiJelszo) {
      this.errorMessage = 'Az email cím vagy a jelszó módosításához add meg a jelenlegi jelszavadat!';
      return;
    }

    this.isSaving = true;
    this.userService.updateProfil({
      nev: this.editNev.trim(),
      email: this.editEmail.trim(),
      ...(this.jelenlegiJelszo ? { jelenlegiJelszo: this.jelenlegiJelszo } : {}),
      ...(jelszoValtozik ? { ujJelszo: this.ujJelszo.trim() } : {})
    }).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.isEditing = false;
        this.successMessage = res.message || 'Profil adatok sikeresen frissítve!';
        this.jelenlegiJelszo = '';
        this.ujJelszo = '';
        this.ujJelszoMegerosites = '';
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err.error?.message || 'Hiba történt a profil mentése során!';
      }
    });
  }

  logout(): void {
    this.userService.logout();
    this.router.navigate(['/login']);
  }
}