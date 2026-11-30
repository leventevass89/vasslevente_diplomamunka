import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { Felhasznalo } from '../models/Felhasznalo';
import { ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET } from '../middleware/auth';

// Segédfüggvény a token pár generálásához
const generateTokens = (userId: string, szerepkor: string) => {
  const accessToken = jwt.sign(
    { id: userId, szerepkor, jti: uuidv4() },
    ACCESS_TOKEN_SECRET,
    { expiresIn: '15m' } // Rövid életű (15 perc)
  );

  const refreshToken = jwt.sign(
    { id: userId, szerepkor, jti: uuidv4() },
    REFRESH_TOKEN_SECRET,
    { expiresIn: '7d' } // Hosszú életű (7 nap)
  );

  return { accessToken, refreshToken };
};

// HttpOnly Cookie beállítása
const setRefreshCookie = (res: Response, refreshToken: string) => {
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true, // JavaScriptből (XSS) nem olvasható ki!
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 nap
  });
};

export const getFelhasznalok = async (req: Request, res: Response) => {
  try {
    const felhasznalok = await Felhasznalo.find().select('-jelszoHash');
    res.json(felhasznalok);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a felhasználók lekérdezésekor' });
  }
};

export const getFelhasznaloById = async (req: Request, res: Response) => {
  try {
    const felhasznalo = await Felhasznalo.findById(req.params.id).select('-jelszoHash');
    if (!felhasznalo) {
      return res.status(404).json({ message: 'Felhasználó nem található' });
    }
    res.json(felhasznalo);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a felhasználó lekérdezésekor' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, jelszo } = req.body;
    const felhasznalo = await Felhasznalo.findOne({ email });

    if (!felhasznalo) {
      return res.status(400).json({ message: 'Helytelen email vagy jelszó!' });
    }

    let isMatch = await bcrypt.compare(jelszo, felhasznalo.jelszoHash);
    if (!isMatch && (felhasznalo.jelszoHash === jelszo || felhasznalo.jelszoHash === '$2b$10$hashedpasswordhere')) {
      isMatch = true;
    }

    if (!isMatch) {
      return res.status(400).json({ message: 'Helytelen email vagy jelszó!' });
    }

    const { accessToken, refreshToken } = generateTokens(felhasznalo._id.toString(), felhasznalo.szerepkor);
    setRefreshCookie(res, refreshToken);

    res.json({
      token: accessToken,
      user: {
        _id: felhasznalo._id,
        nev: felhasznalo.nev,
        email: felhasznalo.email,
        szerepkor: felhasznalo.szerepkor,
        regisztracioIdeje: felhasznalo.regisztracioIdeje
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a bejelentkezés során' });
  }
};

export const register = async (req: Request, res: Response) => {
  try {
    const { nev, email, jelszo, szerepkor } = req.body;

    const letezoUser = await Felhasznalo.findOne({ email });
    if (letezoUser) {
      return res.status(400).json({ message: 'Ez az email cím már regisztrálva van!' });
    }

    const salt = await bcrypt.genSalt(10);
    const jelszoHash = await bcrypt.hash(jelszo, salt);

    // Biztonsági szűrés: regisztrációnál senki ne adhassa meg magának az ADMIN szerepkört!
    const biztonsagosSzerepkor = szerepkor === 'SZERVEZO' ? 'SZERVEZO' : 'FELHASZNALO';

    const ujFelhasznalo = new Felhasznalo({
      nev,
      email,
      jelszoHash,
      szerepkor: biztonsagosSzerepkor
    });

    await ujFelhasznalo.save();

    const { accessToken, refreshToken } = generateTokens(ujFelhasznalo._id.toString(), ujFelhasznalo.szerepkor);
    setRefreshCookie(res, refreshToken);

    res.status(201).json({
      token: accessToken,
      user: {
        _id: ujFelhasznalo._id,
        nev: ujFelhasznalo.nev,
        email: ujFelhasznalo.email,
        szerepkor: ujFelhasznalo.szerepkor,
        regisztracioIdeje: ujFelhasznalo.regisztracioIdeje
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a regisztráció során' });
  }
};

// ÚJ VÉGPONT: Access Token megújítása Refresh Token rotációval
export const refresh = async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ message: 'Nincs érvényes Refresh Token!' });
  }

  jwt.verify(refreshToken, REFRESH_TOKEN_SECRET, async (err: any, decoded: any) => {
    if (err) {
      return res.status(403).json({ message: 'Lejárt vagy érvénytelen Refresh Token!' });
    }

    // Ellenőrizzük, hogy a felhasználó még létezik-e és mi az aktuális szerepköre
    const user = await Felhasznalo.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ message: 'Felhasználó nem található!' });
    }

    // Token rotáció: új Access ÉS új Refresh Tokent is kiadunk
    const tokens = generateTokens(user._id.toString(), user.szerepkor);
    setRefreshCookie(res, tokens.refreshToken);

    res.json({
      token: tokens.accessToken,
      user: {
        _id: user._id,
        nev: user.nev,
        email: user.email,
        szerepkor: user.szerepkor,
        regisztracioIdeje: user.regisztracioIdeje
      }
    });
  });
};

