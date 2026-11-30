import { Schema, model } from 'mongoose';

const HelySchema = new Schema({
  szektor: { type: String, required: true },
  sor: { type: Number, required: true },
  szek: { type: Number, required: true }
});

const HelyszinSchema = new Schema({
  nev: { type: String, required: true },
  cim: { type: String, required: true },
  kapacitas: { type: Number, required: true },
  helyek: [HelySchema],
  letrehozoId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Felhasznalo', 
    required: true 
  }
}, { timestamps: true });

export const Helyszin = model('Helyszin', HelyszinSchema, 'helyszinek');