import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { EventService } from '../../services/event.service';
import { LocationService } from '../../services/location.service';
import { UserService } from '../../services/user.service';
import { Rendezveny } from '../../models/event.model';
import { Helyszin } from '../../models/location.model';

@Component({
  selector: 'app-event-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './event-list.component.html',
  styleUrl: './event-list.component.scss'
})
export class EventListComponent implements OnInit {
  events: Rendezveny[] = [];
  locations: Helyszin[] = [];

  constructor(
    public eventService: EventService,
    private locationService: LocationService,
    public userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.eventService.rendezvenyek$.subscribe(data => {
      this.events = data || [];
    });

    this.eventService.getRendezvenyek().subscribe({
      error: (err) => console.error('Hiba a rendezvények betöltésekor:', err)
    });

    this.locationService.getHelyszinek().subscribe({
      next: (locs) => (this.locations = locs || [])
    });
  }

  extractId(field: any): string {
    if (!field) return '';
    return typeof field === 'object' ? field._id : String(field);
  }

  getLocationName(helyszinField: any): string {
    if (!helyszinField) return 'Ismeretlen helyszín';
    if (typeof helyszinField === 'object' && helyszinField.nev) {
      return `${helyszinField.nev} (${helyszinField.cim || ''})`;
    }
    const found = this.locations.find(l => l._id === helyszinField);
    return found ? `${found.nev} (${found.cim})` : 'Betöltés...';
  }

  // Ellenőrzi, hogy a bejelentkezett felhasználó fő- vagy társszervezője-e az eseménynek
  isOwnOrCoOrganizedEvent(event: Rendezveny): boolean {
    const currentUser = this.userService.currentUserValue;
    if (!currentUser) return false;

    const creatorId = this.extractId(event.szervezoId);
    const isCreator = creatorId === currentUser._id;
    const isCoOrganizer = Array.isArray(event.szervezok) &&
      event.szervezok.some((org: any) => this.extractId(org) === currentUser._id);

    return isCreator || isCoOrganizer;
  }

  // ABAC + ACL jogosultság ellenőrzése az adott rendezvényre
  canManageEvent(event: Rendezveny): boolean {
    const currentUser = this.userService.currentUserValue;
    if (!currentUser) return false;
    if (currentUser.szerepkor === 'ADMIN') return true;

    if (currentUser.szerepkor === 'SZERVEZO') {
      return this.isOwnOrCoOrganizedEvent(event);
    }

    return false;
  }

  goToEdit(event: Rendezveny): void {
    if (event._id) {
      this.router.navigate(['/rendezveny-szerkesztes', event._id]);
    }
  }

  deleteEvent(id?: string): void {
    if (!id) return;
    if (confirm('Biztosan törölni szeretnéd ezt a rendezvényt? Ez a művelet nem vonható vissza!')) {
      this.eventService.deleteRendezveny(id).subscribe({
        error: (err) => {
          alert(err.error?.message || 'Hiba történt a törlés során!');
        }
      });
    }
  }

  goToBooking(event: Rendezveny): void {
    if (!this.userService.currentUserValue) {
      alert('A jegyvásárláshoz kérjük, előbb jelentkezz be!');
      this.router.navigate(['/login']);
      return;
    }

    if (this.isOwnOrCoOrganizedEvent(event)) {
      alert('Saját (vagy társszervezett) rendezvényedre nem vásárolhatsz jegyet!');
      return;
    }

    if (event._id) {
      this.router.navigate(['/vasarlas', event._id]);
    }
  }
}