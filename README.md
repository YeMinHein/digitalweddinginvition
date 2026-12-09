# Firebase Wedding Invitation

React wedding invitation with real-time Firestore RSVPs, saved invitation
settings, a photo gallery, Firebase Storage uploads, and Firestore photo URLs.

## Set up Firebase

1. Create a Firebase project at <https://console.firebase.google.com/>.
2. Add a Web app to the project.
3. In **Authentication > Sign-in method**, enable **Google** and choose a
   project support email.
4. Create a **Cloud Firestore** database.
5. Create a **Firebase Storage** bucket.
6. Copy `.env.example` to `.env` and add the Web app configuration values.
7. Install and sign in to the Firebase CLI, then deploy the included rules:

   ```sh
   npm install -g firebase-tools
   firebase login
   firebase use --add
   firebase deploy --only firestore:rules,storage
   ```

## Run locally

```sh
npm install
npm run dev
```

## User and admin links

- Guest invitation: `https://your-domain.com/`
- Admin dashboard: `https://your-domain.com/admin`

The guest page does not show an admin link. After the admin passcode is
accepted, the Customize button and data-management controls become available.
Firebase Hosting uses the included rewrite rule so `/admin` loads the React
application directly.

## Photo data

Gallery documents are stored at:

```text
weddings/{VITE_WEDDING_ID}/photos/{photoId}
```

Each document contains `url`, `caption`, `storagePath`, `createdAt`, and
`createdBy`. A selected local image is uploaded to Firebase Storage first; the
resulting Firebase download URL is then saved as `url` in Firestore. A pasted
direct HTTPS image URL is saved directly.

Google Photos sharing pages such as `photos.app.goo.gl/...` are web pages, not
image URLs, so browsers cannot use them in an `<img>` element. Upload the
downloaded file through the customizer, or use a direct
`https://lh3.googleusercontent.com/...` image URL.

## Security note

The included Firestore and Storage rules restrict invitation changes, photo
management, and RSVP deletion to the verified Google account configured as the
admin. Guests signed in with Google can only create RSVPs. The admin passcode is
an additional UI check, not a replacement for Firebase rules.
# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
