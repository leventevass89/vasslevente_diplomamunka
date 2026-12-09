import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LocationService } from '../../services/location.service';
import { UserService } from '../../services/user.service';
import { Helyszin, Hely } from '../../models/location.model';

@Component({
  selector: 'app-location-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './location-detail.component.html',
  styleUrl: './location-detail.component.scss'
})
export class LocationDetailComponent implements OnInit {
  locations: Helyszin[] = [];
  selectedSeat: Hely | null = null;

  constructor(
    private locationService: LocationService,
    public userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.locationService.helyszinek$.subscribe(data => {
      this.locations = data || [];
    });

    this.locationService.getHelyszinek().subscribe({
      error: (err) => console.error('Hiba a helyszínek betöltésekor:', err)
    });
  }

  canManageLocation(loc: Helyszin): boolean {
    const currentUser = this.userService.currentUserValue;
    if (!currentUser) return false;
    if (currentUser.szerepkor === 'ADMIN') return true;
    return currentUser.szerepkor === 'SZERVEZO' && loc.letrehozoId === currentUser._id;
  }

  goToEdit(loc: Helyszin): void {
    if (loc._id) {
      this.router.navigate(['/helyszin-szerkesztes', loc._id]);
    }
  }

  deleteLocation(id?: string): void {
    if (!id) return;

    if (confirm('Biztosan törölni szeretnéd ezt a helyszínt? Ez a művelet nem vonható vissza!')) {
      this.locationService.deleteHelyszin(id).subscribe({
        error: (err) => {
          alert(err.error?.message || 'Hiba történt a törlés során!');
        }
      });
    }
  }

  selectSeat(seat: Hely): void {
    if (this.selectedSeat?._id === seat._id) {
      this.selectedSeat = null;
    } else {
      this.selectedSeat = seat;
    }
  }
}