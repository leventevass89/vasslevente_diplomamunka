import { Helyszin } from './location.model';

export interface Jegytipus {
  _id?: string;
  megnevezes: string;
  ar: number;
  darabszam: number;
  elerhetoDarabszam: number;
}

export interface Rendezveny {
  _id?: string;
  nev: string;
  leiras: string;
  helyszinId: string | Helyszin;
  szervezoId?: string | { _id: string; nev: string; email: string };
  szervezok?: string[];
  kezdes: string;
  befejezes: string;
  allapot: 'AKTIV' | 'INAKTIV' | 'LEZART';
  boritokepUrl?: string;
  jegytipusok: Jegytipus[];
}