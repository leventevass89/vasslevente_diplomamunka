import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Rendezveny } from '../models/event.model';

@Injectable({
  providedIn: 'root'
})
export class EventService {
  private backendOrigin = 'http://localhost:3000';
  private apiUrl = `${this.backendOrigin}/api/rendezvenyek`;

  private rendezvenyekSubject = new BehaviorSubject<Rendezveny[]>([]);
  public rendezvenyek$ = this.rendezvenyekSubject.asObservable();

  constructor(private http: HttpClient) {}

  getCoverImageUrl(path?: string): string {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
      return path;
    }
    return `${this.backendOrigin}${path.startsWith('/') ? '' : '/'}${path}`;
  }

  private buildPayload(data: Partial<Rendezveny>, file?: File | null): FormData | Partial<Rendezveny> {
    if (!file) return data;

    const formData = new FormData();
    if (data.nev !== undefined) formData.append('nev', data.nev);
    if (data.leiras !== undefined) formData.append('leiras', data.leiras);
    if (data.helyszinId !== undefined) formData.append('helyszinId', String(data.helyszinId));
    if (data.kezdes !== undefined) formData.append('kezdes', data.kezdes);
    if (data.befejezes !== undefined) formData.append('befejezes', data.befejezes);
    if (data.allapot !== undefined) formData.append('allapot', data.allapot);
    if (data.jegytipusok !== undefined) formData.append('jegytipusok', JSON.stringify(data.jegytipusok));
    if (data.szervezok !== undefined) formData.append('szervezok', JSON.stringify(data.szervezok));

    formData.append('boritokep', file);
    return formData;
  }

  getRendezvenyek(): Observable<Rendezveny[]> {
    return this.http.get<Rendezveny[]>(this.apiUrl).pipe(
      tap(data => this.rendezvenyekSubject.next(data))
    );
  }

  getRendezvenyById(id: string): Observable<Rendezveny> {
    return this.http.get<Rendezveny>(`${this.apiUrl}/${id}`);
  }

  createRendezveny(rendezveny: Rendezveny, coverFile?: File | null): Observable<Rendezveny> {
    const body = this.buildPayload(rendezveny, coverFile);
    return this.http.post<Rendezveny>(this.apiUrl, body).pipe(
      tap(uj => {
        const aktualis = this.rendezvenyekSubject.value;
        this.rendezvenyekSubject.next([...aktualis, uj]);
      })
    );
  }

  updateRendezveny(id: string, rendezveny: Partial<Rendezveny>, coverFile?: File | null): Observable<Rendezveny> {
    const body = this.buildPayload(rendezveny, coverFile);
    return this.http.put<Rendezveny>(`${this.apiUrl}/${id}`, body).pipe(
      tap(frissitett => {
        const aktualis = this.rendezvenyekSubject.value.map(r => r._id === id ? frissitett : r);
        this.rendezvenyekSubject.next(aktualis);
      })
    );
  }

  deleteRendezveny(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        const aktualis = this.rendezvenyekSubject.value.filter(r => r._id !== id);
        this.rendezvenyekSubject.next(aktualis);
      })
    );
  }
}