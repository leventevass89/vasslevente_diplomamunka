import { Routes } from '@angular/router';
import { EventListComponent } from './components/event-list/event-list.component';
import { LocationDetailComponent } from './components/location-detail/location-detail.component';
import { AuthComponent } from './components/auth/auth.component';
import { UserListComponent } from './components/user-list/user-list.component';
import { MyTicketsComponent } from './components/my-tickets/my-tickets.component';
import { InvoicesComponent } from './components/invoices/invoices.component';
import { ProfileComponent } from './components/profile/profile.component';
import { AddLocationComponent } from './components/add-location/add-location.component';
import { EventCreateComponent } from './components/event-create/event-create.component';
import { authGuard, roleGuard } from './guards/auth.guard';
import { EventBookingComponent } from './components/event-booking/event-booking.component';
import { EventEditComponent } from './components/event-edit/event-edit.component';
import { LocationEditComponent } from './components/location-edit/location-edit.component';

export const routes: Routes = [
  // Publikus oldalak (bárki elérheti)
  { path: '', component: EventListComponent },
  { path: 'helyszin', component: LocationDetailComponent },
  { path: 'login', component: AuthComponent },

  // Védett felhasználói oldalak (bármilyen bejelentkezett szerepkörrel)
  { path: 'sajat-jegyek', component: MyTicketsComponent, canActivate: [authGuard] },
  { path: 'szamlak', component: InvoicesComponent, canActivate: [authGuard] },
  { path: 'profil', component: ProfileComponent, canActivate: [authGuard] },

  // Szerepkörhöz kötött oldalak (RBAC)
  { 
    path: 'uj-rendezveny', 
    component: EventCreateComponent, 
    canActivate: [roleGuard(['ADMIN', 'SZERVEZO'])] 
  },
  { 
    path: 'rendezveny-szerkesztes/:id', 
    component: EventEditComponent, 
    canActivate: [roleGuard(['ADMIN', 'SZERVEZO'])] 
  },
  { 
    path: 'uj-helyszin', 
    component: AddLocationComponent, 
    canActivate: [roleGuard(['ADMIN', 'SZERVEZO'])] 
  },
  { 
    path: 'helyszin-szerkesztes/:id', 
    component: LocationEditComponent, 
    canActivate: [roleGuard(['ADMIN', 'SZERVEZO'])] 
  },
  { 
    path: 'felhasznalok', 
    component: UserListComponent, 
    canActivate: [roleGuard(['ADMIN'])] 
  },
  { path: 'vasarlas/:id', component: EventBookingComponent, canActivate: [authGuard] },

  // Ismeretlen útvonal átirányítása a főoldalra
  { path: '**', redirectTo: '' }
];