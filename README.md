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
- Custom domain: keepclip.duckdns.org  

Share links: `/share/{code}` on either host.

## Env (Vercel)

Reuse existing names:

- `BLOB_READ_WRITE_TOKEN` / `CLOUD_READ_WRITE_TOKEN`, `CLOUD_STORE_ID`
- `DISCORD_PUBLIC_KEY`, `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`
- `DISCORD_PUBLIC_KEY_BOT2` / `DISCORD_PUBLIC_KEY2`, `DISCORD_BOT_TOKEN2`, `DISCORD_CLIENT_ID2`
- `DISCORD_GUILD_ID`, `DISCORD_BOT_API_SECRET`

## Discord

- Bot 1: Keepclip — `/keepclip connect | verify | disconnect | share | yt_share | help`
- Bot 2: Keepclip Stacker — `/fanselect xscc | help`
- Register: `POST /api/discord?action=register&bot=both`
- Interactions: `/api/interactions` (verifies both public keys)

## Preserved Blob account IDs

- `1daf4af3-b4e8-45c3-8349-4b1b342908e0`
- `27e4886e-e9cf-4e7d-8640-a08b81b5be86`

Fresh start — no import from prior Keepclip / tiktok-integration repos.
