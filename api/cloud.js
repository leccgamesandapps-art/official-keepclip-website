const { put, list } = require('@vercel/blob');
const crypto = require('crypto');

const PRESERVE = new Set([
  '1daf4af3-b4e8-45c3-8349-4b1b342908e0',
  '27e4886e-e9cf-4e7d-8640-a08b81b5be86',
]);

function token() {
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.CLOUD_READ_WRITE_TOKEN;
}

function hashPass(username, passphrase) {
  return crypto.createHash('sha256').update(username + ':' + passphrase + ':keepclip').digest('hex');
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

module.exports = async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const t = token();
  if (!t) {
    return res.status(500).json({ error: 'Blob token not configured' });
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    const action = body.action || 'ensure';

    if (action === 'ensure') {
      const username = String(body.username || '').trim().toLowerCase();
      const passphrase = String(body.passphrase || '');
      if (!username || username.length < 2) {
        return res.status(400).json({ error: 'Username required' });
      }
      if (!passphrase || passphrase.length < 6) {
        return res.status(400).json({ error: 'Passphrase must be at least 6 characters' });
      }

      const path = `users/${username}.json`;
      try {
        const existing = await list({ prefix: path, token: t, limit: 1 });
        const blob = existing.blobs && existing.blobs.find((b) => b.pathname === path);
        if (blob) {
          const r = await fetch(blob.url);
          const data = await r.json();
          const h = hashPass(username, passphrase);
          if (data.passHash !== h) {
            return res.status(401).json({ error: 'Invalid credentials' });
          }
          return res.status(200).json({
            accountId: data.accountId,
            username: data.username,
            createdAt: data.createdAt,
          });
        }

        const accountId = crypto.randomUUID();
        const record = {
          accountId,
          username,
          passHash: hashPass(username, passphrase),
          createdAt: Date.now(),
        };
        await put(path, JSON.stringify(record), {
          access: 'public',
          token: t,
          contentType: 'application/json',
          addRandomSuffix: false,
        });
        return res.status(200).json({
          accountId,
          username,
          createdAt: record.createdAt,
        });
      } catch (err) {
        console.error(err);
        return res.status(500).json({ error: err.message || 'Cloud error' });
      }
    }

    if (action === 'identity') {
      const accountId = String(body.accountId || '');
      if (!accountId) return res.status(400).json({ error: 'accountId required' });
      return res.status(200).json({ accountId, preserved: PRESERVE.has(accountId) });
    }

    return res.status(400).json({ error: 'Unknown action' });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
