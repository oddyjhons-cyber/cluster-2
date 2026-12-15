# CLUSTER — Your Personal Data Scientist

MVP : auth (bcrypt, JWT en cookie httpOnly), import CSV/JSON/XLSX, moteur Python déterministe
(profil, corrélations, anomalies MAD, prévision polynomiale avec validation), Chat (routage d'intention,
interprétation LLM optionnelle), Lab, Dashboard, PWA. Les autres sections sont marquées « à venir ».
Les chiffres viennent toujours du moteur Python ; le LLM ne fait qu'interpréter.

## Lancer
Local : `pip install -r engine/requirements.txt`, `npm i`, copier `.env.example` en `.env`, puis
`uvicorn main:app --app-dir engine --port 8000 &` et `node --env-file=.env server.js`.
Railway : ajouter PostgreSQL, définir SESSION_SECRET (+ AI_API_KEY facultative), déployer (Dockerfile détecté).
Remplacer `public/icon.svg` par votre logo (et ajouter des PNG 192/512 pour de meilleures icônes Android).

## Suite du cahier des charges (proposée)
**18. Sécurité** — Fait : requêtes SQL paramétrées, bcrypt, cookies httpOnly/sameSite, helmet + CSP, rate limiting, validation des entrées, isolation par user_id.
À faire : jetons CSRF, réinitialisation du mot de passe par email, chiffrement des fichiers au repos, limites par plan, journal d'audit.
**19. Données personnelles** — Export complet et suppression de compte, rétention configurable, mentions RGPD, aucune donnée utilisateur envoyée au LLM hors résultats agrégés.
**20. Feuille de route** — J1 projets/Workspace · J2 Discovery à l'import · J3 What If · J4 Monitor (worker + cron, alertes) · J5 rapports PDF/XLSX · J6 agents et orchestrateur · J7 abonnements.
