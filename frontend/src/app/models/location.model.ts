export interface Hely {
  _id?: string;
  szektor: string;
  sor: number;
  szek: number;
}

export interface Helyszin {
  _id?: string;
  nev: string;
  cim: string;
  kapacitas: number;
  helyek: Hely[];
  createdAt?: string;
  updatedAt?: string;
  letrehozoId?: string;
}