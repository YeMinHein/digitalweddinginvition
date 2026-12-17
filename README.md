# Wedding Invitation (React + ASP.NET Core 10)

Guest invitation frontend with an ASP.NET Core 10 Web API backend (SQLite).
Photos are HTTPS / Google Drive share URLs only — no file storage.

## Backend (`backend/`)

```sh
npm run api
```

API listens on `http://localhost:5026`.

### Endpoints

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/api/weddings/{id}` | public |
| POST | `/api/weddings/{id}/rsvps` | public |
| PUT | `/api/weddings/{id}/settings` | `X-Admin-Passcode` |
| PUT | `/api/weddings/{id}/photos` | `X-Admin-Passcode` |
| DELETE | `/api/weddings/{id}/photos/{photoId}` | `X-Admin-Passcode` |
| DELETE | `/api/weddings/{id}/rsvps/{rsvpId}` | `X-Admin-Passcode` |

Admin passcode is set in `backend/appsettings.json` → `Admin:Passcode`.

## Frontend

```sh
cp .env.example .env
npm install
npm run dev
```

`.env` needs:

```env
VITE_API_URL=http://localhost:5026
VITE_WEDDING_ID=ye-theingi-wedding
VITE_ADMIN_PASSCODE=@123@123#Ye
```

- Guest: `/`
- Admin: `/admin`

## Google Drive photos

Paste Drive file share links (`/file/d/FILE_ID/view`). Files must be
**Anyone with the link**. The UI converts them for `<img>` display.
