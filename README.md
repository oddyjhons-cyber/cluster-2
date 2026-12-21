# Cluster

Serveur Node (sans framework) + PWA. Postgres via `DATABASE_URL` (tables `cl_*`, jamais supprimées).

- Démarrer : `npm start` — tests : `npm test` (stockage fichier temporaire)
- Santé : `/health` et `/healthz` (liveness), `/readyz` (base prête)
- Variables : voir `.env.example`

## Retour arrière
Voir la description de la PR « Migration vers la structure propre ». En bref : redéployer le déploiement précédent depuis Railway, ou `git revert` du commit de fusion.
