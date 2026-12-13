
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import { Felhasznalo } from './models/Felhasznalo.js';
import { Helyszin } from './models/Helyszin.js';
import { Rendezveny } from './models/Rendezveny.js';

async function seed() {
  try {
    if (!process.env.MONGO_URI || !process.env.SEED_PASSWORD) {
      throw new Error('MONGO_URI és SEED_PASSWORD megadása kötelező.');
    }

    await mongoose.connect(process.env.MONGO_URI);

    const jelszoHash = await bcrypt.hash(process.env.SEED_PASSWORD, 10);

    // Minta felhasználók
    const felhasznalok = [
      {
        nev: 'Teszt Elek',
        email: 'teszt.elek@gmail.com',
        szerepkor: 'FELHASZNALO'
      },
      {
        nev: 'Rendezvény Róbert',
        email: 'rendezveny.robert@gmail.com',
        szerepkor: 'SZERVEZO'
      },
      {
        nev: 'Teszt Admin',
        email: 'admin@test.com',
        szerepkor: 'ADMIN'
      }
    ];

    for (const adat of felhasznalok) {
      await Felhasznalo.findOneAndUpdate(
        { email: adat.email },
        { $setOnInsert: { ...adat, jelszoHash } },
        { upsert: true, new: true, runValidators: true }
      );
    }

    const szervezo = await Felhasznalo.findOne({
      email: 'rendezveny.robert@gmail.com'
    });

    if (!szervezo) {
      throw new Error('A szervező nem található.');
    }

    // Mintahelyszín
    const helyek = Array.from({ length: 100 }, (_, i) => ({
      szektor: 'A',
      sor: Math.floor(i / 10) + 1,
      szek: (i % 10) + 1
    }));

    const helyszin = await Helyszin.findOneAndUpdate(
      {
        nev: 'Demo Rendezvényközpont',
        letrehozoId: szervezo._id
      },
      {
        $setOnInsert: {
          nev: 'Demo Rendezvényközpont',
          cim: 'Szeged, Minta utca 1.',
          kapacitas: 100,
          helyek,
          letrehozoId: szervezo._id
        }
      },
      { upsert: true, new: true, runValidators: true }
    );

    if (!helyszin) {
      throw new Error('A helyszín nem található.');
    }

    // Minta rendezvények
    const rendezvenyek = [
      {
        nev: 'Demo Nyári Koncert',
        leiras: 'Zenés rendezvény és élő koncert.',
        ar: 4500
      },
      {
        nev: 'Demo Sportnap',
        leiras: 'Sportprogramok és közösségi események.',
        ar: 2500
      },
      {
        nev: 'Demo Kulturális Fesztivál',
        leiras: 'Kulturális programok és előadások.',
        ar: 3500
      }
    ];

    for (let i = 0; i < rendezvenyek.length; i++) {
      const adat = rendezvenyek[i];

      const kezdes = new Date();
      kezdes.setDate(kezdes.getDate() + 14 + i * 7);

      const befejezes = new Date(
        kezdes.getTime() + 3 * 60 * 60 * 1000
      );

      await Rendezveny.findOneAndUpdate(
        {
          nev: adat.nev,
          szervezoId: szervezo._id
        },
        {
          $setOnInsert: {
            nev: adat.nev,
            leiras: adat.leiras,
            helyszinId: helyszin._id,
            szervezoId: szervezo._id,
            szervezok: [szervezo._id],
            kezdes,
            befejezes,
            allapot: 'AKTIV',
            boritokepUrl: '',
            jegytipusok: [
              {
                megnevezes: 'Normál jegy',
                ar: adat.ar,
                darabszam: 100,
                elerhetoDarabszam: 100
              }
            ]
          }
        },
        { upsert: true, new: true, runValidators: true }
      );
    }

    console.log('Seed sikeresen lefutott!');
    console.log('Minta felhasználók, helyszín és rendezvények létrehozva.');

  } catch (error) {
    console.error('Seed hiba:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
