/**
 * Plans de salle. Les deux restaurants ont deux grandes salles :
 *  - Salle 1 : à l'entrée (comptoir, vitrine)
 *  - Salle 2 : derrière la première
 * Positions en % (le plan est carré) : à ajuster d'après les vraies salles.
 */
export type Zone = 'Salle 1 · Entrée' | 'Salle 2';

export type Table = {
  id: string; // code affiché sur la table / le QR code (A1, B7…)
  label: string;
  zone: Zone;
  seats: number;
  shape: 'round' | 'square' | 'rect';
  x: number; y: number; w: number; h: number;
  window?: boolean;
};

export type Decor = { label: string; x: number; y: number; w: number; h: number };
export type FloorPlan = { zones: Zone[]; tables: Table[]; decor: Record<Zone, Decor[]> };

const S1: Zone = 'Salle 1 · Entrée';
const S2: Zone = 'Salle 2';

const t = (id: string, zone: Zone, seats: number, shape: Table['shape'], x: number, y: number, w: number, h: number, window?: boolean): Table =>
  ({ id, label: id, zone, seats, shape, x, y, w, h, window });

// Salle 1 — entrée en bas, comptoir à droite, vitrine à gauche
const salle1 = [
  t('A1', S1, 2, 'round', 6, 6, 14, 13, true),
  t('A2', S1, 2, 'round', 28, 6, 14, 13),
  t('A3', S1, 4, 'square', 50, 5, 17, 15),
  t('A4', S1, 4, 'square', 6, 29, 17, 15, true),
  t('A5', S1, 4, 'square', 30, 29, 17, 15),
  t('A6', S1, 2, 'round', 54, 30, 14, 13),
  t('A7', S1, 6, 'rect', 6, 52, 38, 14, true),
  t('A8', S1, 4, 'square', 51, 51, 17, 15),
  t('A9', S1, 2, 'round', 6, 74, 14, 13, true),
  t('A10', S1, 2, 'round', 25, 74, 14, 13),
  t('A11', S1, 4, 'square', 76, 72, 18, 15),
];

// Salle 2 — plus grande, idéale pour familles et groupes
const salle2 = [
  t('B1', S2, 2, 'round', 5, 5, 14, 13),
  t('B2', S2, 2, 'round', 23, 5, 14, 13),
  t('B3', S2, 4, 'square', 42, 4, 17, 15),
  t('B4', S2, 4, 'square', 63, 4, 17, 15),
  t('B5', S2, 2, 'round', 84, 5, 12, 13),
  t('B6', S2, 6, 'rect', 5, 28, 38, 14),
  t('B7', S2, 6, 'rect', 52, 28, 38, 14),
  t('B8', S2, 8, 'rect', 5, 51, 46, 15),
  t('B9', S2, 4, 'square', 58, 51, 17, 15),
  t('B10', S2, 2, 'round', 81, 52, 14, 13),
  t('B11', S2, 4, 'square', 5, 74, 17, 15),
  t('B12', S2, 4, 'square', 27, 74, 17, 15),
];

const decor: Record<Zone, Decor[]> = {
  [S1]: [
    { label: 'Comptoir', x: 74, y: 5, w: 22, h: 38 },
    { label: '→ Salle 2', x: 74, y: 50, w: 22, h: 14 },
    { label: 'Entrée', x: 44, y: 90, w: 26, h: 8 },
  ],
  [S2]: [
    { label: '← Accès salle 1', x: 52, y: 78, w: 40, h: 10 },
  ],
};

const plan: FloorPlan = { zones: [S1, S2], tables: [...salle1, ...salle2], decor };

// Même disposition pour les deux restaurants en attendant les vrais plans.
export const FLOOR_PLANS: Record<string, FloorPlan> = { cun: plan, menzah: plan };
