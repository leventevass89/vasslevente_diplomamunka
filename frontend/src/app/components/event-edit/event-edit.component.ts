import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EventService } from '../../services/event.service';
import { LocationService } from '../../services/location.service';
import { UserService } from '../../services/user.service';
import { Rendezveny, Jegytipus } from '../../models/event.model';
import { Helyszin } from '../../models/location.model';

@Component({
  selector: 'app-event-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './event-edit.component.html',
  styleUrl: './event-edit.component.scss'
})
export class EventEditComponent implements OnInit {
  event: Rendezveny | null = null;
  locations: Helyszin[] = [];
  availableOrganizers: { _id: string; nev: string; email: string }[] = [];

  editHelyszinId: string = '';
  editKezdes: string = '';
  editBefejezes: string = '';
  editSzervezok: string[] = [];

  // Borítókép kezelése
  selectedCoverFile: File | null = null;
  coverPreviewUrl: string | null = null;
  removeExistingCover = false;

  isLoading = true;
  isSaving = false;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public eventService: EventService,
    private locationService: LocationService,
    public userService: UserService
  ) {}

  ngOnInit(): void {
    const eventId = this.route.snapshot.paramMap.get('id');
    if (!eventId) {
      this.router.navigate(['/']);
      return;
    }

    this.locationService.getHelyszinek().subscribe({
      next: (locs) => (this.locations = locs || [])
    });

    this.userService.getSzervezok().subscribe({
      next: (orgs) => (this.availableOrganizers = orgs || []),
      error: () => {}
    });

    this.eventService.getRendezvenyek().subscribe({
      next: (events) => {
        const found = (events || []).find(e => e._id === eventId);
        if (!found) {
          this.errorMessage = 'A keresett rendezvény nem található!';
          this.isLoading = false;
          return;
        }

        // ABAC + ACL jogosultság ellenőrzése
        if (!this.canManageEvent(found)) {
          alert('Nincs jogosultságod ennek a rendezvénynek a szerkesztéséhez!');
          this.router.navigate(['/']);
          return;
        }

        this.event = JSON.parse(JSON.stringify(found));
        this.editHelyszinId = this.extractId(found.helyszinId);
        this.editKezdes = this.toDateTimeLocal(found.kezdes);
        this.editBefejezes = this.toDateTimeLocal(found.befejezes);
        this.editSzervezok = Array.isArray(found.szervezok)
          ? found.szervezok.map((o: any) => this.extractId(o))
          : [];

        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Hiba történt a rendezvény betöltésekor!';
        this.isLoading = false;
      }
    });
  }

  extractId(field: any): string {
    if (!field) return '';
    return typeof field === 'object' ? field._id : String(field);
  }

  canManageEvent(event: Rendezveny): boolean {
    const currentUser = this.userService.currentUserValue;
    if (!currentUser) return false;
    if (currentUser.szerepkor === 'ADMIN') return true;

    if (currentUser.szerepkor === 'SZERVEZO') {
      const creatorId = this.extractId(event.szervezoId);
      const isCreator = creatorId === currentUser._id;
      const isCoOrganizer = Array.isArray(event.szervezok) &&
        event.szervezok.some((org: any) => this.extractId(org) === currentUser._id);
      return isCreator || isCoOrganizer;
    }

    return false;
  }

  canManageCoOrganizers(): boolean {
    if (!this.event) return false;
    const currentUser = this.userService.currentUserValue;
    if (!currentUser) return false;
    if (currentUser.szerepkor === 'ADMIN') return true;
    return this.extractId(this.event.szervezoId) === currentUser._id;
  }

  private toDateTimeLocal(dateStr: string): string {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
  }

  get displayedCoverUrl(): string {
    if (this.coverPreviewUrl) return this.coverPreviewUrl;
    if (!this.removeExistingCover && this.event?.boritokepUrl) {
      return this.eventService.getCoverImageUrl(this.event.boritokepUrl);
    }
    return '';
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
    this.removeExistingCover = false;

    const reader = new FileReader();
    reader.onload = () => {
      this.coverPreviewUrl = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  clearCoverImage(): void {
    this.selectedCoverFile = null;
    this.coverPreviewUrl = null;
    this.removeExistingCover = true;
  }

  getSelectableCoOrganizers() {
    if (!this.event) return [];
    const creatorId = this.extractId(this.event.szervezoId);
    return this.availableOrganizers.filter(org => org._id !== creatorId);
  }

  isCoOrganizerSelected(orgId: string): boolean {
    return this.editSzervezok.includes(orgId);
  }

  toggleCoOrganizer(orgId: string): void {
    if (this.editSzervezok.includes(orgId)) {
      this.editSzervezok = this.editSzervezok.filter(id => id !== orgId);
    } else {
      this.editSzervezok.push(orgId);
    }
  }

  addTicketType(): void {
    if (!this.event) return;
    this.event.jegytipusok.push({
      megnevezes: '',
      ar: 0,
      darabszam: 10,
      elerhetoDarabszam: 10
    });
  }

  removeTicketType(index: number): void {
    if (!this.event || this.event.jegytipusok.length <= 1) return;
    this.event.jegytipusok.splice(index, 1);
  }

  saveChanges(): void {
    if (!this.event || !this.event._id) return;
    this.errorMessage = '';

    if (!this.event.nev.trim() || !this.event.leiras.trim() || !this.editHelyszinId || !this.editKezdes || !this.editBefejezes) {
      this.errorMessage = 'Minden kötelező mező kitöltése szükséges!';
      return;
    }

    if (new Date(this.editKezdes) >= new Date(this.editBefejezes)) {
      this.errorMessage = 'A kezdés időpontjának korábbinak kell lennie a befejezésnél!';
      return;
    }

    const payload: Partial<Rendezveny> = {
      nev: this.event.nev.trim(),
      leiras: this.event.leiras.trim(),
      helyszinId: this.editHelyszinId,
      kezdes: this.editKezdes,
      befejezes: this.editBefejezes,
      allapot: this.event.allapot,
      ...(this.removeExistingCover && !this.selectedCoverFile ? { boritokepUrl: '' } : {}),
      jegytipusok: this.event.jegytipusok.map((jt: Jegytipus) => ({
        ...(jt._id ? { _id: jt._id } : {}),
        megnevezes: jt.megnevezes.trim(),
        ar: Number(jt.ar),
        darabszam: Number(jt.darabszam),
        elerhetoDarabszam: Number(jt.elerhetoDarabszam ?? jt.darabszam)
      })),
      szervezok: this.editSzervezok
    };

    this.isSaving = true;
    this.eventService.updateRendezveny(this.event._id, payload, this.selectedCoverFile).subscribe({
      next: () => {
        this.isSaving = false;
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err.error?.message || 'Hiba történt a rendezvény módosításakor!';
      }
    });
  }
}