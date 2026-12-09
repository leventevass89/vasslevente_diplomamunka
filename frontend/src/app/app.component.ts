import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { UserService } from './services/user.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="navbar">
      <div class="nav-inner">
        <a routerLink="/" class="nav-brand">
          <span class="brand-icon">🏟️</span>
          <div class="brand-text">
            <span class="brand-title">EVENT ARENA</span>
            <span class="brand-sub">RENDEZVÉNYKÖZPONT</span>
          </div>
        </a>

        <nav class="nav-links">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}">Események</a>
          <a routerLink="/helyszin" routerLinkActive="active">Rendezvényhelyszínek</a>

          <!-- Bejelentkezett felhasználóknak megjelenő menüpontok -->
          <ng-container *ngIf="userService.currentUser$ | async as user; else loggedOutTemplate">
            <a routerLink="/sajat-jegyek" routerLinkActive="active">Saját Jegyek</a>

            <a *ngIf="user.szerepkor === 'ADMIN' || user.szerepkor === 'SZERVEZO'"
               routerLink="/uj-rendezveny"
               routerLinkActive="active">
              + Új Rendezvény
            </a>

            <a *ngIf="user.szerepkor === 'ADMIN' || user.szerepkor === 'SZERVEZO'"
               routerLink="/uj-helyszin"
               routerLinkActive="active">
              + Új Helyszín
            </a>

            <a *ngIf="user.szerepkor === 'ADMIN'"
               routerLink="/felhasznalok"
               routerLinkActive="active">
              Felhasználók
            </a>

            <a routerLink="/profil" routerLinkActive="active" class="profile-pill">
              👤 {{ user.nev }}
            </a>

            <button (click)="logout()" class="logout-btn">Kilépés</button>
          </ng-container>

          <!-- Kijelentkezett állapotban megjelenő sárga CTA gomb -->
          <ng-template #loggedOutTemplate>
            <a routerLink="/login" routerLinkActive="active" class="gold-cta-btn">Bejelentkezés</a>
          </ng-template>
        </nav>
      </div>
    </header>

    <main class="page-content">
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .navbar {
      position: sticky;
      top: 0;
      z-index: 1000;
      width: 100%;
      background: rgba(19, 29, 39, 0.88);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
      transition: background 0.25s ease;

      .nav-inner {
        max-width: 1280px;
        margin: 0 auto;
        padding: 0.9rem 2rem;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1.5rem;
        flex-wrap: wrap;
      }

      .nav-brand {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        text-decoration: none;
        color: #ffffff;

        .brand-icon {
          font-size: 1.75rem;
          filter: drop-shadow(0 0 8px rgba(245, 197, 24, 0.4));
        }

        .brand-text {
          display: flex;
          flex-direction: column;
          line-height: 1.1;

          .brand-title {
            font-weight: 800;
            font-size: 1.05rem;
            letter-spacing: 1.5px;
            color: #ffffff;
          }

          .brand-sub {
            font-size: 0.65rem;
            font-weight: 700;
            letter-spacing: 2px;
            color: #f5c518;
          }
        }
      }

      .nav-links {
        display: flex;
        gap: 1.35rem;
        align-items: center;
        flex-wrap: wrap;

        a {
          color: #e2e8f0;
          text-decoration: none;
          font-size: 0.88rem;
          font-weight: 600;
          letter-spacing: 0.3px;
          padding: 0.4rem 0.2rem;
          position: relative;
          transition: color 0.2s ease;

          &:hover {
            color: #38bdf8;
          }

          &.active {
            color: #38bdf8;
          }

          &.active::after {
            content: '';
            position: absolute;
            left: 0;
            right: 0;
            bottom: -4px;
            height: 2px;
            background: #38bdf8;
            border-radius: 2px;
          }

          &.profile-pill {
            border: 1px solid rgba(255, 255, 255, 0.25);
            padding: 0.45rem 0.95rem;
            border-radius: 10px;
            color: #ffffff;
            background: rgba(255, 255, 255, 0.04);

            &:hover, &.active {
              border-color: #f5c518;
              color: #f5c518;
            }

            &.active::after {
              display: none;
            }
          }

          &.gold-cta-btn {
            background: #f5c518;
            color: #111827;
            font-weight: 700;
            padding: 0.55rem 1.35rem;
            border-radius: 10px;
            box-shadow: 0 4px 14px rgba(245, 197, 24, 0.28);
            transition: all 0.2s ease;

            &:hover {
              background: #ffd43b;
              color: #111827;
              transform: translateY(-1px);
            }

            &.active::after {
              display: none;
            }
          }
        }

        .logout-btn {
          background: rgba(239, 68, 68, 0.16);
          color: #fca5a5;
          border: 1px solid rgba(239, 68, 68, 0.35);
          font-family: inherit;
          font-size: 0.85rem;
          font-weight: 600;
          padding: 0.45rem 0.95rem;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s ease;

          &:hover {
            background: #dc2626;
            color: #ffffff;
            border-color: #dc2626;
          }
        }
      }
    }

    .page-content {
      min-height: calc(100vh - 76px);
    }
  `]
})
export class AppComponent {
  constructor(public userService: UserService, private router: Router) {}

  logout(): void {
    this.userService.logout();
    this.router.navigate(['/login']);
  }
}