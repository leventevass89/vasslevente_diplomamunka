import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LocationService } from '../../services/location.service';
import { Hely } from '../../models/location.model';

@Component({
  selector: 'app-add-location',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-location.component.html',
  styleUrl: './add-location.component.scss'
})
export class AddLocationComponent {
  nev = '';
  cim = '';
  kapacitas: number | null = null;

  // Helyek kezelése
  helyek: Hely[] = [];

  // Batch Generátor mezők
  genSzektor = 'A1';
  genSorKezdo = 1;
  genSorVeg = 5;
  genSzekKezdo = 1;
  genSzekVeg = 10;

  errorMessage = '';

  constructor(private locationService: LocationService, private router: Router) {}

  // Tömeges székgenerálás (Batch generator)
  generateSeats(): void {
    if (!this.genSzektor || !this.genSorKezdo || !this.genSorVeg || !this.genSzekKezdo || !this.genSzekVeg) {
      this.errorMessage = 'A generáláshoz minden tartomány mezőt ki kell tölteni!';
      return;
    }

    if (this.genSorKezdo > this.genSorVeg || this.genSzekKezdo > this.genSzekVeg) {
      this.errorMessage = 'A kezdő érték nem lehet nagyobb a végértéknél!';
      return;
    }

    this.errorMessage = '';

    for (let r = Number(this.genSorKezdo); r <= Number(this.genSorVeg); r++) {
      for (let s = Number(this.genSzekKezdo); s <= Number(this.genSzekVeg); s++) {
        const exists = this.helyek.some(
          h => h.szektor === this.genSzektor && h.sor === r && h.szek === s
        );

        if (!exists) {
          this.helyek.push({
            szektor: this.genSzektor,
            sor: r,
            szek: s
          });
        }
      }
    }

    // Kapacitás automatikus szinkronizálása
    if (!this.kapacitas || this.kapacitas < this.helyek.length) {
      this.kapacitas = this.helyek.length;
    }
  }

  removeHely(index: number): void {
    this.helyek.splice(index, 1);
  }

  clearSeats(): void {
    this.helyek = [];
  }

  onSubmit(): void {
    console.log('>>> [FRONTEND] onSubmit() gombra kattintva');
    console.log('>>> [FRONTEND] Jelenlegi mezőértékek:', { nev: this.nev, cim: this.cim, kapacitas: this.kapacitas });

    if (!this.nev || !this.cim || this.kapacitas === null || this.kapacitas === undefined || this.kapacitas <= 0) {
      this.errorMessage = 'A név, cím és érvényes kapacitás kitöltése kötelező!';
      console.warn('>>> [FRONTEND] Validációs hiba: hiányzó mezők.');
      return;
    }

    const tisztaHelyek = this.helyek.map(h => ({
      szektor: String(h.szektor),
      sor: Number(h.sor),
      szek: Number(h.szek)
    }));

    const ujHelyszin = {
      nev: this.nev.trim(),
      cim: this.cim.trim(),
      kapacitas: Number(this.kapacitas),
      helyek: tisztaHelyek
    };

    console.log('>>> [FRONTEND] HTTP POST küldése a szerviznek:', ujHelyszin);

    this.locationService.addHelyszin(ujHelyszin).subscribe({
      next: (res) => {
        console.log('>>> [FRONTEND] Sikeres mentés válasza a backendtől:', res);
        this.router.navigate(['/helyszin']);
      },
      error: (err) => {
        console.error('>>> [FRONTEND] Mentési hiba:', err);
        this.errorMessage = err.error?.message || 'Hiba történt a helyszín mentése során!';
      }
    });
  }
}