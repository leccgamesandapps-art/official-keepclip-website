const nacl = require('tweetnacl');

function hexToUint8Array(hex) {
  const matches = hex.match(/.{1,2}/g) || [];
  return new Uint8Array(matches.map((b) => parseInt(b, 16)));
}

function verifyKey(publicKeyHex, signature, timestamp, body) {
  if (!publicKeyHex) return false;
  try {
    const message = Buffer.from(timestamp + body);
    const sig = hexToUint8Array(signature);
    const key = hexToUint8Array(publicKeyHex);
    return nacl.sign.detached.verify(message, sig, key);
  } catch {
    return false;
  }
}

function getPublicKeys() {
  const keys = [];
  const k1 = process.env.DISCORD_PUBLIC_KEY;
  const k2 =
    process.env.DISCORD_PUBLIC_KEY_BOT2 ||
    process.env.DISCORD_PUBLIC_KEY2;
  if (k1) keys.push(k1);
  if (k2) keys.push(k2);
  return keys;
}

async function readRawBody(req) {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function respond(interaction) {
  const type = interaction.type;
  if (type === 1) {
    return { type: 1 };
  }

  const data = interaction.data || {};
  const name = data.name || '';
  const sub = (data.options && data.options[0] && data.options[0].name) || '';

  let content = 'Keepclip is online.';

  if (name === 'keepclip') {
    if (sub === 'help') {
      content =
        '**Keepclip** commands:\n`/keepclip connect` · `verify` · `disconnect` · `share` · `yt_share` · `help`';
    } else if (sub === 'connect') {
      content = 'Open https://official-keepclip-website.vercel.app/start.html and sign in, then return here to verify.';
    } else if (sub === 'verify') {
      content = 'Verification is handled against your Keepclip session. Link your Discord user in settings (coming soon).';
    } else if (sub === 'disconnect') {
      content = 'Disconnected (local session only on web).';
    } else if (sub === 'share' || sub === 'yt_share') {
      const codeOpt =
        data.options &&
        data.options[0] &&
        data.options[0].options &&
        data.options[0].options.find((o) => o.name === 'code');
      const code = codeOpt && codeOpt.value;
      if (code) {
        content = `Share link: https://official-keepclip-website.vercel.app/share/${code}`;
      } else {
        content = 'Provide a code, or create one on the web dashboard.';
      }
    } else {
      content = `Command \`${sub || name}\` received.`;
    }
  } else if (name === 'fanselect') {
    if (sub === 'help') {
      content = '**Keepclip Stacker**: `/fanselect xscc` · `help`';
    } else if (sub === 'xscc') {
      content = 'XSCC stacker ready.';
    } else {
      content = 'Keepclip Stacker online.';
    }
  }

  return {
    type: 4,
    data: { content, flags: 64 },
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const signature = req.headers['x-signature-ed25519'];
  const timestamp = req.headers['x-signature-timestamp'];
  const rawBody = await readRawBody(req);

  const keys = getPublicKeys();
  let ok = false;
  for (const k of keys) {
    if (verifyKey(k, signature, timestamp, rawBody)) {
      ok = true;
      break;
    }
  }

  if (!ok) {
    return res.status(401).send('invalid request signature');
  }

  let interaction;
  try {
    interaction = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
  } catch {
    return res.status(400).json({ error: 'Invalid body' });
  }

  const response = respond(interaction);
  return res.status(200).json(response);
};
