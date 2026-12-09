export interface HelyAdatai {
  helyId: string;
  szektor: string;
  sor: number;
  szek: number;
}

export interface Jegy {
  _id: string;
  egyediAzon: string;
  rendezvenyId: string;
  jegytipusId: string;
  felhasznaloId: string;
  szamlafejId: string;
  helyAdatai: HelyAdatai;
  allapot: 'ERVENYES' | 'FELHASZNALT' | 'TOROLT';
  qrKodAdat: string;
  felhasznalasIdeje: string | null;
  createdAt: string;
  updatedAt: string;
}