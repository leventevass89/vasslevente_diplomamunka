import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { UserService } from '../services/user.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const userService = inject(UserService);
  const router = inject(Router);
  const token = userService.getToken();

  // Minden kéréshez engedélyezzük a sütiket (withCredentials)
  let authReq = req.clone({
    withCredentials: true,
    ...(token ? { setHeaders: { Authorization: `Bearer ${token}` } } : {})
  });

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // Ha 401-es (lejárt/hiányzó token) hibát kapunk, és nem maga a login/refresh hívás hibázott:
      if (error.status === 401 && !req.url.includes('/login') && !req.url.includes('/refresh')) {
        return userService.refreshToken().pipe(
          switchMap((res) => {
            // Az új tokennel újraküldjük az eredeti kérést
            const retryReq = req.clone({
              withCredentials: true,
              setHeaders: { Authorization: `Bearer ${res.token}` }
            });
            return next(retryReq);
          }),
          catchError((refreshErr) => {
            // Ha a Refresh Token is lejárt, kiléptetjük a felhasználót
            userService.logout();
            router.navigate(['/login']);
            return throwError(() => refreshErr);
          })
        );
      }

      return throwError(() => error);
    })
  );
};