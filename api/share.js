const { put, list } = require('@vercel/blob');
const crypto = require('crypto');

function token() {
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.CLOUD_READ_WRITE_TOKEN;
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function makeCode(cloud) {
  const prefix = cloud === 2 ? 'YT' : 'KC';
  return prefix + crypto.randomBytes(4).toString('hex').toUpperCase();
}

module.exports = async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const t = token();
  if (!t) return res.status(500).json({ error: 'Blob token not configured' });

  if (req.method === 'GET') {
    const code = (req.query && req.query.code) || '';
    if (!code) return res.status(400).json({ error: 'code required' });
    const path = `shares/${code}.json`;
    try {
      const existing = await list({ prefix: path, token: t, limit: 5 });
      const blob = existing.blobs && existing.blobs.find((b) => b.pathname === path);
      if (!blob) return res.status(404).json({ error: 'Share not found' });
      const r = await fetch(blob.url);
      const data = await r.json();
      return res.status(200).json(data);
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Share error' });
    }
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    const action = body.action || 'create';

    if (action === 'create') {
      const cloud = body.cloud === 2 ? 2 : 1;
      const item = body.item || {};
      if (!item.url) return res.status(400).json({ error: 'item.url required' });
      const code = makeCode(cloud);
      const record = {
        code,
        cloud,
        accountId: body.accountId || null,
        item: {
          id: item.id || null,
          url: item.url,
          title: item.title || '',
          author: item.author || '',
          thumbnail: item.thumbnail || '',
          platform: item.platform || '',
        },
        createdAt: Date.now(),
      };
      const path = `shares/${code}.json`;
      try {
        await put(path, JSON.stringify(record), {
          access: 'public',
          token: t,
          contentType: 'application/json',
          addRandomSuffix: false,
        });
        return res.status(200).json({ code, cloud, item: record.item });
      } catch (err) {
        return res.status(500).json({ error: err.message || 'Create failed' });
      }
    }

    return res.status(400).json({ error: 'Unknown action' });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
