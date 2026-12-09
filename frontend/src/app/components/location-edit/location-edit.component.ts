import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LocationService } from '../../services/location.service';
import { UserService } from '../../services/user.service';
import { Helyszin } from '../../models/location.model';

@Component({
  selector: 'app-location-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './location-edit.component.html',
  styleUrl: './location-edit.component.scss'
})
export class LocationEditComponent implements OnInit {
  location: Helyszin | null = null;

  // Gyors sor-generátor mezői
  bulkSector: string = 'A';
  bulkRow: number = 1;
  bulkSeatsCount: number = 5;

  isLoading = true;
  isSaving = false;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private locationService: LocationService,
    public userService: UserService
  ) {}

  ngOnInit(): void {
    const locId = this.route.snapshot.paramMap.get('id');
    if (!locId) {
      this.router.navigate(['/helyszin']);
      return;
    }

    this.locationService.getHelyszinById(locId).subscribe({
      next: (found) => {
        if (!this.canManageLocation(found)) {
          alert('Nincs jogosultságod ennek a helyszínnek a szerkesztéséhez!');
          this.router.navigate(['/helyszin']);
          return;
        }

        this.location = JSON.parse(JSON.stringify(found));
        if (!this.location!.helyek) {
          this.location!.helyek = [];
        }
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'A keresett helyszín nem található vagy nem tölthető be!';
        this.isLoading = false;
      }
    });
  }

  canManageLocation(loc: Helyszin): boolean {
    const currentUser = this.userService.currentUserValue;
    if (!currentUser) return false;
    if (currentUser.szerepkor === 'ADMIN') return true;
    return currentUser.szerepkor === 'SZERVEZO' && loc.letrehozoId === currentUser._id;
  }

  addSingleSeat(): void {
    if (!this.location) return;

    if (this.location.helyek.length >= this.location.kapacitas) {
      this.errorMessage = `Elérted a maximális kapacitást (${this.location.kapacitas} fő)! Előbb növeld a kapacitás értékét.`;
      return;
    }

    this.errorMessage = '';
    const utolso = this.location.helyek[this.location.helyek.length - 1];
    this.location.helyek.push({
      szektor: utolso ? utolso.szektor : 'A',
      sor: utolso ? utolso.sor : 1,
      szek: utolso ? utolso.szek + 1 : 1
    });
  }

  generateRowSeats(): void {
    if (!this.location) return;
    this.errorMessage = '';
    const szektor = this.bulkSector.trim().toUpperCase();

    if (!szektor || this.bulkRow < 1 || this.bulkSeatsCount < 1) {
      this.errorMessage = 'Adj meg érvényes szektort, sorszámot és darabszámot!';
      return;
    }

    let hozzaadva = 0;
    for (let s = 1; s <= this.bulkSeatsCount; s++) {
      if (this.location.helyek.length >= this.location.kapacitas) {
        this.errorMessage = `Megállt a generálás: elérted a maximális kapacitást (${this.location.kapacitas} fő).`;
        break;
      }

      const marLetezik = this.location.helyek.some(
        h => h.szektor.trim().toUpperCase() === szektor && h.sor === this.bulkRow && h.szek === s
      );

      if (!marLetezik) {
        this.location.helyek.push({
          szektor,
          sor: this.bulkRow,
          szek: s
        });
        hozzaadva++;
      }
    }

    if (hozzaadva === 0 && !this.errorMessage) {
      this.errorMessage = 'Ezek az ülőhelyek már mind szerepelnek a listában!';
    }
  }

  removeSeat(index: number): void {
    if (!this.location) return;
    this.location.helyek.splice(index, 1);
  }

  saveChanges(): void {
    if (!this.location || !this.location._id) return;
    this.errorMessage = '';

    if (!this.location.nev.trim() || !this.location.cim.trim() || this.location.kapacitas < 1) {
      this.errorMessage = 'A helyszín neve, címe és a legalább 1 fős kapacitás megadása kötelező!';
      return;
    }

    if (this.location.helyek.length > this.location.kapacitas) {
      this.errorMessage = `A székek száma (${this.location.helyek.length} db) nem haladhatja meg a kapacitást (${this.location.kapacitas} fő)!`;
      return;
    }

    const kulcsok = new Set<string>();
    for (const seat of this.location.helyek) {
      const sz = (seat.szektor || '').trim().toUpperCase();
      if (!sz || seat.sor < 1 || seat.szek < 1) {
        this.errorMessage = 'Minden széknél töltsd ki a szektort, a sort és a székszámot (minimum 1)!';
        return;
      }

      const key = `${sz}-${seat.sor}-${seat.szek}`;
      if (kulcsok.has(key)) {
        this.errorMessage = `Duplikált ülőhely: ${sz} szektor, ${seat.sor}. sor, ${seat.szek}. szék!`;
        return;
      }
      kulcsok.add(key);
    }

    this.isSaving = true;
    this.locationService.updateHelyszin(this.location._id, this.location).subscribe({
      next: () => {
        this.isSaving = false;
        this.router.navigate(['/helyszin']);
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err.error?.message || 'Hiba történt a helyszín módosítása során!';
      }
    });
  }
}