/**
 * Génère supabase/seed.sql à partir des données de l'app (carte, restaurants, plans de salle).
 * Usage : npm run seed:generate
 */
import { writeFileSync } from 'fs';
import { join } from 'path';
import { BRANCHES } from '../src/data/branches';
import { FLOOR_PLANS } from '../src/data/floorplan';
import { MENU } from '../src/data/menu';

const q = (v: unknown) =>
  v === undefined || v === null ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;

const out: string[] = ['-- Généré par scripts/generate-seed.ts — ne pas modifier à la main.', ''];

out.push('insert into public.branches (id, name, area, address, phone, email, instagram, facebook, hours, open_hour, close_hour) values');
out.push(BRANCHES.map((b) =>
  `  (${[b.id, b.name, b.area, b.address, b.phone, b.email, b.instagram, b.facebook, b.hours, b.openHour, b.closeHour].map(q).join(', ')})`).join(',\n'));
out.push('on conflict (id) do update set name = excluded.name, area = excluded.area, address = excluded.address, phone = excluded.phone, email = excluded.email, instagram = excluded.instagram, facebook = excluded.facebook, hours = excluded.hours, open_hour = excluded.open_hour, close_hour = excluded.close_hour;\n');

out.push('insert into public.dining_tables (id, branch_id, code, zone, seats) values');
out.push(Object.entries(FLOOR_PLANS).flatMap(([branch, plan]) =>
  plan.tables.map((t) => `  (${[`${branch}-${t.id}`, branch, t.id, t.zone, t.seats].map(q).join(', ')})`)).join(',\n'));
out.push('on conflict (id) do update set zone = excluded.zone, seats = excluded.seats;\n');

out.push('insert into public.menu_categories (id, name, emoji, position) values');
out.push(MENU.map((c, i) => `  (${[c.id, c.name, c.emoji, i].map(q).join(', ')})`).join(',\n'));
out.push('on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, position = excluded.position;\n');

out.push('insert into public.menu_items (id, category_id, name, description, price, old_price, popular, position) values');
out.push(MENU.flatMap((c) => c.items.map((it, i) =>
  `  (${[it.id, c.id, it.name, it.description, it.price, it.oldPrice, !!it.popular, i].map(q).join(', ')})`)).join(',\n'));
out.push('on conflict (id) do update set name = excluded.name, description = excluded.description, price = excluded.price, old_price = excluded.old_price, popular = excluded.popular, position = excluded.position;\n');

writeFileSync(join(__dirname, '../supabase/seed.sql'), out.join('\n'));
console.log(`seed.sql : ${BRANCHES.length} restaurants, ${Object.values(FLOOR_PLANS).reduce((n, p) => n + p.tables.length, 0)} tables, ${MENU.reduce((n, c) => n + c.items.length, 0)} plats`);