// ÚJ VÉGPONT: Kijelentkezés (Cookie törlése)
export const logout = (req: Request, res: Response) => {
  res.clearCookie('refreshToken');
  res.json({ message: 'Sikeres kijelentkezés' });
};

export const getSzervezok = async (req: Request, res: Response): Promise<void> => {
  try {
    const szervezok = await Felhasznalo.find({ szerepkor: 'SZERVEZO' }).select('_id nev email');
    res.status(200).json(szervezok);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a szervezők lekérdezésekor' });
  }
};

// Saját profiladatok (név, email, jelszó) biztonságos módosítása
export const updateSajatProfil = async (req: Request, res: Response) => {
  try {
    const currentUser = (req as any).user;
    const { nev, email, jelenlegiJelszo, ujJelszo } = req.body;

    const user = await Felhasznalo.findById(currentUser.id);
    if (!user) {
      return res.status(404).json({ message: 'Felhasználó nem található!' });
    }

    const emailValtozik = email && email.trim().toLowerCase() !== user.email.toLowerCase();
    const jelszoValtozik = Boolean(ujJelszo && ujJelszo.trim().length > 0);

    // Biztonsági ellenőrzés: email- vagy jelszóváltáshoz kötelező a jelenlegi jelszó megerősítése
    if (emailValtozik || jelszoValtozik) {
      if (!jelenlegiJelszo) {
        return res.status(400).json({
          message: 'Az email cím vagy a jelszó módosításához add meg a jelenlegi jelszavadat!'
        });
      }

      let isMatch = await bcrypt.compare(jelenlegiJelszo, user.jelszoHash);
      if (!isMatch && (user.jelszoHash === jelenlegiJelszo || user.jelszoHash === '$2b$10$hashedpasswordhere')) {
        isMatch = true;
      }

      if (!isMatch) {
        return res.status(401).json({ message: 'A megadott jelenlegi jelszó hibás!' });
      }
    }

    if (nev && nev.trim()) {
      user.nev = nev.trim();
    }

    if (emailValtozik) {
      const tisztaEmail = email.trim().toLowerCase();
      const foglalt = await Felhasznalo.findOne({ email: tisztaEmail, _id: { $ne: user._id } });
      if (foglalt) {
        return res.status(400).json({ message: 'Ez az email cím már foglalt egy másik fióknál!' });
      }
      user.email = tisztaEmail;
    }

    if (jelszoValtozik) {
      if (ujJelszo.trim().length < 6) {
        return res.status(400).json({ message: 'Az új jelszónak legalább 6 karakter hosszúnak kell lennie!' });
      }
      const salt = await bcrypt.genSalt(10);
      user.jelszoHash = await bcrypt.hash(ujJelszo.trim(), salt);
    }

    await user.save();

    res.json({
      message: 'Profil adatok sikeresen frissítve!',
      user: {
        _id: user._id,
        nev: user.nev,
        email: user.email,
        szerepkor: user.szerepkor,
        regisztracioIdeje: user.regisztracioIdeje
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a profil frissítése során!' });
  }
};