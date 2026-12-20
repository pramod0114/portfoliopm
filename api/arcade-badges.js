import { getArcadeBadges } from '../lib/arcadeBadges.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const payload = await getArcadeBadges();
  if (!payload) {
    return res.status(502).json({ error: 'Unable to load badges right now.' });
  }

  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=300');
  return res.status(200).json(payload);
}
