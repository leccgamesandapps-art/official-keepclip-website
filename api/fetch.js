function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function platformFromUrl(url) {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^www\./, '');
    if (h.includes('tiktok')) return 'tiktok';
    if (h.includes('instagram') || h === 'instagr.am') return 'instagram';
    if (h.includes('threads')) return 'threads';
    if (h.includes('youtube') || h === 'youtu.be') return 'youtube';
    return 'link';
  } catch {
    return 'link';
  }
}

async function oembed(url) {
  const platform = platformFromUrl(url);
  let endpoint = null;
  if (platform === 'youtube') {
    endpoint = 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url);
  } else if (platform === 'tiktok') {
    endpoint = 'https://www.tiktok.com/oembed?url=' + encodeURIComponent(url);
  }

  if (endpoint) {
    try {
      const r = await fetch(endpoint, {
        headers: { 'User-Agent': 'Keepclip/1.0' },
      });
      if (r.ok) {
        const j = await r.json();
        return {
          url,
          title: j.title || '',
          author: j.author_name || '',
          thumbnail: j.thumbnail_url || '',
          platform,
          source: 'oembed',
        };
      }
    } catch (_) {}
  }

  try {
    const r = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; Keepclip/1.0; +https://official-keepclip-website.vercel.app)',
        Accept: 'text/html',
      },
      redirect: 'follow',
    });
    const html = await r.text();
    const pick = (prop) => {
      const re = new RegExp(
        `<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`,
        'i'
      );
      const re2 = new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`,
        'i'
      );
      const m = html.match(re) || html.match(re2);
      return m ? m[1] : '';
    };
    const title =
      pick('og:title') ||
      (html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] ||
      '';
    return {
      url,
      title: title.trim(),
      author: pick('og:site_name') || '',
      thumbnail: pick('og:image') || '',
      platform,
      source: 'og',
    };
  } catch (err) {
    return {
      url,
      title: '',
      author: '',
      thumbnail: '',
      platform,
      source: 'none',
      error: err.message,
    };
  }
}

module.exports = async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  let url = null;
  if (req.method === 'GET') {
    url = req.query && req.query.url;
  } else if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    url = body && body.url;
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'url required' });
  }
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) {
      return res.status(400).json({ error: 'Only http(s) public links' });
    }
  } catch {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  const data = await oembed(url);
  return res.status(200).json(data);
};
