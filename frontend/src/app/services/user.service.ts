import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom, of, tap, catchError } from 'rxjs';
import { Felhasznalo, AuthResponse } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = 'http://localhost:3000/api/felhasznalok';

  // Access Token és User állapot kizárólag a memóriában (XSS-biztos)
  private accessToken: string | null = null;
  private currentUserSubject = new BehaviorSubject<Felhasznalo | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  // Oldalbetöltéskor (F5) lefutó szinkronizáció a HttpOnly Refresh Cookie alapján
  initSession(): Promise<void> {
    return firstValueFrom(
      this.refreshToken().pipe(
        catchError(() => {
          this.accessToken = null;
          this.currentUserSubject.next(null);
          return of(null);
        })
      )
    ).then(() => void 0);
  }

  public get currentUserValue(): Felhasznalo | null {
    return this.currentUserSubject.value;
  }

  public getToken(): string | null {
    return this.accessToken;
  }

  public setToken(token: string): void {
    this.accessToken = token;
  }

  getFelhasznalok(): Observable<Felhasznalo[]> {
    return this.http.get<Felhasznalo[]>(this.apiUrl);
  }

  login(email: string, jelszo: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/login`,
      { email, jelszo },
      { withCredentials: true }
    ).pipe(
      tap(res => {
        this.accessToken = res.token;
        this.currentUserSubject.next(res.user);
      })
    );
  }

  register(nev: string, email: string, jelszo: string, szerepkor: 'FELHASZNALO' | 'SZERVEZO'): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/register`,
      { nev, email, jelszo, szerepkor },
      { withCredentials: true }
    ).pipe(
      tap(res => {
        this.accessToken = res.token;
        this.currentUserSubject.next(res.user);
      })
    );
  }

  refreshToken(): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/refresh`,
      {},
      { withCredentials: true }
    ).pipe(
      tap(res => {
        this.accessToken = res.token;
        if (res.user) {
          this.currentUserSubject.next(res.user);
        }
      })
    );
  }

  logout(): void {
    this.http.post(`${this.apiUrl}/logout`, {}, { withCredentials: true }).subscribe({
      error: () => {}
    });
    this.accessToken = null;
    localStorage.removeItem('user');
    this.currentUserSubject.next(null);
  }

  getSzervezok(): Observable<{ _id: string; nev: string; email: string }[]> {
    return this.http.get<{ _id: string; nev: string; email: string }[]>(`${this.apiUrl}/szervezok`);
  }

  updateProfil(payload: {
    nev?: string;
    email?: string;
    jelenlegiJelszo?: string;
    ujJelszo?: string;
  }): Observable<{ message: string; user: Felhasznalo }> {
    return this.http
      .put<{ message: string; user: Felhasznalo }>(`${this.apiUrl}/profil`, payload)
      .pipe(
        tap(res => {
          if (res.user) {
            this.currentUserSubject.next(res.user);
          }
        })
      );
  }
}