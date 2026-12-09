import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Helyszin } from '../models/location.model';

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  private apiUrl = 'http://localhost:3000/api/helyszinek';

  private helyszinekSubject = new BehaviorSubject<Helyszin[]>([]);
  public helyszinek$ = this.helyszinekSubject.asObservable();

  constructor(private http: HttpClient) {}

  getHelyszinek(): Observable<Helyszin[]> {
    return this.http.get<Helyszin[]>(this.apiUrl).pipe(
      tap(helyszinek => this.helyszinekSubject.next(helyszinek))
    );
  }

  getHelyszinById(id: string): Observable<Helyszin> {
    return this.http.get<Helyszin>(`${this.apiUrl}/${id}`);
  }

  addHelyszin(helyszin: Partial<Helyszin>): Observable<Helyszin> {
    return this.http.post<Helyszin>(this.apiUrl, helyszin).pipe(
      tap(() => {
        this.getHelyszinek().subscribe();
      })
    );
  }

  updateHelyszin(id: string, helyszin: Partial<Helyszin>): Observable<Helyszin> {
    return this.http.put<Helyszin>(`${this.apiUrl}/${id}`, helyszin).pipe(
      tap(() => {
        this.getHelyszinek().subscribe();
      })
    );
  }

  deleteHelyszin(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        // Azonnal kivesszük a helyi listából is, majd szinkronizálunk
        const aktualis = this.helyszinekSubject.value.filter(h => h._id !== id);
        this.helyszinekSubject.next(aktualis);
      })
    );
  }
}