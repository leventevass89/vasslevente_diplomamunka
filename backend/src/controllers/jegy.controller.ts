import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { Jegy } from '../models/Jegy';
import { Rendezveny } from '../models/Rendezveny';
import { Helyszin } from '../models/Helyszin';
import { Szamla } from '../models/Szamla';

// Összes jegy lekérése (Admin felülethez)
export const getJegyek = async (req: Request, res: Response): Promise<void> => {
  try {
    const jegyek = await Jegy.find()
      .populate('rendezvenyId', 'nev kezdes befejezes')
      .populate('felhasznaloId', 'nev email')
      .sort({ createdAt: -1 });
    res.status(200).json(jegyek);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a jegyek lekérdezésekor' });
  }
};

// Egy adott felhasználóhoz tartozó jegyek lekérése (rendezvény és helyszín adatokkal)
export const getJegyekByFelhasznaloId = async (req: Request, res: Response): Promise<void> => {
  try {
    const felhasznaloId = String(req.params.felhasznaloId);
    const jegyek = await Jegy.find({ felhasznaloId })
      .populate({
        path: 'rendezvenyId',
        select: 'nev kezdes befejezes allapot helyszinId',
        populate: { path: 'helyszinId', select: 'nev cim' }
      })
      .sort({ createdAt: -1 });
    res.status(200).json(jegyek);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a felhasználó jegyeinek lekérdezésekor' });
  }
};

// Adott rendezvényhez már lefoglalt székek ID-jainak lekérése (GDPR-barát, csak helyId-kat ad vissza)
export const getFoglaltHelyekByRendezveny = async (req: Request, res: Response): Promise<void> => {
  try {
    const rendezvenyId = String(req.params.rendezvenyId);
    if (!mongoose.Types.ObjectId.isValid(rendezvenyId)) {
      res.status(400).json({ message: 'Érvénytelen rendezvény azonosító!' });
      return;
    }

    const aktivJegyek = await Jegy.find({
      rendezvenyId,
      allapot: { $ne: 'TOROLT' },
      'helyAdatai.helyId': { $exists: true, $ne: null }
    }).select('helyAdatai.helyId');

    const foglaltHelyIds = aktivJegyek
      .map((j: any) => j.helyAdatai?.helyId?.toString())
      .filter(Boolean);

    res.status(200).json(foglaltHelyIds);
  } catch (error) {
    res.status(500).json({ message: 'Szerver hiba a foglalt helyek lekérdezésekor' });
  }
};

