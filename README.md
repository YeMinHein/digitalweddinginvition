# Firebase Wedding Invitation

React wedding invitation with Firebase Anonymous Auth and **Realtime Database**
for RSVPs, invitation settings, and gallery image URLs (no Firebase Storage).

## Set up Firebase

1. Create a Firebase project at <https://console.firebase.google.com/>.
2. Add a Web app to the project.
3. In **Authentication > Sign-in method**, enable **Anonymous**.
4. Create a **Realtime Database** (pick a region, e.g. `asia-southeast1`).
5. Copy `.env.example` to `.env` and set:
   - Web app config values
   - `VITE_FIREBASE_DATABASE_URL` (example:
     `https://ye-theingi-wedding-default-rtdb.asia-southeast1.firebasedatabase.app`)
6. In **Authentication > Settings > Authorized domains**, add your Vercel
   domain (e.g. `yeandtheingiweddininvitation.vercel.app`).
7. Deploy database rules:

   ```sh
   npm run firebase:login
   npm run firebase:deploy-rules
   ```

   Or paste `database.rules.json` into the Realtime Database **Rules** tab and
   publish.

## Run locally

```sh
npm install
npm run dev
```

## User and admin links

- Guest invitation: `https://your-domain.com/`
- Admin dashboard: `https://your-domain.com/admin`

Photos are **HTTPS image URLs only** (no file uploads). Prefer direct image
hosts such as `https://lh3.googleusercontent.com/...`.

## Data shape

```text
weddings/{VITE_WEDDING_ID}/
  details/...
  themeKey
  rsvps/{rsvpId}/ { name, attending, guests, phone, message, createdAt }
  photos/{photoId}/ { url, caption, order, createdAt, createdBy }
```

## Security note

The app uses Anonymous Authentication. The admin passcode only protects the
admin UI in the browser. For stronger admin security, use a trusted backend or
Firebase custom claims.
