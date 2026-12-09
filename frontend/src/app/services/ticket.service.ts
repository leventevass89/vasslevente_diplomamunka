import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Jegy } from '../models/ticket.model';

export interface VasarlasKeres {
  rendezvenyId: string;
  jegytipusId: string;
  mennyiseg: number;
  kivalasztottHelyIds?: string[];
}

export interface VasarlasValasz {
  message: string;
  jegyek: Jegy[];
  szamla: any;
}

@Injectable({
  providedIn: 'root'
})
export class TicketService {
  private apiUrl = 'http://localhost:3000/api/jegyek';
  private szamlakApiUrl = 'http://localhost:3000/api/szamlak';

  constructor(private http: HttpClient) {}

  getOsszesJegy(): Observable<Jegy[]> {
    return this.http.get<Jegy[]>(this.apiUrl);
  }

  getJegyekByFelhasznaloId(felhasznaloId: string): Observable<Jegy[]> {
    return this.http.get<Jegy[]>(`${this.apiUrl}/felhasznalo/${felhasznaloId}`);
  }

  getFoglaltHelyek(rendezvenyId: string): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/rendezveny/${rendezvenyId}/foglalt-helyek`);
  }

  vasarolJegyeket(payload: VasarlasKeres): Observable<VasarlasValasz> {
    return this.http.post<VasarlasValasz>(`${this.apiUrl}/vasarlas`, payload);
  }

  getSzamlakByFelhasznaloId(felhasznaloId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.szamlakApiUrl}/felhasznalo/${felhasznaloId}`);
  }
}