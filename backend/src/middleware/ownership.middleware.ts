import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Helyszin } from '../models/Helyszin';
import { Rendezveny } from '../models/Rendezveny';

export const authorizeLocationOwner = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const locationId = String(req.params.id);
    const currentUser = (req as any).user;

    if (!mongoose.Types.ObjectId.isValid(locationId)) {
      res.status(400).json({ message: 'Érvénytelen helyszín azonosító formátum!' });
      return;
    }

    const helyszin = await Helyszin.findById(locationId);
    if (!helyszin) {
      res.status(404).json({ message: 'A keresett helyszín nem található!' });
      return;
    }

    if (currentUser?.szerepkor === 'ADMIN') {
      next();
      return;
    }

    if (
      currentUser?.szerepkor === 'SZERVEZO' &&
      helyszin.letrehozoId?.toString() === currentUser.id
    ) {
      next();
      return;
    }

    res.status(403).json({
      message: 'Hozzáférés megtagadva: csak a saját maga által létrehozott helyszínt módosíthatja vagy törölheti!'
    });
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a jogosultság ellenőrzésekor.' });
  }
};

export const authorizeEventOwner = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const eventId = String(req.params.id);
    const currentUser = (req as any).user;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      res.status(400).json({ message: 'Érvénytelen rendezvény azonosító formátum!' });
      return;
    }

    const rendezveny = await Rendezveny.findById(eventId);
    if (!rendezveny) {
      res.status(404).json({ message: 'A keresett rendezvény nem található!' });
      return;
    }

    // 1. ADMIN mindenhez hozzáfér
    if (currentUser?.szerepkor === 'ADMIN') {
      next();
      return;
    }

    // 2. SZERVEZO: fő szervező (ABAC) VAGY hozzárendelt társszervező (ACL)
    const isCreator = rendezveny.szervezoId?.toString() === currentUser?.id;
    const isAssignedOrganizer = Array.isArray(rendezveny.szervezok) &&
      rendezveny.szervezok.some((orgId: any) => orgId.toString() === currentUser?.id);

    if (currentUser?.szerepkor === 'SZERVEZO' && (isCreator || isAssignedOrganizer)) {
      next();
      return;
    }

    res.status(403).json({
      message: 'Hozzáférés megtagadva: csak a rendezvény létrehozója, kijelölt társszervezője vagy ADMIN módosíthatja/törölheti!'
    });
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a rendezvény jogosultságának ellenőrzésekor.' });
  }
};