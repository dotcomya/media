// Photos d'illustration, par adresse fictive.
//
// Source : Unsplash (licence Unsplash : usage libre, commercial compris, sans
// attribution obligatoire). Elles montrent le type de cuisine, jamais le lieu
// ni ses plats : l'application les signale « Photo d'illustration ». Le jour où
// un restaurant fournit ses propres photos, elles prennent leur place avec
// kind: 'photo' et un crédit.
//
// [identifiant Unsplash, ce que montre la photo, sujet]. `npm run photos`
// télécharge les deux tailles dans public/photos.

export type PhotoRef = readonly [id: string, alt: string, subject?: 'dish' | 'room'];

const ROOMS = {
  banquette: ['1537047902294-62a40c20a6ae', 'Salle verte et plantes, tables dressées', 'room'],
  bleu: ['1517248135467-4c7edcad34c4', 'Grande salle bleu nuit, tables rondes', 'room'],
  brasserie: ['1552566626-52f8b828add9', 'Grande salle lumineuse, fauteuils en cuir', 'room'],
  verriere: ['1555396273-367ea4eb4db5', 'Salle sous verrière, tables en bois', 'room'],
  nappes: ['1550966871-3ed3cdb5ed0c', 'Tables nappées de blanc devant une baie vitrée', 'room'],
  cafe: ['1554118811-1e0d58224f24', 'Salle de café avec plantes et comptoir', 'room'],
  cuir: ['1560053608-13721e0d69e8', 'Salle feutrée, banquettes en cuir', 'room'],
  corail: ['1560624052-449f5ddf0c31', 'Salle corail sous une charpente en bois', 'room'],
  suspensions: ['1590846406792-0adc7f938f1d', 'Salle sombre sous des suspensions géométriques', 'room'],
  bistrot: ['1578474846511-04ba529f0b88', 'Salle de bistrot tamisée, rideaux sombres', 'room'],
  bois: ['1544148103-0773bf10d330', 'Tables et chaises en bois clair', 'room'],
  cuisineOuverte: ['1549488344-1f9b8d2bd1f3', 'Salle avec cuisine ouverte', 'room'],
  atelier: ['1521017432531-fbd92d768814', 'Petite salle aux tables en bois, plantes suspendues', 'room'],
  flammes: ['1600565193348-f74bd3c7ccdf', 'Un cuisinier fait sauter des légumes à la flamme', 'room'],
  passe: ['1590577976322-3d2d6e2130d5', 'Un cuisinier au passe', 'room'],
} as const satisfies Record<string, PhotoRef>;

