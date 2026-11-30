import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Rendezveny } from '../models/Rendezveny';
import { Helyszin } from '../models/Helyszin';
import { Jegy } from '../models/Jegy';

const parseJsonField = (value: any) => {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
};

export const getRendezvenyek = async (req: Request, res: Response): Promise<void> => {
  try {
    const rendezvenyek = await Rendezveny.find()
      .populate('helyszinId', 'nev cim kapacitas')
      .populate('szervezoId', 'nev email')
      .sort({ kezdes: 1 });
    res.status(200).json(rendezvenyek);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a rendezvények lekérdezésekor' });
  }
};

export const getRendezvenyById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Érvénytelen rendezvény azonosító!' });
      return;
    }

    const rendezveny = await Rendezveny.findById(id)
      .populate('helyszinId')
      .populate('szervezoId', 'nev email')
      .populate('szervezok', 'nev email');

    if (!rendezveny) {
      res.status(404).json({ message: 'A keresett rendezvény nem található!' });
      return;
    }

    res.status(200).json(rendezveny);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a rendezvény lekérdezésekor' });
  }
};

export const createRendezveny = async (req: Request, res: Response): Promise<void> => {
  try {
    const { nev, leiras, helyszinId, kezdes, befejezes, allapot, jegytipusok, szervezok } = req.body;
    const currentUser = (req as any).user;

    const parsedJegytipusok = parseJsonField(jegytipusok);
    const parsedSzervezok = parseJsonField(szervezok);

    const uploadedFile = (req as any).file;
    const boritokepUrl = uploadedFile
      ? `/uploads/${uploadedFile.filename}`
      : (req.body.boritokepUrl ? String(req.body.boritokepUrl).trim() : '');

    if (!nev || !leiras || !helyszinId || !kezdes || !befejezes) {
      res.status(400).json({ message: 'A név, leírás, helyszín, kezdés és befejezés megadása kötelező!' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(helyszinId)) {
      res.status(400).json({ message: 'Érvénytelen helyszín azonosító!' });
      return;
    }

    const start = new Date(kezdes);
    const end = new Date(befejezes);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
      res.status(400).json({ message: 'A kezdés időpontjának korábbinak kell lennie a befejezésnél!' });
      return;
    }

    // 1. Helyszín létezésének ellenőrzése
    const helyszin = await Helyszin.findById(helyszinId);
    if (!helyszin) {
      res.status(404).json({ message: 'A kiválasztott helyszín nem létezik!' });
      return;
    }

    // 2. Jegytípusok tisztítása és kapacitás ellenőrzése
    const tisztaJegytipusok = Array.isArray(parsedJegytipusok)
      ? parsedJegytipusok.map((j: any) => {
          const db = Number(j.darabszam);
          return {
            megnevezes: String(j.megnevezes || '').trim(),
            ar: Number(j.ar),
            darabszam: db,
            elerhetoDarabszam: j.elerhetoDarabszam !== undefined ? Number(j.elerhetoDarabszam) : db
          };
        })
      : [];

    if (tisztaJegytipusok.length === 0) {
      res.status(400).json({ message: 'Legalább egy jegytípust meg kell adni!' });
      return;
    }

    for (const j of tisztaJegytipusok) {
      if (!j.megnevezes || j.ar < 0 || j.darabszam < 1 || isNaN(j.ar) || isNaN(j.darabszam)) {
        res.status(400).json({ message: 'Minden jegytípusnál kötelező a megnevezés, a nemnegatív ár és legalább 1 db mennyiség!' });
        return;
      }
    }

    const osszesJegyDb = tisztaJegytipusok.reduce((sum, j) => sum + j.darabszam, 0);
    if (osszesJegyDb > helyszin.kapacitas) {
      res.status(400).json({
        message: `A jegyek összdarabszáma (${osszesJegyDb} db) meghaladja a helyszín kapacitását (${helyszin.kapacitas} fő)!`
      });
      return;
    }

    // 3. Időpont-ütközés védelem ugyanazon a helyszínen
    const utkozoRendezveny = await Rendezveny.findOne({
      helyszinId,
      allapot: 'AKTIV',
      kezdes: { $lt: end },
      befejezes: { $gt: start }
    });

    if (utkozoRendezveny) {
      res.status(409).json({
        message: `A kiválasztott helyszín ebben az idősávban már foglalt („${utkozoRendezveny.nev}”)!`
      });
      return;
    }

    // 4. Társszervezők szűrése (érvényes ObjectId-k, fő szervező duplikálása nélkül)
    const tisztaSzervezok = Array.isArray(parsedSzervezok)
      ? Array.from(new Set(parsedSzervezok.filter((id: string) => mongoose.Types.ObjectId.isValid(id) && id !== currentUser.id)))
      : [];

    const ujRendezveny = new Rendezveny({
      nev: String(nev).trim(),
      leiras: String(leiras).trim(),
      helyszinId,
      szervezoId: currentUser.id,
      szervezok: tisztaSzervezok,
      kezdes: start,
      befejezes: end,
      allapot: allapot || 'AKTIV',
      boritokepUrl,
      jegytipusok: tisztaJegytipusok
    });

    const mentett = await ujRendezveny.save();
    const populated = await Rendezveny.findById(mentett._id)
      .populate('helyszinId', 'nev cim kapacitas')
      .populate('szervezoId', 'nev email');

    res.status(201).json(populated);
  } catch (error: any) {
    res.status(500).json({ message: 'Szerver hiba a rendezvény létrehozásakor!', details: error.message });
  }
};

export const updateRendezveny = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { nev, leiras, helyszinId, kezdes, befejezes, allapot, jegytipusok, szervezok } = req.body;

    const parsedJegytipusok = parseJsonField(jegytipusok);
    const parsedSzervezok = parseJsonField(szervezok);

    const letezo = await Rendezveny.findById(id);
    if (!letezo) {
      res.status(404).json({ message: 'A keresett rendezvény nem található!' });
      return;
    }

    const start = kezdes ? new Date(kezdes) : letezo.kezdes;
    const end = befejezes ? new Date(befejezes) : letezo.befejezes;
    if (start >= end) {
      res.status(400).json({ message: 'A kezdés időpontjának korábbinak kell lennie a befejezésnél!' });
      return;
    }

    const celHelyszinId = helyszinId || letezo.helyszinId;
    const helyszin = await Helyszin.findById(celHelyszinId);
    if (!helyszin) {
      res.status(404).json({ message: 'A kiválasztott helyszín nem létezik!' });
      return;
    }

    // Ütközésvizsgálat (önmagát kizárva)
    const utkozo = await Rendezveny.findOne({
      _id: { $ne: id },
      helyszinId: celHelyszinId,
      allapot: 'AKTIV',
      kezdes: { $lt: end },
      befejezes: { $gt: start }
    });

    if (utkozo) {
      res.status(409).json({
        message: `A kiválasztott helyszín ebben az idősávban már foglalt („${utkozo.nev}”)!`
      });
      return;
    }

    if (Array.isArray(parsedJegytipusok)) {
      const osszesDb = parsedJegytipusok.reduce((sum: number, j: any) => sum + Number(j.darabszam || 0), 0);
      if (osszesDb > helyszin.kapacitas) {
        res.status(400).json({
          message: `A jegyek összdarabszáma (${osszesDb} db) meghaladja a helyszín kapacitását (${helyszin.kapacitas} fő)!`
        });
        return;
      }
      letezo.jegytipusok = parsedJegytipusok as any;
    }

    const uploadedFile = (req as any).file;
    if (uploadedFile) {
      letezo.boritokepUrl = `/uploads/${uploadedFile.filename}`;
    } else if (req.body.boritokepUrl !== undefined) {
      letezo.boritokepUrl = String(req.body.boritokepUrl).trim();
    }

    if (nev) letezo.nev = String(nev).trim();
    if (leiras) letezo.leiras = String(leiras).trim();
    letezo.helyszinId = celHelyszinId;
    letezo.kezdes = start;
    letezo.befejezes = end;
    if (allapot) letezo.allapot = allapot;

    if (Array.isArray(parsedSzervezok)) {
      letezo.szervezok = Array.from(
        new Set(parsedSzervezok.filter((orgId: string) => mongoose.Types.ObjectId.isValid(orgId) && orgId !== letezo.szervezoId.toString()))
      ) as any;
    }

    const frissitett = await letezo.save();
    const populated = await Rendezveny.findById(frissitett._id)
      .populate('helyszinId', 'nev cim kapacitas')
      .populate('szervezoId', 'nev email');

    res.status(200).json(populated);
  } catch (error: any) {
    res.status(500).json({ message: 'Szerver hiba a rendezvény módosításakor!', details: error.message });
  }
};

export const deleteRendezveny = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);

    // Referenciális integritás: ne lehessen törölni, ha már váltottak rá jegyet
    const eladottJegy = await Jegy.findOne({ rendezvenyId: id, allapot: { $ne: 'TOROLT' } });
    if (eladottJegy) {
      res.status(409).json({
        message: 'A rendezvény nem törölhető, mert már váltottak rá jegyet! Állítsd az állapotát LEZART vagy INAKTIV értékre.'
      });
      return;
    }

    const torolt = await Rendezveny.findByIdAndDelete(id);
    if (!torolt) {
      res.status(404).json({ message: 'A keresett rendezvény nem található!' });
      return;
    }

    res.status(200).json({ message: 'Rendezvény sikeresen törölve!' });
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a rendezvény törlésekor!' });
  }
};