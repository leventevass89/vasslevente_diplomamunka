import { Request, Response } from 'express';
import { Szamla } from '../models/Szamla';

export const getSzamlak = async (req: Request, res: Response): Promise<void> => {
  try {
    const szamlak = await Szamla.find()
      .populate('felhasznaloId', 'nev email')
      .sort({ createdAt: -1 });
    res.status(200).json(szamlak);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a számlák lekérdezésekor' });
  }
};

export const getSzamlakByFelhasznaloId = async (req: Request, res: Response): Promise<void> => {
  try {
    const felhasznaloId = String(req.params.felhasznaloId);
    const szamlak = await Szamla.find({ felhasznaloId })
      .populate('szamlatetelek.jegyIdk', 'egyediAzon helyAdatai allapot')
      .sort({ createdAt: -1 });
    res.status(200).json(szamlak);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a felhasználó számláinak lekérdezésekor' });
  }
};