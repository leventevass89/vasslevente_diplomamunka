import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import { connectDB } from './config/db';
import {
  createRendezveny,
  getRendezvenyById,
  getRendezvenyek,
  updateRendezveny,
  deleteRendezveny
} from './controllers/rendezveny.controller';
import {
  getHelyszinek,
  getHelyszinById,
  createHelyszin,
  updateHelyszin,
  deleteHelyszin
} from './controllers/helyszin.controller';
import {
  getFelhasznalok,
  getFelhasznaloById,
  login,
  register,
  refresh,
  logout,
  getSzervezok,
  updateSajatProfil
} from './controllers/felhasznalo.controller';
import {
  getFoglaltHelyekByRendezveny,
  getJegyek,
  getJegyekByFelhasznaloId,
  vasarolJegyeket
} from './controllers/jegy.controller';
import { getSzamlak, getSzamlakByFelhasznaloId } from './controllers/szamla.controller';
import {
  authenticateToken,
  requireRole,
  requireOwnershipOrAdmin,
  authRateLimiter
} from './middleware/auth';
import { authorizeEventOwner, authorizeLocationOwner } from './middleware/ownership.middleware';
import { uploadCoverImage } from './middleware/upload.middleware';

dotenv.config();
connectDB();

const app = express();

// Cookie-k fogadásához explicit origin és credentials: true szükséges!
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Egészségügyi végpont (healthcheck)
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// Feltöltött borítóképek statikus kiszolgálása
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Rendezvények (multer middleware-rel a borítóképhez)
app.get('/api/rendezvenyek', getRendezvenyek);
app.get('/api/rendezvenyek/:id', getRendezvenyById);
app.post(
  '/api/rendezvenyek',
  authenticateToken,
  requireRole(['ADMIN', 'SZERVEZO']),
  uploadCoverImage.single('boritokep'),
  createRendezveny
);
app.put(
  '/api/rendezvenyek/:id',
  authenticateToken,
  requireRole(['ADMIN', 'SZERVEZO']),
  authorizeEventOwner,
  uploadCoverImage.single('boritokep'),
  updateRendezveny
);
app.delete(
  '/api/rendezvenyek/:id',
  authenticateToken,
  requireRole(['ADMIN', 'SZERVEZO']),
  authorizeEventOwner,
  deleteRendezveny
);

// Helyszínek
app.get('/api/helyszinek', getHelyszinek);
app.get('/api/helyszinek/:id', getHelyszinById);
app.post('/api/helyszinek', authenticateToken, requireRole(['ADMIN', 'SZERVEZO']), createHelyszin);
app.put('/api/helyszinek/:id', authenticateToken, requireRole(['ADMIN', 'SZERVEZO']), authorizeLocationOwner, updateHelyszin);
app.delete('/api/helyszinek/:id', authenticateToken, requireRole(['ADMIN', 'SZERVEZO']), authorizeLocationOwner, deleteHelyszin);

// Felhasználók & Auth
app.post('/api/felhasznalok/login', authRateLimiter, login);
app.post('/api/felhasznalok/register', authRateLimiter, register);
app.post('/api/felhasznalok/refresh', refresh);
app.post('/api/felhasznalok/logout', logout);

app.put('/api/felhasznalok/profil', authenticateToken, updateSajatProfil);
app.get('/api/felhasznalok/szervezok', authenticateToken, requireRole(['ADMIN', 'SZERVEZO']), getSzervezok);
app.get('/api/felhasznalok', authenticateToken, requireRole(['ADMIN']), getFelhasznalok);
app.get('/api/felhasznalok/:id', authenticateToken, requireOwnershipOrAdmin('id'), getFelhasznaloById);

// Jegyek
app.get('/api/jegyek', authenticateToken, requireRole(['ADMIN']), getJegyek);
app.get('/api/jegyek/felhasznalo/:felhasznaloId', authenticateToken, requireOwnershipOrAdmin('felhasznaloId'), getJegyekByFelhasznaloId);
app.get('/api/jegyek/rendezveny/:rendezvenyId/foglalt-helyek', getFoglaltHelyekByRendezveny);
app.post('/api/jegyek/vasarlas', authenticateToken, vasarolJegyeket);

// Számlák
app.get('/api/szamlak', authenticateToken, requireRole(['ADMIN']), getSzamlak);
app.get('/api/szamlak/felhasznalo/:felhasznaloId', authenticateToken, requireOwnershipOrAdmin('felhasznaloId'), getSzamlakByFelhasznaloId);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Backend szerver fut a http://localhost:${PORT} címen`);
});