export const colors = {
  bg: '#FAF7F2',
  card: '#FFFFFF',
  dark: '#1C1A17',
  gold: '#C8A15A',
  goldSoft: '#F3E8D2',
  text: '#1C1A17',
  muted: '#7A746B',
  border: '#ECE6DC',
  success: '#2E7D5B',
  danger: '#C0392B',
  tableFree: '#E9F4EE',
  tableBusy: '#E6E2DC',
};

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 };

/** Les prix tunisiens s'affichent avec 3 décimales : 27,200 DT */
export const formatTND = (v: number) => `${v.toFixed(3).replace('.', ',')} DT`;
