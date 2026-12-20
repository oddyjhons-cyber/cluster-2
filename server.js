import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const app = express();
app.disable('x-powered-by');
app.get('/health', (_req, res) => res.json({ ok: 1 }));
app.use(express.static(dir, { extensions: ['html'] }));
app.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Cluster prêt'));
