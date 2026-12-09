import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EventService } from '../../services/event.service';
import { LocationService } from '../../services/location.service';
import { UserService } from '../../services/user.service';
import { TicketService } from '../../services/ticket.service';
import { Rendezveny, Jegytipus } from '../../models/event.model';
import { Helyszin, Hely } from '../../models/location.model';

@Component({
  selector: 'app-event-booking',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './event-booking.component.html',
  styleUrl: './event-booking.component.scss'
})
export class EventBookingComponent implements OnInit {
  event: Rendezveny | null = null;
  location: Helyszin | null = null;
  locationSeats: Hely[] = [];

  bookedSeatIds: Set<string> = new Set();
  selectedSeatIds: string[] = [];
  selectedJegytipusId: string = '';
  ticketQuantity: number = 1;

  isLoading = true;
  isBuying = false;
  bookingMessage = '';
  bookingError = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public eventService: EventService,
    private locationService: LocationService,
    public userService: UserService,
    private ticketService: TicketService
  ) {}

  ngOnInit(): void {
    const eventId = this.route.snapshot.paramMap.get('id');
    if (!eventId) {
      this.router.navigate(['/']);
      return;
    }

    this.eventService.getRendezvenyek().subscribe({
      next: (events) => {
        const found = (events || []).find(e => e._id === eventId);
        if (!found) {
          this.bookingError = 'A keresett rendezvény nem található!';
          this.isLoading = false;
          return;
        }

        // Saját vagy társszervezett rendezvényre tiltjuk a vásárlást
        if (this.isOwnOrCoOrganizedEvent(found)) {
          alert('Saját (vagy társszervezett) rendezvényedre nem vásárolhatsz jegyet!');
          this.router.navigate(['/']);
          return;
        }

        this.event = found;
        const elerhetoTipus = found.jegytipusok.find(j => j.elerhetoDarabszam > 0);
        this.selectedJegytipusId = elerhetoTipus?._id || '';

        const locId = this.extractId(found.helyszinId);
        this.locationService.getHelyszinek().subscribe({
          next: (locs) => {
            this.location = (locs || []).find(l => l._id === locId) || null;
            this.locationSeats = this.location?.helyek || [];
            this.isLoading = false;
          },
          error: () => {
            this.isLoading = false;
          }
        });

        this.loadBookedSeats(eventId);
      },
      error: () => {
        this.bookingError = 'Hiba történt a rendezvény adatainak betöltésekor!';
        this.isLoading = false;
      }
    });
  }

  loadBookedSeats(eventId: string): void {
    this.ticketService.getFoglaltHelyek(eventId).subscribe({
      next: (ids) => (this.bookedSeatIds = new Set(ids)),
      error: () => (this.bookedSeatIds = new Set())
    });
  }

  extractId(field: any): string {
    if (!field) return '';
    return typeof field === 'object' ? field._id : String(field);
  }

  isOwnOrCoOrganizedEvent(event: Rendezveny): boolean {
    const currentUser = this.userService.currentUserValue;
    if (!currentUser) return false;

    const creatorId = this.extractId(event.szervezoId);
    const isCreator = creatorId === currentUser._id;
    const isCoOrganizer = Array.isArray(event.szervezok) &&
      event.szervezok.some((org: any) => this.extractId(org) === currentUser._id);

    return isCreator || isCoOrganizer;
  }

  get hasSeatingPlan(): boolean {
    return this.locationSeats.length > 0;
  }

  get selectedTicketType(): Jegytipus | undefined {
    return this.event?.jegytipusok.find(j => j._id === this.selectedJegytipusId);
  }

  get effectiveTicketQuantity(): number {
    return this.hasSeatingPlan ? this.selectedSeatIds.length : (Number(this.ticketQuantity) || 0);
  }

  get totalBookingPrice(): number {
    return (this.selectedTicketType?.ar || 0) * this.effectiveTicketQuantity;
  }

  onTicketTypeChange(): void {
    const maxStock = this.selectedTicketType?.elerhetoDarabszam || 0;
    if (this.hasSeatingPlan && this.selectedSeatIds.length > maxStock) {
      this.selectedSeatIds = this.selectedSeatIds.slice(0, maxStock);
    }
  }

  isSeatBooked(seatId?: string): boolean {
    return !!seatId && this.bookedSeatIds.has(seatId);
  }

  isSeatSelected(seatId?: string): boolean {
    return !!seatId && this.selectedSeatIds.includes(seatId);
  }

  toggleSeatSelection(seat: Hely): void {
    if (!seat._id || this.isSeatBooked(seat._id)) return;
    this.bookingError = '';

    if (this.selectedSeatIds.includes(seat._id)) {
      this.selectedSeatIds = this.selectedSeatIds.filter(id => id !== seat._id);
    } else {
      const maxAllowed = Math.min(10, this.selectedTicketType?.elerhetoDarabszam || 10);
      if (this.selectedSeatIds.length >= maxAllowed) {
        this.bookingError = `Egyszerre legfeljebb ${maxAllowed} db ülőhelyet választhatsz ki!`;
        return;
      }
      this.selectedSeatIds.push(seat._id);
    }
  }

  getSeatLabel(seatId: string): string {
    const s = this.locationSeats.find(item => item._id === seatId);
    return s ? `${s.szektor} szektor – ${s.sor}. sor / ${s.szek}. szék` : seatId;
  }

  confirmBooking(): void {
    if (!this.event?._id || !this.selectedJegytipusId) return;

    this.bookingError = '';
    this.bookingMessage = '';

    const db = this.effectiveTicketQuantity;
    if (db < 1) {
      this.bookingError = this.hasSeatingPlan
        ? 'Kérjük, jelölj ki legalább 1 szabad ülőhelyet az ülésterven!'
        : 'Kérjük, adj meg legalább 1 db jegyet!';
      return;
    }

    this.isBuying = true;
    this.ticketService.vasarolJegyeket({
      rendezvenyId: this.event._id,
      jegytipusId: this.selectedJegytipusId,
      mennyiseg: db,
      kivalasztottHelyIds: this.hasSeatingPlan ? this.selectedSeatIds : []
    }).subscribe({
      next: (res) => {
        this.isBuying = false;
        this.bookingMessage = `${res.message} Számlaszám: ${res.szamla?.szamlaszam}`;
        this.selectedSeatIds.forEach(id => this.bookedSeatIds.add(id));
        this.selectedSeatIds = [];

        // Rendezvény készlet frissítése a háttérben
        this.eventService.getRendezvenyek().subscribe(updated => {
          const fresh = updated.find(e => e._id === this.event?._id);
          if (fresh) this.event = fresh;
        });
      },
      error: (err) => {
        this.isBuying = false;
        this.bookingError = err.error?.message || 'Hiba történt a jegyvásárlás során!';
      }
    });
  }
}