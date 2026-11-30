import { Schema, model } from 'mongoose';

const HelyAdataiSchema = new Schema({
  helyId: { type: Schema.Types.ObjectId, ref: 'Helyszin' },
  szektor: { type: String, required: true },
  sor: { type: Number, required: true },
  szek: { type: Number, required: true }
}, { _id: false });

const JegySchema = new Schema({
  egyediAzon: { type: String, required: true, unique: true },
  rendezvenyId: { type: Schema.Types.ObjectId, ref: 'Rendezveny', required: true },
  jegytipusId: { type: Schema.Types.ObjectId, required: true },
  felhasznaloId: { type: Schema.Types.ObjectId, ref: 'Felhasznalo', required: true },
  szamlafejId: { type: Schema.Types.ObjectId, ref: 'Szamla' },
  helyAdatai: HelyAdataiSchema,
  allapot: { 
    type: String, 
    enum: ['ERVENYES', 'FELHASZNALT', 'TOROLT'], 
    default: 'ERVENYES' 
  },
  qrKodAdat: { type: String, required: true },
  felhasznalasIdeje: { type: Date, default: null }
}, { timestamps: true });

export const Jegy = model('Jegy', JegySchema, 'jegyek');