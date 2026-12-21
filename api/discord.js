function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

const BOT1_COMMANDS = [
  {
    name: 'keepclip',
    description: 'Keepclip commands',
    options: [
      { type: 1, name: 'connect', description: 'Connect your Keepclip account' },
      { type: 1, name: 'verify', description: 'Verify connection' },
      { type: 1, name: 'disconnect', description: 'Disconnect account' },
      {
        type: 1,
        name: 'share',
        description: 'Share a Cloud 1 clip',
        options: [{ type: 3, name: 'code', description: 'YourCode', required: false }],
      },
      {
        type: 1,
        name: 'yt_share',
        description: 'Share a Cloud 2 clip',
        options: [{ type: 3, name: 'code', description: 'YourYTCode', required: false }],
      },
      { type: 1, name: 'help', description: 'Help' },
    ],
  },
];

const BOT2_COMMANDS = [
  {
    name: 'fanselect',
    description: 'Keepclip Stacker',
    options: [
      { type: 1, name: 'xscc', description: 'XSCC action' },
      { type: 1, name: 'help', description: 'Help' },
    ],
  },
];

async function register(bot, token, clientId, guildId, commands) {
  const base = guildId
    ? `https://discord.com/api/v10/applications/${clientId}/guilds/${guildId}/commands`
    : `https://discord.com/api/v10/applications/${clientId}/commands`;
  const r = await fetch(base, {
    method: 'PUT',
    headers: {
      Authorization: `Bot ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  });
  const text = await r.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { bot, status: r.status, data };
}

module.exports = async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const action = (req.query && req.query.action) || '';
  const bot = (req.query && req.query.bot) || 'both';

  if (req.method === 'POST' && action === 'register') {
    const secret = process.env.DISCORD_BOT_API_SECRET;
    const auth = req.headers.authorization || '';
    if (secret && auth !== `Bearer ${secret}` && auth !== secret) {
      if (secret) return res.status(401).json({ error: 'Unauthorized' });
    }

    const guildId = process.env.DISCORD_GUILD_ID || null;
    const results = [];

    if (bot === 'both' || bot === '1') {
      const token = process.env.DISCORD_BOT_TOKEN;
      const clientId = process.env.DISCORD_CLIENT_ID;
      if (!token || !clientId) {
        results.push({ bot: 1, error: 'DISCORD_BOT_TOKEN / DISCORD_CLIENT_ID missing' });
      } else {
        results.push(await register(1, token, clientId, guildId, BOT1_COMMANDS));
      }
    }
    if (bot === 'both' || bot === '2') {
      const token = process.env.DISCORD_BOT_TOKEN2;
      const clientId = process.env.DISCORD_CLIENT_ID2;
      if (!token || !clientId) {
        results.push({ bot: 2, error: 'DISCORD_BOT_TOKEN2 / DISCORD_CLIENT_ID2 missing' });
      } else {
        results.push(await register(2, token, clientId, guildId, BOT2_COMMANDS));
      }
    }

    return res.status(200).json({ ok: true, results });
  }

  return res.status(200).json({
    bots: {
      1: { name: 'Keepclip', commands: ['connect', 'verify', 'disconnect', 'share', 'yt_share', 'help'] },
      2: { name: 'Keepclip Stacker', commands: ['fanselect xscc', 'help'] },
    },
    register: 'POST /api/discord?action=register&bot=both',
    interactions: '/api/interactions',
  });
};
