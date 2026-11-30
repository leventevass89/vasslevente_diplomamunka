import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';

export const ACCESS_TOKEN_SECRET = process.env.JWT_SECRET || 'alapertelmezett_titkos_kulcs';
export const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'refresh_titkos_kulcs_msc';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    szerepkor: 'FELHASZNALO' | 'SZERVEZO' | 'ADMIN';
    jti?: string;
  };
}

// 1. Brute-Force védelem a belépési végpontra (15 perc alatt max 10 sikertelen kísérlet)
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Túl sok sikertelen próbálkozás. Próbáld újra 15 perc múlva!' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 2. Rövid életű Access Token ellenőrzése
export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Hiányzó autentikációs token!' });
  }

  jwt.verify(token, ACCESS_TOKEN_SECRET, (err, decoded: any) => {
    if (err) {
      // A 401-es kód jelzi a frontend interceptorának, hogy frissíteni kell a tokent!
      return res.status(401).json({ message: 'Lejárt vagy érvénytelen Access Token!' });
    }
    req.user = decoded;
    next();
  });
};

// 3. Szerepkör alapú jogosultság (RBAC)
export const requireRole = (allowedRoles: Array<'FELHASZNALO' | 'SZERVEZO' | 'ADMIN'>) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.szerepkor)) {
      return res.status(403).json({ message: 'Nincs megfelelő szerepköröd ehhez a művelethez!' });
    }
    next();
  };
};

// 4. Erőforrás-szintű tulajdonosi ellenőrzés (IDOR védelem / ABAC alap)
// Csak a saját adatait kérheti le (paramName pl. 'id' vagy 'felhasznaloId'), vagy az ADMIN
export const requireOwnershipOrAdmin = (paramName: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const requestedResourceOwnerId = req.params[paramName];

    if (!req.user) {
      return res.status(401).json({ message: 'Nem hitelesített kérés!' });
    }

    if (req.user.szerepkor === 'ADMIN' || req.user.id === requestedResourceOwnerId) {
      return next();
    }

    return res.status(403).json({ 
      message: 'Biztonsági hiba (IDOR védelem): Más felhasználó adataihoz nincs hozzáférésed!' 
    });
  };
};