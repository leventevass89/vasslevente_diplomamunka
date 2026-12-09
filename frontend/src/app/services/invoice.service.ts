import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Szamla } from '../models/invoice.model';

@Injectable({
  providedIn: 'root'
})
export class InvoiceService {
  private apiUrl = 'http://localhost:3000/api/szamlak';

  constructor(private http: HttpClient) {}

  getSajatSzamlak(felhasznaloId: string): Observable<Szamla[]> {
    return this.http.get<Szamla[]>(`${this.apiUrl}/felhasznalo/${felhasznaloId}`);
  }

  getSzamlaById(id: string): Observable<Szamla> {
    return this.http.get<Szamla>(`${this.apiUrl}/${id}`);
  }
}