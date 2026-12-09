export interface Felhasznalo {
  _id: string;
  nev: string;
  email: string;
  jelszoHash?: string;
  szerepkor: 'FELHASZNALO' | 'SZERVEZO' | 'ADMIN';
  regisztracioIdeje: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: Felhasznalo;
}