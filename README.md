# official-keepclip-website

Keepclip — dual-cloud public clip archive.

- **Cloud 1 (A1.0.0):** TikTok + Instagram + Threads → YourCode  
- **Cloud 2 (B1.0.0):** YouTube → YourYTCode  
- One account unlocks both. Logout clears session for both.

## Stack

- Static multi-page HTML + CSS + vanilla JS  
- Vercel serverless API (`/api/*`)  
- Dependencies: `@vercel/blob`, `tweetnacl`

## Production

- https://official-keepclip-website.vercel.app  
- Custom domain: **officialkeepclip.duckdns.org**  

Share links: `/share/{code}` on either host.

## Environment variables (Vercel)

Set these on the **official-keepclip-website** project (Production + Preview).

### Required for accounts + shares (Blob)

| Name | Required | Notes |
|------|----------|--------|
| `BLOB_READ_WRITE_TOKEN` | **Yes** (or use alias below) | Vercel Blob read/write token |
| `CLOUD_READ_WRITE_TOKEN` | Optional alias | Code accepts this if `BLOB_READ_WRITE_TOKEN` is missing |
| `CLOUD_STORE_ID` | Optional | Store id if you use a named Blob store |

### Discord Bot 1 — Keepclip

| Name | Required | Notes |
|------|----------|--------|
| `DISCORD_PUBLIC_KEY` | **Yes** (for interactions) | Application Public Key (Ed25519) |
| `DISCORD_BOT_TOKEN` | **Yes** (to register commands) | Bot token |
| `DISCORD_CLIENT_ID` | **Yes** (to register commands) | Application ID |

### Discord Bot 2 — Keepclip Stacker

| Name | Required | Notes |
|------|----------|--------|
| `DISCORD_PUBLIC_KEY_BOT2` or `DISCORD_PUBLIC_KEY2` | **Yes** (for interactions) | Either name works |
| `DISCORD_BOT_TOKEN2` | **Yes** (to register commands) | Bot 2 token |
| `DISCORD_CLIENT_ID2` | **Yes** (to register commands) | Bot 2 application ID |

### Discord extras

| Name | Required | Notes |
|------|----------|--------|
| `DISCORD_GUILD_ID` | Optional | If set, commands register as **guild** commands (faster). Omit for global. |
| `DISCORD_BOT_API_SECRET` | Recommended | Protects `POST /api/discord?action=register`. Send as `Authorization: Bearer <secret>`. |

### Not used by this app

No TikTok client secret / OAuth tokens in this stack. Media is public-link only via `/api/fetch` (oEmbed + OG).

## Discord

- Bot 1: Keepclip — `/keepclip connect | verify | disconnect | share | yt_share | help`
- Bot 2: Keepclip Stacker — `/fanselect xscc | help`
- Register: `POST /api/discord?action=register&bot=both`
- Interactions URL: `https://official-keepclip-website.vercel.app/api/interactions`  
  (also `https://officialkeepclip.duckdns.org/api/interactions` after domain is attached)

## Preserved Blob account IDs

- `1daf4af3-b4e8-45c3-8349-4b1b342908e0`
- `27e4886e-e9cf-4e7d-8640-a08b81b5be86`

Fresh start — no import from prior Keepclip / tiktok-integration repos.
