import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TicketService } from '../../services/ticket.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-my-tickets',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './my-tickets.component.html',
  styleUrl: './my-tickets.component.scss'
})
export class MyTicketsComponent implements OnInit {
  activeTab: 'tickets' | 'invoices' = 'tickets';

  tickets: any[] = [];
  invoices: any[] = [];

  isLoading = false;
  errorMessage = '';
  selectedTicketForQr: any | null = null;

  constructor(
    private ticketService: TicketService,
    public userService: UserService
  ) {}

  ngOnInit(): void {
    this.userService.currentUser$.subscribe(user => {
      if (user?._id) {
        this.loadUserData(user._id);
      }
    });
  }

  loadUserData(userId: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.ticketService.getJegyekByFelhasznaloId(userId).subscribe({
      next: (data) => {
        this.tickets = data || [];
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Hiba történt a jegyek betöltésekor!';
      }
    });

    this.ticketService.getSzamlakByFelhasznaloId(userId).subscribe({
      next: (data) => {
        this.invoices = data || [];
      },
      error: (err) => {
        if (!this.errorMessage) {
          this.errorMessage = err.error?.message || 'Hiba történt a számlák betöltésekor!';
        }
      }
    });
  }

  getQrCodeImageUrl(qrData: string): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(qrData || '')}`;
  }

  openQrModal(ticket: any): void {
    this.selectedTicketForQr = ticket;
  }

  closeQrModal(): void {
    this.selectedTicketForQr = null;
  }

  downloadInvoiceTxt(inv: any): void {
    const sorok = [
      '====================================================',
      '           ELEKTRONIKUS SZÁMLA BIZONYLAT            ',
      '====================================================',
      `Számlaszám:      ${inv.szamlaszam}`,
      `Kiállítás kelte: ${new Date(inv.kelt).toLocaleString('hu-HU')}`,
      `Teljesítés:      ${new Date(inv.teljesites).toLocaleString('hu-HU')}`,
      `Vevő neve:       ${this.userService.currentUserValue?.nev || 'Felhasználó'}`,
      `Vevő email:      ${this.userService.currentUserValue?.email || ''}`,
      '----------------------------------------------------',
      'TÉTELEK:'
    ];

    for (const tetel of inv.szamlatetelek || []) {
      sorok.push(`- ${tetel.megnevezes}`);
      sorok.push(`  Mennyiség: ${tetel.mennyiseg} db x ${tetel.bruttoEgysegar} Ft = ${tetel.bruttoOsszeg} Ft`);
      if (Array.isArray(tetel.jegyIdk) && tetel.jegyIdk.length > 0) {
        const azonositok = tetel.jegyIdk.map((j: any) => j.egyediAzon || j).join(', ');
        sorok.push(`  Jegy azonosítók: ${azonositok}`);
      }
    }

    sorok.push('----------------------------------------------------');
    sorok.push(`FIZETETT VÉGÖSSZEG: ${inv.vegosszeg} Ft`);
    sorok.push('====================================================');

    const blob = new Blob([sorok.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${inv.szamlaszam}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
  }
}