import { Schema, model } from 'mongoose';

const JegytipusSchema = new Schema({
  megnevezes: { type: String, required: true, trim: true },
  ar: { type: Number, required: true, min: 0 },
  darabszam: { type: Number, required: true, min: 1 },
  elerhetoDarabszam: { type: Number, required: true, min: 0 }
});

const RendezvenySchema = new Schema({
  nev: { type: String, required: true, trim: true },
  leiras: { type: String, required: true, trim: true },
  helyszinId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Helyszin', 
    required: true 
  },
  szervezoId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Felhasznalo', 
    required: true 
  },
  szervezok: [{ 
    type: Schema.Types.ObjectId, 
    ref: 'Felhasznalo' 
  }],
  kezdes: { type: Date, required: true },
  befejezes: { type: Date, required: true },
  allapot: { 
    type: String, 
    enum: ['AKTIV', 'INAKTIV', 'LEZART'], 
    default: 'AKTIV' 
  },
  boritokepUrl: { type: String, default: '' },
  jegytipusok: [JegytipusSchema]
}, { timestamps: true });

export const Rendezveny = model('Rendezveny', RendezvenySchema, 'rendezvenyek');