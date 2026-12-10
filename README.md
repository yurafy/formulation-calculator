# MIXAGE % — Calculateur de formulation (lavage auto)

Application web monopage en français, pensée d'abord pour le mobile (React + Vite + serveur Node.js/Express).

## Fonctionnement

1. **Configurer la formule** (première ouverture) : ajoutez chaque composant avec son nom et son pourcentage. Le bouton « Valider la formule » s'active uniquement quand le total fait exactement 100 % (il affiche ce qui manque ou ce qui est en trop).
2. **Calculer** : tapez la quantité à produire, choisissez l'unité (`L`, `kL`, `kg`, `g`) et la quantité de chaque composant s'affiche immédiatement.
   - Exemple : 10 % / 40 % / 50 % pour 100 kL → 10 kL / 40 kL / 50 kL.
3. **Modifier la formule** à tout moment depuis la barre du haut.

La formule, la dernière quantité et l'unité sont enregistrées dans le navigateur (`localStorage`).

## Développement local

```bash
npm install
npm run dev
```

Tests du calcul :

```bash
node --test tests/formulation.test.mjs
```

Build de production et démarrage du serveur Node.js :

```bash
npm run build
npm start
```

L'application démarre sur `http://localhost:3000` (ou sur `process.env.PORT` fourni par l'hébergeur).

## Déploiement sur Hostinger

### Option 1 : Hébergement Node.js Web App

1. Transférez le projet (via Git ou le Gestionnaire de fichiers, sans `node_modules/`).
2. Choisissez Node.js **18+** (recommandé : 20 ou 22).
3. Dans le panneau Hostinger :
   - **Build command** : `npm install && npm run build`
   - **Start command** : `npm start`

### Option 2 : Hébergement mutualisé (statique)

1. En local :
   ```bash
   npm install
   npm run build
   ```
2. Envoyez le **contenu** du dossier `dist/` dans `public_html/` (Gestionnaire de fichiers ou FTP).
