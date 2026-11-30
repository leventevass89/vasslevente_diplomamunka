import { Schema, model } from 'mongoose';

const FelhasznaloSchema = new Schema({
  nev: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  jelszoHash: { type: String, required: true },
  szerepkor: { 
    type: String, 
    enum: ['FELHASZNALO', 'SZERVEZO', 'ADMIN'], 
    default: 'FELHASZNALO' 
  },
  regisztracioIdeje: { type: Date, default: Date.now }
}, { timestamps: true });

export const Felhasznalo = model('Felhasznalo', FelhasznaloSchema, 'felhasznalok');