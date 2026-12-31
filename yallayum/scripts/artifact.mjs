// Assemble la version « artefact » : un petit site statique, sans serveur.
//
//   npm run tiles            (une fois : télécharge et filtre les tuiles)
//   npm run build:artifact   → dist-artifact/site/
//
// Contenu : index.html, le script et les styles de l'app, les photos, et le
// paquet de tuiles et de polices de la carte (map.js, sous window.__YY_MAP__).
// MapLibre est chargé depuis cdnjs, en version figée. Le back-office n'en fait
// pas partie : il se lance avec « npm run dev », sur admin.html.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { buildPack } from './pack.mjs';

const MAPLIBRE = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/5.24.0/maplibre-gl.js';
const dist = new URL('../dist-artifact/', import.meta.url);
const site = new URL('site/', dist);

buildPack();
rmSync(site, { recursive: true, force: true });
mkdirSync(site, { recursive: true });
cpSync(new URL('app.js', dist), new URL('app.js', site));
cpSync(new URL(readdirSync(dist).find((f) => f.endsWith('.css')), dist), new URL('app.css', site));
cpSync(new URL('../.cache/mappack.js', import.meta.url), new URL('map.js', site));
cpSync(new URL('../public/photos/', import.meta.url), new URL('photos/', site), { recursive: true });

const fonts = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)[0];
writeFileSync(
  new URL('index.html', site),
  `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>YallaYum nouvelle app</title>
<meta name="claude:search" content="Application mobile YallaYum : trouver une bonne adresse halal près de soi. Carte plein écran avec épingles, carrousel de photos, recherche en langage courant, filtres, fiches avec niveau de preuve halal daté, liste à ranger, et « On mange où ? », qui propose trois adresses expliquées. Restaurants de démonstration à Paris. Cyan, bleu nuit, grandes photos de plats.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fonts}">
<link rel="stylesheet" href="app.css">
</head>
<body>
<div id="app"></div>
<script src="map.js"></script>
<script src="${MAPLIBRE}"></script>
<script src="app.js"></script>
</body>
</html>
`,
);
console.log(`dist-artifact/site : ${readdirSync(new URL('photos/', site)).length + 4} fichiers`);
