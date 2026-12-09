export interface Szamlatetel {
  _id: string;
  jegytipusId: string;
  megnevezes: string;
  mennyiseg: number;
  bruttoEgysegar: number;
  bruttoOsszeg: number;
  jegyIdk: string[];
}

export interface Szamla {
  _id: string;
  szamlaszam: string;
  felhasznaloId: string;
  kelt: string;
  teljesites: string;
  szamlatetelek: Szamlatetel[];
  vegosszeg: number;
  createdAt: string;
}