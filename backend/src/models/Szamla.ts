import { Schema, model } from 'mongoose';

const SzamlatetelSchema = new Schema({
  jegytipusId: { type: Schema.Types.ObjectId, required: true },
  megnevezes: { type: String, required: true },
  mennyiseg: { type: Number, required: true },
  bruttoEgysegar: { type: Number, required: true },
  bruttoOsszeg: { type: Number, required: true },
  jegyIdk: [{ type: Schema.Types.ObjectId, ref: 'Jegy' }]
});

const SzamlaSchema = new Schema({
  szamlaszam: { type: String, required: true, unique: true },
  felhasznaloId: { type: Schema.Types.ObjectId, ref: 'Felhasznalo', required: true },
  kelt: { type: Date, required: true },
  teljesites: { type: Date, required: true },
  szamlatetelek: [SzamlatetelSchema],
  vegosszeg: { type: Number, required: true }
}, { timestamps: true });

export const Szamla = model('Szamla', SzamlaSchema, 'szamlak');