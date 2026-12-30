# OSSMeet

Open-source video meetings in the browser — a static frontend for
[Jitsi Meet](https://jitsi.org) (Apache-2.0). No install, no account:
friends just open your link in Chrome and allow camera/microphone.

## How it works

GitHub Pages / Cloudflare Pages / Vercel can only serve static files, so
this site is a thin wrapper: it loads Jitsi's `external_api.js` from
`meet.jit.si` and embeds the call in the page. Audio/video run on Jitsi's
free public servers; the meeting UI, screen share, chat, captions and
reactions come from Jitsi.

- **New meeting** generates a random room like `oss-ab12-cd34-ef56`.
- **Join** accepts a room code or a pasted invite link.
- **Invite links** look like `https://you.github.io/OSSMeet/?room=oss-…`.
  opening one goes straight to the prejoin screen.

Treat the room code like a password — anyone with the link can join, and
`meet.jit.si` is a public test service, not production hosting.

## Deploy (free)

### GitHub Pages

1. Create a repo (e.g. `OSSMeet`) and push this folder:
   ```bash
   git init && git add -A && git commit -m "Initial commit"
   git remote add origin https://github.com/YOURNAME/OSSMeet.git
   git push -u origin main
   ```
2. Repo **Settings → Pages → Build and deployment**: source = *Deploy from a
   branch*, branch = `main`, folder = `/ (root)`.
3. Your site is live at `https://YOURNAME.github.io/OSSMeet/`.

### Cloudflare Pages (unlimited free bandwidth)

Dashboard → Workers & Pages → Create → Pages → Upload assets → drag this
folder in. Or connect the GitHub repo for auto-deploys.

### Vercel

Import the repo (or `vercel deploy` in this folder). Hobby plan is free
for personal use; note it only hosts the page — calls still run on Jitsi.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Landing screen (name, create/join) + call view |
| `app.js` | Room routing, invite links, Jitsi embed |
| `style.css` | Meet-like dark UI |
| `.nojekyll` | Tells GitHub Pages to serve files verbatim |

## Self-hosting later (optional)

To drop `meet.jit.si` entirely, run your own Jitsi on a VPS (e.g. Oracle
Cloud Always Free or ~$5/mo Hetzner) and change `JITSI_DOMAIN` at the top
of `app.js` to your server, e.g. `meet.yourdomain.com`. The page itself
stays static and can remain on GitHub Pages/Vercel.

## License

MIT for this frontend; Jitsi Meet is Apache-2.0.
