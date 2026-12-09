import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EventService } from '../../services/event.service';
import { LocationService } from '../../services/location.service';
import { Helyszin } from '../../models/location.model';
import { Jegytipus, Rendezveny } from '../../models/event.model';

@Component({
  selector: 'app-event-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './event-create.component.html',
  styleUrl: './event-create.component.scss'
})
export class EventCreateComponent implements OnInit {
  locations: Helyszin[] = [];

  nev = '';
  leiras = '';
  selectedHelyszinId = '';
  kezdes = '';
  befejezes = '';
  allapot: 'AKTIV' | 'INAKTIV' | 'LEZART' = 'AKTIV';

  selectedCoverFile: File | null = null;
  coverPreviewUrl: string | null = null;

  jegytipusok: Jegytipus[] = [
    { megnevezes: 'Normál belépő', ar: 5000, darabszam: 50, elerhetoDarabszam: 50 }
  ];

  errorMessage = '';
  isSubmitting = false;

  constructor(
    private eventService: EventService,
    private locationService: LocationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.locationService.getHelyszinek().subscribe({
      next: (data) => {
        this.locations = data || [];
        if (this.locations.length > 0 && this.locations[0]._id) {
          this.selectedHelyszinId = this.locations[0]._id;
        }
      },
      error: () => {
        this.errorMessage = 'Nem sikerült betölteni a helyszíneket!';
      }
    });
  }

  get selectedLocation(): Helyszin | undefined {
    return this.locations.find(l => l._id === this.selectedHelyszinId);
  }

  get totalTicketsCount(): number {
    return this.jegytipusok.reduce((sum, j) => sum + (Number(j.darabszam) || 0), 0);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    if (file.size > 5 * 1024 * 1024) {
      this.errorMessage = 'A borítókép mérete legfeljebb 5 MB lehet!';
      return;
    }

    this.errorMessage = '';
    this.selectedCoverFile = file;

    const reader = new FileReader();
    reader.onload = () => {
      this.coverPreviewUrl = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  removeSelectedFile(): void {
    this.selectedCoverFile = null;
    this.coverPreviewUrl = null;
  }

  addTicketType(): void {
    this.jegytipusok.push({
      megnevezes: '',
      ar: 0,
      darabszam: 10,
      elerhetoDarabszam: 10
    });
  }

  removeTicketType(index: number): void {
    if (this.jegytipusok.length > 1) {
      this.jegytipusok.splice(index, 1);
    }
  }

  onSubmit(): void {
    this.errorMessage = '';

    if (!this.nev.trim() || !this.leiras.trim() || !this.selectedHelyszinId || !this.kezdes || !this.befejezes) {
      this.errorMessage = 'Kérjük, tölts ki minden kötelező mezőt és válassz helyszínt!';
      return;
    }

    if (new Date(this.kezdes) >= new Date(this.befejezes)) {
      this.errorMessage = 'A rendezvény kezdetének korábbinak kell lennie a befejezésnél!';
      return;
    }

    for (const jt of this.jegytipusok) {
      if (!jt.megnevezes.trim() || jt.ar < 0 || jt.darabszam < 1) {
        this.errorMessage = 'Minden jegytípusnál adj meg megnevezést, legalább 0 Ft árat és minimum 1 db mennyiséget!';
        return;
      }
    }

    if (this.selectedLocation && this.totalTicketsCount > this.selectedLocation.kapacitas) {
      this.errorMessage = `A jegyek összdarabszáma (${this.totalTicketsCount} db) meghaladja a helyszín kapacitását (${this.selectedLocation.kapacitas} fő)!`;
      return;
    }

    const elokeszitettJegyek: Jegytipus[] = this.jegytipusok.map(jt => ({
      megnevezes: jt.megnevezes.trim(),
      ar: Number(jt.ar),
      darabszam: Number(jt.darabszam),
      elerhetoDarabszam: Number(jt.darabszam)
    }));

    const ujRendezveny: Rendezveny = {
      nev: this.nev.trim(),
      leiras: this.leiras.trim(),
      helyszinId: this.selectedHelyszinId,
      kezdes: this.kezdes,
      befejezes: this.befejezes,
      allapot: this.allapot,
      jegytipusok: elokeszitettJegyek
    };

    this.isSubmitting = true;
    this.eventService.createRendezveny(ujRendezveny, this.selectedCoverFile).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = err.error?.message || 'Hiba történt a rendezvény létrehozásakor!';
      }
    });
  }
}