export const PHOTOS: Record<string, readonly PhotoRef[]> = {
  'braises-belleville': [['1603360946369-dc9bb6258143', 'Brochettes grillées, frites et tomates'], ['1599487488170-d11ec9c172f0', 'Brochettes sur les braises'], ROOMS.flammes],
  'smash-republique': [['1568901346375-23c9450c58cd', 'Smash burger au cheddar fondu'], ['1594212699903-ec8a3eca50f5', 'Burger et frites en cornet'], ROOMS.verriere],
  'smash-saint-denis': [['1572802419224-296b0aeee0d9', 'Double burger au fromage'], ['1561758033-d89a9ad46330', 'Burger et frites sur une planche'], ROOMS.brasserie],
  'maison-cedre': [['1511690656952-34342bb7c2f2', 'Assiette de pois chiches, herbes et pain plat'], ['1532636875304-0c89119d9b4d', 'Brochettes hachées, sauce pimentée et tomates grillées'], ROOMS.banquette],
  'teranga-express': [['1665401015549-712c0dc5ef85', 'Poisson grillé aux herbes, oignons et citron'], ['1645177628172-a94c1f96e6db', 'Riz rouge aux épices et tomates']],
  'chez-awa': [['1664992960082-0ea299a9c53e', 'Brochettes sur un riz rouge aux épices'], ['1665401015549-712c0dc5ef85', 'Poisson grillé aux herbes, oignons et citron']],
  'mezze-lab': [['1512621776951-a57141f2eefd', 'Bowl de pois chiches, avocat et légumes'], ['1511690656952-34342bb7c2f2', 'Assiette de pois chiches, herbes et pain plat'], ROOMS.cafe],
  'kyoto-bowl': [['1617093727343-374698b1b08d', 'Ramen au poulet, bouillon crémeux'], ['1569718212165-3a8278d5f624', 'Bol de ramen, œufs mollets et légumes'], ROOMS.passe],
  'seoul-fried': [['1569058242253-92a9c755a0ec', 'Morceaux de poulet frit croustillant'], ['1590301157890-4810ed352733', 'Bibimbap et légumes marinés'], ROOMS.suspensions],
  'tandoor-royal': [['1631452180519-c014fe946bc7', 'Curry crémeux et riz dans un plat en cuivre'], ['1585937421612-70a008356fbe', 'Deux currys servis avec du riz'], ROOMS.corail],
  'lahore-grill': [['1598514982205-f36b96d1e8d4', 'Viande grillée, légumes et tomates'], ['1603894584373-5ac82b2ae398', 'Curry de poulet à la crème']],
  'dar-lalla': [['1541518763669-27fef04b14ea', 'Couscous aux légumes dans un plat décoré'], ['1544378730-8b5104b18790', 'Semoule et poulet confit'], ROOMS.corail],
  'table-ifrane': [['1504674900247-0877df9cc836', 'Viande rosée aux herbes et aux noix de cajou'], ['1514326640560-7d063ef2aed5', 'Assiette dressée, betterave et jus réduit'], ROOMS.nappes],
  'bistrot-amine': [['1432139509613-5c4255815697', 'Pièce de bœuf, jus réduit et légumes verts'], ['1532550907401-a500c9a57435', 'Volaille grillée, pommes de terre et carottes'], ROOMS.bistrot],
  'nonna-ya': [['1574071318508-1cdbab80d002', 'Pizza napolitaine tomate, mozzarella et basilic'], ['1621996346565-e3dbc646d9a9', 'Penne à la sauce tomate'], ROOMS.cuisineOuverte],
  'sunny-side': [['1567620905732-2d1ec7ab7445', 'Pile de pancakes au sirop'], ['1482049016688-2d3e1b311543', 'Tartine avocat et œuf mollet'], ROOMS.atelier],
  'patisserie-saba': [['1598110750624-207050c4f28c', 'Plateau de baklavas à la pistache'], ['1488477181946-6428a0291777', 'Verrines à la fraise']],
  'green-bowl': [['1546069901-ba9599a7e63c', 'Poke bowl au saumon, chou rouge et œuf'], ['1547496502-affa22d38842', 'Bowl avocat, sésame et citron']],
  'tacos-brothers': [['1633321702518-7feccafb94d5', 'Wrap garni de viande, frites et crudités'], ['1562059390-a761a084768e', 'Wraps garnis et sauces']],
  'wings-supreme': [['1602253057119-44d745d9b860', 'Ailes de poulet laquées'], ['1562967914-608f82629710', 'Tenders panés et sauce blanche']],
  'istanbul-kitchen': [['1530469912745-a215c6b256ea', 'Broche de poulet qui rôtit'], ['1529006557810-274b9b2fc783', 'Pains garnis de viande et frites']],
  'comptoir-anatolie': [['1555939594-58d7cb561ad1', 'Plateau de grillades, pommes de terre et sauces'], ['1532636875304-0c89119d9b4d', 'Brochettes hachées et tomates grillées'], ROOMS.brasserie],
  aldiyar: [['1561651823-34feb02250e4', 'Galette grillée, salade et sauce'], ['1530469912745-a215c6b256ea', 'Broche de poulet qui rôtit'], ROOMS.bois],
  habesha: [['1519624213695-6819a985fb0b', 'Ragoût épicé aux légumes'], ['1535400875775-0269e7a919af', 'Purée de lentilles et légumes']],
  'petit-tunis': [['1509722747041-616f39b57569', 'Sandwich garni de crudités'], ['1547592166-23ac45744acd', 'Soupe rouge aux herbes']],
  'chorba-co': [['1547592166-23ac45744acd', 'Soupe rouge aux herbes'], ['1601050690597-df0568f70950', 'Feuilletés croustillants et piments verts']],
  'o-mafe': [['1574653853027-5382a3d23a15', 'Poulet mijoté en sauce épaisse'], ['1645177628172-a94c1f96e6db', 'Riz rouge aux épices et tomates']],
  'lanzhou-nouilles': [['1582878826629-29b7ad1cdc43', 'Soupe de nouilles au bœuf'], ['1526318896980-cf78c088247c', 'Nouilles soulevées aux baguettes'], ROOMS.passe],
  'bao-street': [['1563245372-f21724e3856d', 'Raviolis vapeur dans leurs paniers'], ['1559314809-0d155014e29e', 'Pad thaï aux crevettes']],
  'thai-lotus': [['1455619452474-d2be8b1e70cd', 'Curry rouge au basilic thaï'], ['1572656631137-7935297eff55', 'Curry vert et riz'], ROOMS.corail],
  'charolais-levallois': [['1600891964092-4316c288032e', 'Pièce de bœuf grillée et frites'], ['1558030006-450675393462', 'Viande tranchée, cuisson rosée'], ROOMS.cuir],
  'maison-yasmine': [['1577906096429-f73c2c312435', 'Bouchées dressées sur une assiette en grès'], ['1580476262798-bddd9f4b7369', 'Filet de poisson doré, légumes en brunoise'], ROOMS.bleu],
  'burger-garage': [['1571091718767-18b5b1457add', 'Burger au steak et crudités'], ['1551782450-a2132b4ba21d', 'Burger et panier de frites']],
  'pizza-napoli-ivry': [['1513104890138-7c749659a591', 'Pizza au fromage tranchée'], ['1565299624946-b28f40a0ae38', 'Pizza au poulet et oignons rouges']],
  'brunch-club-montreuil': [['1504754524776-8f4f37790ca0', 'Grande table de brunch vue du dessus'], ['1528207776546-365bb710ee93', 'Pancakes, bananes et myrtilles'], ROOMS.cafe],
  'panini-faubourg': [['1621852004158-f3bc188ace2d', 'Panini grillé et roquette'], ['1528735602780-2552fd46c7af', 'Sandwich toasté et sauces']],
  'beit-zaatar': [['1505575967455-40e256f73376', 'Tartines de tomates et fromage'], ['1511690656952-34342bb7c2f2', 'Assiette de pois chiches, herbes et pain plat']],
  'biryani-house': [['1589302168068-964664d93dc0', 'Biryani aux herbes et citron vert'], ['1563379091339-03b21ab4a4f8', 'Riz épicé dans un bol en cuivre']],
  'sakura-boulogne': [['1553621042-f6e147245754', 'Grand plateau de sushis et makis'], ['1579584425555-c3ce17fd4351', 'Makis au saumon sur une planche'], ROOMS.suspensions],
  'taco-loco': [['1565299585323-38d6b0865b47', 'Tacos garnis, citron vert pressé'], ['1599974579688-8dbdd335c77f', 'Tacos à la viande et coriandre']],
  'route-93': [['1550547660-d9450f859349', 'Deux burgers sur une planche'], ['1563805042-7684c019e1cb', 'Coupe glacée au chocolat'], ROOMS.brasserie],
  'chocolat-dattes': [['1578985545062-69928b1d9587', 'Gâteau au chocolat nappé'], ['1565958011703-44f9829ba187', 'Part de gâteau aux framboises']],
  'comptoir-healthy-opera': [['1505253716362-afaea1d3d1af', 'Salade de pastèque, fromage et amandes'], ['1598515214211-89d3c73ae83b', 'Poulet grillé et légumes'], ROOMS.atelier],
  'grill-bercy': [['1561626423-a51b45aef0a1', 'Brochettes et poivrons sur le gril'], ['1555939594-58d7cb561ad1', 'Plateau de grillades, pommes de terre et sauces'], ROOMS.flammes],
  'couscous-dimanche': [['1544378730-8b5104b18790', 'Semoule et poulet confit'], ['1541518763669-27fef04b14ea', 'Couscous aux légumes dans un plat décoré']],
  'marche-afro': [['1604329760661-e71dc83f8f26', 'Ragoût de feuilles et boule de manioc'], ['1664992960082-0ea299a9c53e', 'Brochettes sur un riz rouge aux épices']],
  'bistro-vincennes': [['1580476262798-bddd9f4b7369', 'Filet de poisson doré, légumes en brunoise'], ['1598103442097-8b74394b95c6', 'Volaille rôtie en cocotte'], ROOMS.bistrot],
  'kebab-royal-ferme': [['1529006557810-274b9b2fc783', 'Pains garnis de viande et frites']],
  'seoul-fried-ancienne': [['1609501676725-7186f017a4b7', 'Bibimbap vus du dessus']],
  'nour-temporaire': [['1541014741259-de529411b96a', 'Rouleaux de crudités et sauce']],
};