// MSc-szintű atomi jegyvásárlás + székfoglalás + számlakiállítás
export const vasarolJegyeket = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUser = (req as any).user;
    const { rendezvenyId, jegytipusId, mennyiseg, kivalasztottHelyIds } = req.body;

    const db = Number(mennyiseg);
    if (!rendezvenyId || !jegytipusId || isNaN(db) || db < 1 || db > 10) {
      res.status(400).json({ message: 'Érvénytelen vásárlási paraméterek (egyszerre 1–10 db jegy vásárolható)!' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(rendezvenyId) || !mongoose.Types.ObjectId.isValid(jegytipusId)) {
      res.status(400).json({ message: 'Érvénytelen rendezvény vagy jegytípus azonosító!' });
      return;
    }

    // 1. Rendezvény és helyszín ellenőrzése
    const rendezveny = await Rendezveny.findById(rendezvenyId);
    if (!rendezveny) {
      res.status(404).json({ message: 'A keresett rendezvény nem található!' });
      return;
    }

    // Összeférhetetlenségi szabály: fő szervező és társszervezők nem vásárolhatnak jegyet a saját rendezvényükre
    const isMainOrganizer = rendezveny.szervezoId?.toString() === currentUser.id;
    const isCoOrganizer = Array.isArray(rendezveny.szervezok) &&
      rendezveny.szervezok.some((orgId: any) => orgId.toString() === currentUser.id);

    if (isMainOrganizer || isCoOrganizer) {
      res.status(403).json({
        message: 'Saját (vagy általad társszervezett) rendezvényre nem vásárolhatsz jegyet!'
      });
      return;
    }

    if (rendezveny.allapot !== 'AKTIV') {
      res.status(400).json({ message: 'Erre a rendezvényre jelenleg nem váltható jegy!' });
      return;
    }

    const helyszin = await Helyszin.findById(rendezveny.helyszinId);
    if (!helyszin) {
      res.status(404).json({ message: 'A rendezvény helyszíne nem található!' });
      return;
    }

    // Ha a helyszínen vannak konfigurált ülőhelyek, kötelező pontosan `db` darab széket választani
    const vanUlesrend = Array.isArray(helyszin.helyek) && helyszin.helyek.length > 0;
    const egyediHelyIds: string[] = Array.isArray(kivalasztottHelyIds)
      ? Array.from(new Set(kivalasztottHelyIds.map(String)))
      : [];

    if (vanUlesrend && egyediHelyIds.length !== db) {
      res.status(400).json({
        message: `Ehhez a helyszínhez pontosan ${db} db egyedi ülőhelyet kell kiválasztanod!`
      });
      return;
    }

    // Kiválasztott székek feloldása a helyszín sémájából
    const valasztottSzekek: any[] = [];
    if (vanUlesrend) {
      for (const hId of egyediHelyIds) {
        const talalat = helyszin.helyek.find((h: any) => h._id?.toString() === hId);
        if (!talalat) {
          res.status(400).json({ message: 'A kiválasztott ülőhelyek egyike nem tartozik ehhez a helyszínhez!' });
          return;
        }
        valasztottSzekek.push(talalat);
      }

      // Foglaltság ellenőrzése az adatbázisban
      const marFoglalt = await Jegy.findOne({
        rendezvenyId,
        allapot: { $ne: 'TOROLT' },
        'helyAdatai.helyId': { $in: egyediHelyIds }
      });

      if (marFoglalt) {
        res.status(409).json({
          message: 'A kiválasztott ülőhelyek közül legalább egyet időközben már lefoglaltak! Kérjük, válassz másikat.'
        });
        return;
      }
    }

    // 2. Atomi készletcsökkentés (konkurencia-védelem túlfoglalás ellen)
    const frissitettRendezveny = await Rendezveny.findOneAndUpdate(
      {
        _id: rendezvenyId,
        allapot: 'AKTIV',
        jegytipusok: {
          $elemMatch: {
            _id: jegytipusId,
            elerhetoDarabszam: { $gte: db }
          }
        }
      },
      {
        $inc: { 'jegytipusok.$.elerhetoDarabszam': -db }
      },
      { new: true }
    );

    if (!frissitettRendezveny) {
      res.status(409).json({
        message: 'Nincs elegendő szabad jegy ebből a kategóriából (vagy időközben elfogyott)!'
      });
      return;
    }

    const jegytipus = frissitettRendezveny.jegytipusok.find((j: any) => j._id?.toString() === jegytipusId)!;

    // 3. Számla előkészítése és jegyek generálása (hiba esetén kompenzációs rollback-kel)
    try {
      const szamlaId = new mongoose.Types.ObjectId();
      const most = new Date();
      const ev = most.getFullYear();
      const szamlaszam = `INV-${ev}-${uuidv4().slice(0, 8).toUpperCase()}`;

      const letrehozottJegyek: any[] = [];

      for (let i = 0; i < db; i++) {
        const egyediAzon = `TKT-${uuidv4().slice(0, 8).toUpperCase()}`;
        const szek = vanUlesrend ? valasztottSzekek[i] : null;

        const ujJegy = new Jegy({
          egyediAzon,
          rendezvenyId,
          jegytipusId,
          felhasznaloId: currentUser.id,
          szamlafejId: szamlaId,
          helyAdatai: szek
            ? {
                helyId: szek._id,
                szektor: szek.szektor,
                sor: szek.sor,
                szek: szek.szek
              }
            : {
                szektor: 'Állóhely / Szabadon választható',
                sor: 0,
                szek: 0
              },
          allapot: 'ERVENYES',
          qrKodAdat: JSON.stringify({
            tkt: egyediAzon,
            evt: rendezvenyId,
            usr: currentUser.id
          })
        });

        const mentettJegy = await ujJegy.save();
        letrehozottJegyek.push(mentettJegy);
      }

      const bruttoEgysegar = Number(jegytipus.ar);
      const bruttoOsszeg = bruttoEgysegar * db;

      const ujSzamla = new Szamla({
        _id: szamlaId,
        szamlaszam,
        felhasznaloId: currentUser.id,
        kelt: most,
        teljesites: most,
        szamlatetelek: [
          {
            jegytipusId,
            megnevezes: `${frissitettRendezveny.nev} – ${jegytipus.megnevezes}`,
            mennyiseg: db,
            bruttoEgysegar,
            bruttoOsszeg,
            jegyIdk: letrehozottJegyek.map((j) => j._id)
          }
        ],
        vegosszeg: bruttoOsszeg
      });

      const mentettSzamla = await ujSzamla.save();

      res.status(201).json({
        message: 'Sikeres jegyvásárlás! A jegyek és a számla elkészültek.',
        jegyek: letrehozottJegyek,
        szamla: mentettSzamla
      });
    } catch (innerError) {
      // Kompenzációs rollback: visszaállítjuk a levont jegykészletet
      await Rendezveny.updateOne(
        { _id: rendezvenyId, 'jegytipusok._id': jegytipusId },
        { $inc: { 'jegytipusok.$.elerhetoDarabszam': db } }
      );
      throw innerError;
    }
  } catch (error: any) {
    res.status(500).json({
      message: 'Szerver hiba a jegyvásárlás feldolgozása során!',
      details: error.message
    });
  }
};