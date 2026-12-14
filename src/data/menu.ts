// Carte de The 716 relevée sur la page Glovo du restaurant (déc. 2026).
// Les prix sont en dinars tunisiens (TND). À faire valider par le restaurant.

export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  price: number;
  oldPrice?: number;
  description: string;
  popular?: boolean;
};

export type Category = { id: string; name: string; emoji: string; items: MenuItem[] };

type Raw = [name: string, price: number, description: string, extra?: { old?: number; popular?: boolean }];

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const cat = (name: string, emoji: string, raws: Raw[]): Category => {
  const id = slug(name);
  return {
    id, name, emoji,
    items: raws.map(([n, price, description, extra], i) => ({
      id: `${id}-${slug(n)}-${i}`, categoryId: id, name: n, price, description,
      oldPrice: extra?.old, popular: extra?.popular,
    })),
  };
};

export const MENU: Category[] = [
  cat('Petit Déj', '☕', [
    ['Américain', 30, 'Café, pancake, jus frais, œufs, bacon, saucisse, pommes de terre, légumes grillés, eau 0,5 L', { popular: true }],
    ['Tunisien', 30, 'Café, pains tunisiens, dattes, tartinades, jus frais, ojja ou tastira, eau', { popular: true }],
    ['Kids', 18, 'Lait chocolaté ou céréales, pancake fruits & Nutella'],
    ['Rapidos', 14, 'Café, viennoiserie, jus frais, eau 0,5 L'],
  ]),
  cat('Brunch', '🥐', [
    ['Brunch 716', 66, 'Café, viennoiseries, bouchées tunisiennes et occidentales, omelettes, crêpes, sandwichs, charcuterie, fromages et dattes', { popular: true }],
  ]),
  cat('Omelettes', '🍳', [
    ['Omelette Thon', 16, 'Thon, fromage'],
    ['Omelette Jambon', 16, 'Jambon, fromage'],
    ['Omelette Fromage', 14, 'Fromage'],
    ['Omelette Spinashina', 14, 'Épinards, ricotta, fromage'],
    ['Omelette Végétarienne', 14, 'Aubergine, tomate, champignons, poivron, fromage'],
  ]),
  cat('Entrées', '🥗', [
    ['Salade Mechouia', 18, 'Légumes grillés hachés, thon, œuf'],
    ['Salade Tunisienne', 17, 'Tomate, oignon, concombre, menthe séchée, citron, huile d’olive'],
    ['Salade Omek Houria', 16, 'Carotte vapeur sautée, persil, oignon'],
    ['Ojja Fruits de Mer', 38, 'Tomate fraîche, fruits de mer, œuf'],
    ['Ojja Chevrette', 36, 'Tomate fraîche, crevettes, œuf'],
    ['Ojja Merguez', 29, 'Ojja tunisienne, œuf, merguez'],
    ['Tastira Tunisienne', 15, 'Tomate, poivron frit, œuf'],
    ['Brik Thon', 10, 'Œuf, fromage, persil, oignon, thon'],
    ['Brik Chevrette', 9.6, 'Œuf, fromage, crevettes', { old: 12 }],
    ['Fritto Misto', 54, 'Friture de fruits de mer'],
    ['Calamars Dorés', 34, 'Calamars frits'],
    ['Chevrettes Sautées à l’Ail', 32, 'Crevettes sautées à l’ail'],
  ]),
  cat('Salades', '🥬', [
    ['Salade Fruits de Mer', 38, 'Fruits de mer marinés, laitue, tomate cerise, vinaigrette citron épicée'],
    ['Salade Burrata', 37, 'Roquette, burrata, basilic, noix, sauce pesto', { popular: true }],
    ['Salade Italienne', 36, 'Mesclun, bresaola, mozzarella, pesto, tomates séchées, noix, figue'],
    ['Salade Exotique', 35, 'Mesclun, sauce aigre-douce, crevettes panées, ananas, kiwi, noix'],
    ['Salade César', 27, 'Romaine, croûtons, parmesan, blanc de poulet, sauce César'],
    ['Salade Niçoise', 25, 'Laitue, pomme de terre, haricots verts, tomate, oignon, anchois, thon'],
  ]),
  cat('Soupes', '🍲', [
    ['Soupe de Crevettes', 20, 'Soupe de crevettes'],
    ['Crème de Légumes', 17, 'Velouté de légumes'],
    ['Crème de Lentilles', 15, 'Velouté de lentilles'],
  ]),
  cat('Burgers', '🍔', [
    ['The 716 Burger', 27, 'Double bœuf, mozzarella panée, bacon, sauce champignon, laitue, tomate, oignon', { popular: true }],
    ['Italian Burger', 24, 'Bœuf, mozzarella panée, pesto, roquette, fromage fondu'],
    ['Cheese Burger', 22, 'Bœuf, cheddar fondu, cornichons, moutarde, laitue, tomate'],
    ['American Burger', 22, 'Bœuf, oignon caramélisé, bacon fumé, fromage fondu'],
    ['French Burger', 22, 'Bœuf, champignons sautés, poivron, roquette, fromage fondu'],
    ['Smash Burger', 21, 'Bœuf smashé, œuf, fromage fondu, laitue, tomate, oignon'],
    ['Smoked Chicken', 21, 'Poulet pané, poulet fumé, cheddar, sauce burger'],
    ['Crispy Chicken', 19, 'Poulet pané, sauce cocktail, fromage fondu'],
  ]),
  cat('Sandwichs & Tacos', '🌮', [
    ['Gambero', 22, 'Crevettes panées, laitue, tomate, roquette, sauce fromagère'],
    ['Baguette Farcie Viande Hachée', 22, 'Harissa, mayonnaise, poivron sauté, oignon caramélisé'],
    ['Smoked Sandwich', 21, 'Viande hachée, bacon fumé, champignons grillés, sauce fromagère'],
    ['Club Saumon', 21, 'Saumon, garniture et sauce'],
    ['Club Spécial', 19, 'Le club préféré de la maison'],
    ['Panini Poulet', 17, 'Poulet, fromage, laitue, tomate, mayonnaise'],
    ['Makloub Poulet', 17, 'Harissa, mayonnaise, oignon, laitue, tomate'],
    ['Libanais Chich Taouk', 17, 'Pain libanais, sauce ail-tomate, laitue'],
    ['Smoked Beef Tacos', 23, 'Viande hachée, bacon fumé, cheddar, gruyère, frites'],
    ['Buffalo Tacos', 22, 'Viande hachée, champignons, cheddar, gruyère, frites'],
    ['Chicken Tacos', 19, 'Poulet grillé, oignon caramélisé, cheddar, gruyère, frites'],
  ]),
  cat('Pizzas', '🍕', [
    ['Norvégienne', 31, 'Tomate, mozzarella, saumon fumé, crème'],
    ['Bresaola', 30, 'Tomate, tomate cerise, bresaola, roquette, parmesan'],
    ['Mare e Monti', 29, 'Tomate, mozzarella, crevettes, champignons'],
    ['Fruits de Mer', 29, 'Sélection du chef'],
    ['4 Fromages', 28, 'Sauce blanche, mozzarella, roquefort, parmesan, gruyère'],
    ['4 Saisons', 27, 'Champignons, thon, poivron, oignon, jambon de dinde, olives'],
    ['Pepperoni', 24, 'Tomate, mozzarella, pepperoni'],
    ['Végétarienne', 24, 'Champignons, courgette, aubergine, oignon, poivron'],
    ['Margherita', 20, 'Tomate, mozzarella, basilic frais'],
  ]),
  cat('Pâtes & Risottos', '🍝', [
    ['Tagliatelle Crevette & Saumon', 44, 'Sauce blanche, crevettes, saumon', { popular: true }],
    ['Spaghetti Fruits de Mer', 44, 'Sauce tomate, fruits de mer, fromage'],
    ['Tagliatelle Émincé de Bœuf', 44, 'Bœuf, champignons, gorgonzola, sauce blanche'],
    ['Penne Mare e Monti', 41, 'Crevettes, champignons, sauce blanche'],
    ['Penne Quatre Fromages', 34, 'Quatre fromages'],
    ['Spaghetti Bolognaise', 33, 'Bolognaise, fromage'],
    ['Penne Poulet Champignon', 27.2, 'Poulet, champignons', { old: 34 }],
    ['Penne Arrabbiata', 24, 'Sauce tomate épicée'],
    ['Ravioli Saumon', 37, 'Ravioli au saumon'],
    ['Lasagne Bolognaise', 31, 'Sauce tomate, viande hachée'],
    ['Risotto Fruits de Mer', 47, 'Fruits de mer'],
    ['Risotto Champignon & Parmesan', 39, 'Champignons, parmesan'],
  ]),
  cat('Viandes & Poissons', '🥩', [
    ['Filet de Bœuf Sauce au Choix', 48, 'Filet de bœuf, sauce au choix', { old: 60, popular: true }],
    ['Côtelettes d’Agneau Grillées', 51, 'Côtelettes d’agneau grillées'],
    ['Émincé de Veau', 49, 'Émincé de veau'],
    ['Escalope Crème de Champignon', 36, 'Poulet, sauce champignon, salade, riz, frites'],
    ['Escalope Cordon Bleu', 36, 'Cordon bleu, salade, riz, frites'],
    ['Escalope Grillée', 31, 'Poulet grillé, salade, riz, frites'],
    ['Plateau Fruits de Mer (2 pers.)', 76, 'Plateau de fruits de mer pour deux', { old: 95 }],
    ['Plateau Fruits de Mer (4 pers.)', 180, 'Plateau de fruits de mer pour quatre'],
    ['Crevettes Royales', 54, 'Crevettes royales'],
    ['Loup / Daurade Grillé(e)', 29, 'Poisson grillé'],
  ]),
  cat('Menu Enfants', '🧒', [
    ['SpiderMan', 26, 'Poulet croustillant, frites, glace, jus'],
    ['MickeyMouse', 26, 'Nuggets, frites, glace, jus'],
    ['Batman', 26, 'Burger classique, frites, glace, jus'],
  ]),
  cat('Crêpes & Pancakes', '🥞', [
    ['Crêpe Pistache', 23, 'Pistache'],
    ['Crêpe Ferrero Rocher', 20, 'Chocolat Ferrero'],
    ['Crêpe Tutti Frutti', 19, 'Fruits'],
    ['Crêpe Nutella', 16, 'Nutella'],
    ['Crêpe Tunisienne', 12.8, 'Thon, fromage, œuf, harissa', { old: 16 }],
    ['Crêpe Scandinave', 18, 'Fromage, saumon fumé'],
    ['Pancake Nutella Fruits Secs', 19, 'Nutella, fruits secs'],
    ['Pancake Banoffee', 18, 'Nutella, caramel beurre salé, banane, spéculoos'],
    ['Pancake Miel', 14, 'Miel'],
  ]),
  cat('Desserts', '🍰', [
    ['Dubai Brownies', 22, 'La nouveauté du moment', { popular: true }],
    ['Kunafa Nutella', 22, 'Chocolat'],
    ['Kunafa à la Crème', 21, 'Spécialité du chef'],
    ['Tiramisu Pistache', 16, 'Pistache'],
    ['Cheese Cake', 15, 'Caramel, fraise ou citron'],
    ['Fondant au Chocolat', 13, 'Chocolat Nutella'],
    ['Dessert du Jour', 16, 'Spécialité du chef'],
    ['Assiette de Fruits (2 pers.)', 29, 'Fruits de saison'],
  ]),
  cat('Boissons chaudes', '🍫', [
    ['Chocolat Chaud Fruits Secs', 17, 'Chocolat, fruits secs'],
    ['Chocolat Duo', 15, 'Chocolat'],
    ['Chocolat Chantilly', 13, 'Chocolat, crème chantilly'],
    ['Chocolat Chaud', 12, 'Chocolat chaud'],
  ]),
  cat('Frappuccinos & Smoothies', '🥤', [
    ['Frappuccino Nutella', 16, 'Nutella'],
    ['Frappuccino Tiramisu', 16, 'Tiramisu'],
    ['Frappuccino Caramel', 14, 'Caramel'],
    ['Smoothie Punchy', 18, 'Pêche, banane, fraise'],
    ['Smoothie Tropical', 18, 'Jus d’orange, ananas, mangue'],
    ['Smoothie Fruit d’Amour', 17, 'Fraise, framboise, miel, glace framboise'],
    ['Green Lantern (Detox)', 17, 'Épinards, pomme, citron, ananas, concombre, menthe'],
    ['Detox Energy', 16, 'Pêche, pomme, carotte, gingembre'],
  ]),
  cat('Mojitos & Cocktails', '🍹', [
    ['Mojito Énergétique', 19, 'Menthe, citron, sirop mojito, boisson énergisante'],
    ['Mojito Passion', 17, 'Menthe, citron, fruit de la passion'],
    ['Mojito Framboise', 17, 'Framboise, menthe, citron'],
    ['Mojito Virgin', 15, 'Menthe, citron, sirop de pomme'],
    ['Desert Rose', 13, 'Fraise, dattes, banane, lait, fruits secs, miel'],
    ['Piña Colada', 13, 'Ananas, purée de coco'],
    ['California', 12, 'Citron, gingembre, menthe, passion, soda agrumes'],
  ]),
  cat('Softs', '🧃', [
    ['Coca-Cola', 6, 'Canette'],
    ['Coca Zéro', 6, 'Canette'],
    ['Boga Lim', 6, 'Canette'],
    ['Boga Cidre', 6, 'Canette'],
    ['Schweppes Tonic', 6, 'Canette'],
  ]),
];

export const ALL_ITEMS: MenuItem[] = MENU.flatMap((c) => c.items);
export const findItem = (id: string) => ALL_ITEMS.find((i) => i.id === id);
export const categoryOf = (item: MenuItem) => MENU.find((c) => c.id === item.categoryId)!;
