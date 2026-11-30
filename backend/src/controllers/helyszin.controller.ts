import { Request, Response } from 'express';
import { Helyszin } from '../models/Helyszin';
import { Jegy } from '../models/Jegy';

export const getHelyszinek = async (req: Request, res: Response) => {
  try {
    const helyszinek = await Helyszin.find();
    res.json(helyszinek);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a helyszínek lekérdezésekor' });
  }
};

export const getHelyszinById = async (req: Request, res: Response) => {
  try {
    const helyszin = await Helyszin.findById(req.params.id);
    if (!helyszin) {
      return res.status(404).json({ message: 'Helyszín nem található' });
    }
    res.json(helyszin);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a helyszín lekérdezésekor' });
  }
};

// backend/src/controllers/helyszin.controller.ts (createHelyszin részlet)
export const createHelyszin = async (req: Request, res: Response) => {
  try {
    const { nev, cim, kapacitas, helyek } = req.body;
    const currentUser = (req as any).user;

    if (!nev || !cim || kapacitas === undefined || kapacitas === null) {
      return res.status(400).json({ message: 'A név, cím és kapacitás megadása kötelező!' });
    }

    const tisztaHelyek = Array.isArray(helyek) 
      ? helyek.map((h: any) => ({
          szektor: String(h.szektor),
          sor: Number(h.sor),
          szek: Number(h.szek)
        }))
      : [];

    const ujHelyszin = new Helyszin({
      nev: String(nev).trim(),
      cim: String(cim).trim(),
      kapacitas: Number(kapacitas),
      helyek: tisztaHelyek,
      letrehozoId: currentUser.id // Tulajdonos rögzítése a hitelesített tokenből
    });

    const mentettHelyszin = await ujHelyszin.save();
    return res.status(201).json(mentettHelyszin);
  } catch (error: any) {
    return res.status(500).json({ 
      message: 'Szerver hiba a helyszín létrehozásakor', 
      details: error.message 
    });
  }
};

// Helyszín módosítása (PUT /api/helyszinek/:id)
export const updateHelyszin = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { nev, cim, kapacitas, helyek } = req.body;

    if (!nev || !cim || kapacitas === undefined || Number(kapacitas) < 1) {
      res.status(400).json({ message: 'A név, cím és legalább 1 fős kapacitás megadása kötelező!' });
      return;
    }

    const letezoHelyszin = await Helyszin.findById(id);
    if (!letezoHelyszin) {
      res.status(404).json({ message: 'A keresett helyszín nem található!' });
      return;
    }

    // 1. Székek tisztítása és a meglévő _id-k megőrzése
    const ujHelyek = Array.isArray(helyek)
      ? helyek.map((h: any) => ({
          ...(h._id ? { _id: h._id } : {}),
          szektor: String(h.szektor || '').trim().toUpperCase(),
          sor: Number(h.sor),
          szek: Number(h.szek)
        }))
      : [];

    // 2. Kapacitás-korlát ellenőrzése
    if (ujHelyek.length > Number(kapacitas)) {
      res.status(400).json({
        message: `A konfigurált székek száma (${ujHelyek.length} db) nem haladhatja meg a helyszín összkapacitását (${kapacitas} fő)!`
      });
      return;
    }

    // 3. Mezők érvényessége és duplikáció-ellenőrzés (Szektor + Sor + Szék)
    const egyediKulcsok = new Set<string>();
    for (const h of ujHelyek) {
      if (!h.szektor || h.sor < 1 || h.szek < 1 || isNaN(h.sor) || isNaN(h.szek)) {
        res.status(400).json({
          message: 'Minden széknél kötelező a szektor neve, valamint a pozitív sor- és székszám!'
        });
        return;
      }

      const kulcs = `${h.szektor}-${h.sor}-${h.szek}`;
      if (egyediKulcsok.has(kulcs)) {
        res.status(400).json({
          message: `Duplikált ülőhely található: ${h.szektor} szektor, ${h.sor}. sor, ${h.szek}. szék!`
        });
        return;
      }
      egyediKulcsok.add(kulcs);
    }

    // 4. Referenciális integritás: törölt székek ellenőrzése a Jegy.helyAdatai.helyId alapján
    const megmaradtIds = new Set(ujHelyek.filter(h => h._id).map(h => String(h._id)));
    const toroltHelyek = letezoHelyszin.helyek.filter(
      (regi: any) => regi._id && !megmaradtIds.has(String(regi._id))
    );

    if (toroltHelyek.length > 0) {
      const toroltIds = toroltHelyek.map((h: any) => h._id);
      const aktivJegy = await Jegy.findOne({
        'helyAdatai.helyId': { $in: toroltIds },
        allapot: { $ne: 'TOROLT' }
      });

      if (aktivJegy) {
        res.status(409).json({
          message: 'Nem törölhető olyan ülőhely, amelyhez már érvényes vagy felhasznált jegy tartozik!'
        });
        return;
      }
    }

    // 5. Adatok frissítése és mentése
    letezoHelyszin.nev = String(nev).trim();
    letezoHelyszin.cim = String(cim).trim();
    letezoHelyszin.kapacitas = Number(kapacitas);
    letezoHelyszin.helyek = ujHelyek as any;

    const frissitett = await letezoHelyszin.save();
    res.status(200).json(frissitett);
  } catch (error: any) {
    res.status(500).json({
      message: 'Szerver hiba a helyszín és ülőhelyek módosításakor!',
      details: error.message
    });
  }
};

// Helyszín törlése (DELETE /api/helyszinek/:id)
export const deleteHelyszin = async (req: Request, res: Response) => {
  try {
    const toroltHelyszin = await Helyszin.findByIdAndDelete(req.params.id);

    if (!toroltHelyszin) {
      return res.status(404).json({ message: 'A törölni kívánt helyszín nem található!' });
    }

    return res.json({ message: 'Helyszín sikeresen törölve', id: req.params.id });
  } catch (error: any) {
    return res.status(500).json({
      message: 'Szerver hiba a helyszín törlésekor',
      details: error.message
    });
  }
};