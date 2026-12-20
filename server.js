import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getArcadeBadges } from './lib/arcadeBadges.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.static(__dirname, {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html') || filePath.endsWith('.js') || filePath.endsWith('.css')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  }
}));

app.get('/api/arcade-badges', async (req, res) => {
  const payload = await getArcadeBadges();
  if (!payload) {
    return res.status(502).json({ error: 'Unable to load badges right now.' });
  }
  return res.json(payload);
});

app.use((req, res) => {
  const notFoundPage = path.join(__dirname, '404.html');
  if (fs.existsSync(notFoundPage)) {
    return res.status(404).sendFile(notFoundPage);
  }
  res.status(404).type('html').send('<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>404 Not Found</title><link rel="stylesheet" href="/asset/css/404.css"></head><body><section class="page_404"><div class="wrapper"><h1>404</h1></div><div class="msg"><h3>Page Not Found</h3><p>The page you are looking for does not exist.</p></div><div class="backbtn"><a href="/" class="btn"><span>Back to Home</span></a></div></section></body></html>');
});

if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

export default app;
