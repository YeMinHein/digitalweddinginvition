# Wedding Invitation (React + ASP.NET Core 10)

Guest invitation frontend with an ASP.NET Core 10 Web API backend.
Photos are HTTPS / Google Drive share URLs only.

## Local development

Terminal 1 — API:

```sh
npm run api
```

Terminal 2 — frontend:

```sh
cp .env.example .env
npm install
npm run dev
```

`.env`:

```env
VITE_API_URL=http://localhost:5026
VITE_WEDDING_ID=ye-theingi-wedding
VITE_ADMIN_PASSCODE=@123@123#Ye
```

- Guest: `/`
- Admin: `/admin`

## Free backend hosting (Render)

Infra is defined in `render.yaml` (Docker API + free Postgres).

1. Push this repo to GitHub.
2. Go to <https://dashboard.render.com/blueprints> → **New Blueprint Instance**.
3. Connect the repo and set `Admin__Passcode`.
4. After deploy, copy the service URL (e.g. `https://wedding-api.onrender.com`).
5. Set Vercel `VITE_API_URL` to that URL and redeploy the frontend.

Details: [backend/README.md](backend/README.md)

## API

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/api/health` | public |
| GET | `/api/weddings/{id}` | public |
| POST | `/api/weddings/{id}/rsvps` | public |
| PUT | `/api/weddings/{id}/settings` | `X-Admin-Passcode` |
| PUT | `/api/weddings/{id}/photos` | `X-Admin-Passcode` |
| DELETE | `/api/weddings/{id}/photos/{photoId}` | `X-Admin-Passcode` |
| DELETE | `/api/weddings/{id}/rsvps/{rsvpId}` | `X-Admin-Passcode` |