/** Mur de photos de l'accueil et de « On mange où ? ». */
export const WALL = [
  '1603360946369-dc9bb6258143', '1617093727343-374698b1b08d', '1574071318508-1cdbab80d002', '1598110750624-207050c4f28c',
  '1568901346375-23c9450c58cd', '1541518763669-27fef04b14ea', '1546069901-ba9599a7e63c', '1600891964092-4316c288032e',
  '1665401015549-712c0dc5ef85', '1567620905732-2d1ec7ab7445', '1631452180519-c014fe946bc7', '1565299585323-38d6b0865b47',
];

/** Vignettes des grandes envies. */
export const CATEGORY_PHOTOS: Record<string, string> = {
  orient: '1532636875304-0c89119d9b4d',
  asie: '1569718212165-3a8278d5f624',
  afrofood: '1665401015549-712c0dc5ef85',
  street: '1568901346375-23c9450c58cd',
  belles_tables: '1514326640560-7d063ef2aed5',
  famille: '1567620905732-2d1ec7ab7445',
};

export function photoUrl(id: string, size: 480 | 900): string {
  return `./photos/${id.split('-')[0]}-${size}.webp`;
}

export const ALL_PHOTO_IDS: string[] = [...new Set([...Object.values(PHOTOS).flat().map((p) => p[0]), ...WALL, ...Object.values(CATEGORY_PHOTOS)])];
