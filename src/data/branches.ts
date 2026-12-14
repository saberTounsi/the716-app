export type Branch = {
  id: string;
  name: string;
  area: string;
  address: string;
  phone: string;
  phones?: string[];
  email?: string;
  instagram?: string;
  facebook?: string;
  hours: string;
  openHour: number; // premier créneau de réservation
  closeHour: number; // dernier créneau de réservation
};

// Infos Google / Facebook / Instagram (déc. 2026), horaires confirmés par le restaurant pour Menzah 6.
// Ces données servent de secours hors-ligne : la source de vérité est la table Supabase `branches`.
export const BRANCHES: Branch[] = [
  {
    id: 'cun',
    name: 'The 716 — Urbain Nord',
    area: 'Centre Urbain Nord',
    address: 'Immeuble Express (Asarij Alakaria), Centre Urbain Nord, 1082 Tunis',
    phone: '+216 56 253 366',
    phones: ['+216 56 253 366', '+216 50 656 096'],
    instagram: 'https://instagram.com/the716_urbainnord',
    hours: '7h00 – 01h00, 7j/7',
    openHour: 8,
    closeHour: 23,
  },
  {
    id: 'menzah',
    name: 'The 716 — Menzah 6',
    area: 'El Menzah 6',
    address: '83, Av. Mouawiya Ibn Abi Sofiene, Menzah 6, 2091 Ariana',
    phone: '+216 51 255 403',
    phones: ['+216 51 255 403', '+216 51 256 415', '+216 71 766 730'],
    email: 'the716.menzah@gmail.com',
    instagram: 'https://instagram.com/the716_menzah6',
    facebook: 'https://www.facebook.com/the716menzah6/',
    hours: '7h00 – 00h00, 7j/7',
    openHour: 8,
    closeHour: 23,
  },
];

export const getBranch = (id: string) => BRANCHES.find((b) => b.id === id) ?? BRANCHES[0];
