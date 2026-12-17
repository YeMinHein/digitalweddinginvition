# Wedding API (ASP.NET Core 10)

## Local

```sh
dotnet run --launch-profile http
```

SQLite file: `wedding.db`

## Free deploy on Render

1. Push this repo to GitHub.
2. Open [Render Blueprints](https://dashboard.render.com/blueprints) → **New Blueprint Instance**.
3. Select this repo (`render.yaml` is at the root).
4. Set `Admin__Passcode` when prompted.
5. Deploy. You get:
   - Free web service: `https://wedding-api-xxxx.onrender.com`
   - Free Postgres (keeps RSVPs; expires after 30 days on free plan)

Health check: `GET /api/health`

### After deploy

Set Vercel env:

```env
VITE_API_URL=https://YOUR-SERVICE.onrender.com
```

Then redeploy the frontend.

### Notes

- Free web services sleep after ~15 minutes idle (first request can be slow).
- Free Postgres expires after 30 days — export RSVPs before then, or move to Neon/paid Postgres.
