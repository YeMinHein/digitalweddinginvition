import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Heart,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Save,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
  UserX,
  X,
} from "lucide-react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";
import { auth, db, isFirebaseConfigured, storage, weddingId } from "./firebase";

const THEMES = {
  gold: {
    name: "Royal Gold",
    swatch: "bg-amber-600",
    page: "bg-[#faf7f2]",
    card: "bg-white border-amber-200/80",
    primary: "bg-amber-700 hover:bg-amber-800 text-white",
    accent: "text-amber-900",
    sub: "text-amber-700",
    badge: "bg-amber-100 text-amber-900 border-amber-200",
    gradient: "from-amber-950 via-amber-900 to-yellow-900",
    soft: "bg-amber-50/70",
    ring: "focus:ring-amber-500/30 focus:border-amber-500",
  },
  rose: {
    name: "Romantic Rose",
    swatch: "bg-rose-600",
    page: "bg-[#fff8f9]",
    card: "bg-white border-rose-200/80",
    primary: "bg-rose-700 hover:bg-rose-800 text-white",
    accent: "text-rose-900",
    sub: "text-rose-700",
    badge: "bg-rose-100 text-rose-900 border-rose-200",
    gradient: "from-rose-950 via-rose-900 to-pink-900",
    soft: "bg-rose-50/70",
    ring: "focus:ring-rose-500/30 focus:border-rose-500",
  },
  sage: {
    name: "Modern Sage",
    swatch: "bg-emerald-700",
    page: "bg-[#f4f8f5]",
    card: "bg-white border-emerald-200/80",
    primary: "bg-emerald-800 hover:bg-emerald-900 text-white",
    accent: "text-emerald-950",
    sub: "text-emerald-700",
    badge: "bg-emerald-100 text-emerald-900 border-emerald-200",
    gradient: "from-emerald-950 via-emerald-900 to-teal-900",
    soft: "bg-emerald-50/70",
    ring: "focus:ring-emerald-600/30 focus:border-emerald-600",
  },
};

const DEFAULT_DETAILS = {
  groomEn: "Ye Min Hein",
  brideEn: "Theingi Tun",
  groomMm: "မောင်ရဲမင်းဟိန်း",
  brideMm: "မသိင်္ဂီထွန်း",
  parentsNote: "နှစ်ဖက်သော မိဘများ၏ သဘောတူခွင့်ပြုချက်ဖြင့်",
  weddingDate: "2027-02-14T09:00",
  displayDateEn: "Sunday, February 14, 2027",
  displayDateMm: "၁၃၈၈ ခုနှစ်၊ တပို့တွဲလဆန်း (၈) ရက်၊ တနင်္ဂနွေနေ့",
  ceremonyTime: "09:00 AM – 11:30 AM",
  venueName: "Lotte Hotel Yangon (Crystal Ballroom)",
  venueAddress: "No. 82, Sin Phyu Shin Avenue, Pyay Road, Yangon",
  mapUrl: "https://maps.google.com/?q=Lotte+Hotel+Yangon",
  dressCode: "Pastel Gold, Ivory, or Traditional Myanmar Attire",
  heroImage:
    "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=85",
};

const DEFAULT_PHOTOS = [
  [
    "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80",
    "A timeless beginning together",
  ],
  [
    "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=900&q=80",
    "Golden hour vows & laughter",
  ],
  [
    "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=900&q=80",
    "Hand in hand, forevermore",
  ],
  [
    "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=900&q=80",
    "Celebrating love in bloom",
  ],
  [
    "https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=900&q=80",
    "Promise of a lifetime",
  ],
  [
    "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=900&q=80",
    "Our favorite chapter begins",
  ],
].map(([url, caption], index) => ({ id: `default-${index}`, url, caption }));

const ADMIN_PASSCODE = import.meta.env.VITE_ADMIN_PASSCODE || "2027";
const ADMIN_EMAIL = (
  import.meta.env.VITE_ADMIN_EMAIL || "yeminhein.office@gmail.com"
)
  .trim()
  .toLowerCase();
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

function isAdminRoute() {
  return window.location.pathname.replace(/\/+$/, "") === "/admin";
}

function timestampMs(value) {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function relativeTime(value) {
  const difference = Math.max(0, Date.now() - timestampMs(value));
  if (difference < 60_000) return "Just now";
  if (difference < 3_600_000) return `${Math.floor(difference / 60_000)}m ago`;
  if (difference < 86_400_000)
    return `${Math.floor(difference / 3_600_000)}h ago`;
  return new Date(timestampMs(value)).toLocaleDateString();
}

function csvCell(value) {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

function validateImageUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return "Use an HTTPS image URL.";
    if (
      url.hostname === "photos.app.goo.gl" ||
      url.hostname === "photos.google.com"
    ) {
      return "Google Photos sharing pages cannot be embedded. Upload the photo file, or use an lh3.googleusercontent.com direct image URL.";
    }
    return "";
  } catch {
    return "Enter a valid image URL.";
  }
}

function Modal({ children, onClose, wide = false }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">
      <div
        className={`max-h-[92vh] w-full overflow-y-auto rounded-3xl bg-white shadow-2xl ${wide ? "max-w-4xl" : "max-w-lg"}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="sticky top-3 z-10 float-right mr-3 rounded-full bg-white/90 p-2 text-stone-600 shadow hover:bg-stone-100"
        >
          <X className="h-5 w-5" />
        </button>
        {children}
      </div>
    </div>
  );
}

function AdminDashboard({
  isAdmin,
  firebaseUser,
  wishes,
  photos,
  onAdminChange,
  onGoogleSignIn,
  onGoogleSignOut,
  onClose,
  onCustomize,
  onDeleteRsvp,
  onDeletePhoto,
}) {
  const [passcode, setPasscode] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return wishes.filter((item) => {
      const matchesStatus = status === "all" || item.attending === status;
      return (
        matchesStatus &&
        (!q ||
          item.name?.toLowerCase().includes(q) ||
          item.message?.toLowerCase().includes(q))
      );
    });
  }, [query, status, wishes]);

  const stats = useMemo(
    () => ({
      guests: wishes.reduce(
        (sum, item) =>
          item.attending === "yes" ? sum + Number(item.guests || 0) : sum,
        0,
      ),
      responses: wishes.length,
      declined: wishes.filter((item) => item.attending === "no").length,
    }),
    [wishes],
  );

  const exportCsv = () => {
    const headings = [
      "Guest Name",
      "Phone",
      "Attendance",
      "Guest Count",
      "Wedding Wish",
      "Submitted At",
    ];
    const rows = filtered.map((item) =>
      [
        item.name,
        item.phone || "",
        item.attending === "yes" ? "Attending" : "Declined",
        item.attending === "yes" ? item.guests : 0,
        item.message,
        item.createdAt
          ? new Date(timestampMs(item.createdAt)).toLocaleString()
          : "",
      ]
        .map(csvCell)
        .join(","),
    );
    const blob = new Blob(
      [`\uFEFF${[headings.join(","), ...rows].join("\r\n")}`],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `wedding-rsvps-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal onClose={onClose} wide>
      <div className="border-b border-stone-200 bg-stone-50 px-6 py-5">
        <h2 className="flex items-center gap-2 font-semibold text-stone-900">
          <Lock className="h-4 w-4" /> Host Admin Dashboard
        </h2>
        <p className="mt-1 text-xs text-stone-500">
          Manage RSVPs, photos, and guest exports
        </p>
      </div>
      {!isAdmin ? (
        <form
          className="mx-auto max-w-xs space-y-4 p-8 text-center"
          onSubmit={(event) => {
            event.preventDefault();
            if (!firebaseUser) {
              setError("Sign in with Google before unlocking the dashboard.");
            } else if (firebaseUser.email?.toLowerCase() !== ADMIN_EMAIL) {
              setError(`Admin access is restricted to ${ADMIN_EMAIL}.`);
            } else if (passcode === ADMIN_PASSCODE) {
              onAdminChange(true);
              setPasscode("");
              setError("");
            } else setError("Incorrect passcode.");
          }}
        >
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-stone-100">
            <Lock className="h-6 w-6" />
          </div>
          <h3 className="font-semibold">Enter admin passcode</h3>
          {!firebaseUser ? (
            <button
              type="button"
              onClick={() =>
                onGoogleSignIn().catch(() =>
                  setError("Google sign-in failed. Check Firebase settings."),
                )
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white py-3 text-sm font-semibold text-stone-800 hover:bg-stone-50"
            >
              <span className="grid h-5 w-5 place-items-center rounded-full bg-white font-bold text-blue-600 shadow">
                G
              </span>
              Continue with Google
            </button>
          ) : (
            <div className="rounded-xl bg-emerald-50 p-2.5 text-xs text-emerald-800">
              <span>
                Signed in as <strong>{firebaseUser.email}</strong>
              </span>
              {firebaseUser.email?.toLowerCase() !== ADMIN_EMAIL && (
                <button
                  type="button"
                  onClick={onGoogleSignOut}
                  className="mt-1 block w-full font-semibold underline"
                >
                  Sign out and use {ADMIN_EMAIL}
                </button>
              )}
            </div>
          )}
          {error && (
            <p className="rounded-xl bg-red-50 p-2 text-xs text-red-700">
              {error}
            </p>
          )}
          <input
            type="password"
            inputMode="numeric"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
            disabled={!firebaseUser}
            className="w-full rounded-xl border border-stone-300 px-4 py-3 text-center tracking-[.35em] outline-none focus:ring-2 focus:ring-stone-800"
            autoFocus
          />
          <button className="w-full rounded-xl bg-stone-900 py-3 text-sm font-semibold text-white">
            Unlock dashboard
          </button>
        </form>
      ) : (
        <div className="space-y-6 p-5 sm:p-6">
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCustomize}
              className="flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <Settings className="h-3.5 w-3.5" />
              Customize invitation
            </button>
            <button
              type="button"
              onClick={() => onAdminChange(false)}
              className="flex items-center gap-1 rounded-xl px-3 py-2 text-xs text-stone-500 hover:bg-stone-100"
            >
              <LogOut className="h-3.5 w-3.5" /> Lock
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              [
                UserCheck,
                "Confirmed guests",
                stats.guests,
                "border-emerald-200 bg-emerald-50",
                "text-emerald-700",
              ],
              [
                Users,
                "Total responses",
                stats.responses,
                "border-stone-200 bg-stone-50",
                "text-stone-700",
              ],
              [
                UserX,
                "Declined",
                stats.declined,
                "border-rose-200 bg-rose-50",
                "text-rose-700",
              ],
            ].map(([Icon, label, value, cardClass, textClass]) => (
              <div
                key={label}
                className={`rounded-2xl border p-4 ${cardClass}`}
              >
                <p
                  className={`flex items-center gap-1.5 text-xs font-semibold ${textClass}`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </p>
                <p className="mt-1 text-2xl font-bold text-stone-900">
                  {value}
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name or wish..."
                className="w-full rounded-xl border border-stone-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-stone-700"
              />
            </div>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-xl border border-stone-200 px-3 text-sm"
            >
              <option value="all">All responses</option>
              <option value="yes">Attending</option>
              <option value="no">Declined</option>
            </select>
            <button
              type="button"
              onClick={exportCsv}
              disabled={!filtered.length}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-stone-200">
            <table className="w-full min-w-[650px] text-left text-xs">
              <thead className="bg-stone-50 text-stone-600">
                <tr>
                  {["Guest", "Status", "Pax", "Wedding wish", ""].map(
                    (head) => (
                      <th key={head} className="px-4 py-3">
                        {head}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-semibold">{item.name}</td>
                    <td className="px-4 py-3">
                      {item.attending === "yes" ? "Attending" : "Declined"}
                    </td>
                    <td className="px-4 py-3">
                      {item.attending === "yes" ? item.guests : 0}
                    </td>
                    <td className="max-w-64 truncate px-4 py-3 text-stone-600">
                      {item.message}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteRsvp(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-stone-400">
                      No matching RSVPs.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-semibold text-stone-800">
              Uploaded gallery photos
            </h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {photos
                .filter((photo) => !photo.id.startsWith("default-"))
                .map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative aspect-square overflow-hidden rounded-xl bg-stone-100"
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || "Gallery"}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onDeletePhoto(photo)}
                      aria-label="Delete photo"
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-1.5 text-white opacity-0 transition group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Customizer({
  details,
  photos,
  themeKey,
  onTheme,
  onDetails,
  onSave,
  onAddPhoto,
  onUploadHero,
  onSavePhotos,
  onClose,
  saving,
}) {
  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [galleryDraft, setGalleryDraft] = useState(() =>
    photos.map((photo) => ({ ...photo })),
  );

  const addUrl = async () => {
    const validationError = validateImageUrl(imageUrl.trim());
    if (validationError) return setPhotoError(validationError);
    setPhotoError("");
    setGalleryDraft((current) => [
      ...current,
      {
        id: `draft-${Date.now()}`,
        url: imageUrl.trim(),
        caption: caption.trim() || "Wedding memory",
        storagePath: "",
      },
    ]);
    setImageUrl("");
    setCaption("");
  };

  const uploadFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return setPhotoError("Choose an image file.");
    if (file.size > 10 * 1024 * 1024)
      return setPhotoError("Image must be 10 MB or smaller.");
    setUploading(true);
    setPhotoError("");
    try {
      const uploadedPhoto = await onAddPhoto({
        file,
        caption: caption.trim(),
      });
      setGalleryDraft((current) => [...current, uploadedPhoto]);
      setCaption("");
      event.target.value = "";
    } catch (error) {
      setPhotoError(error.message);
    } finally {
      setUploading(false);
    }
  };

  const uploadHeroFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return setPhotoError("Choose an image file.");
    if (file.size > 10 * 1024 * 1024)
      return setPhotoError("Image must be 10 MB or smaller.");
    setUploading(true);
    setPhotoError("");
    try {
      const url = await onUploadHero(file);
      onDetails({ ...details, heroImage: url });
      event.target.value = "";
    } catch (error) {
      setPhotoError(error.message);
    } finally {
      setUploading(false);
    }
  };

  const saveGallery = async () => {
    const cleanPhotos = galleryDraft
      .map((photo) => ({
        ...photo,
        url: photo.url.trim(),
        caption: photo.caption.trim() || "Wedding memory",
      }))
      .filter((photo) => photo.url);

    if (!cleanPhotos.length) {
      setPhotoError("Keep at least one gallery photo.");
      return;
    }

    const invalidPhoto = cleanPhotos.find((photo) => validateImageUrl(photo.url));
    if (invalidPhoto) {
      setPhotoError(validateImageUrl(invalidPhoto.url));
      return;
    }

    setUploading(true);
    setPhotoError("");
    try {
      await onSavePhotos(cleanPhotos);
    } catch (error) {
      setPhotoError(error.message);
    } finally {
      setUploading(false);
    }
  };

  const fields = [
    ["groomEn", "Groom (English)"],
    ["brideEn", "Bride (English)"],
    ["groomMm", "Groom (Myanmar)"],
    ["brideMm", "Bride (Myanmar)"],
    ["parentsNote", "Parents / blessing note"],
    ["displayDateEn", "Display date (English)"],
    ["displayDateMm", "Display date (Myanmar)"],
    ["ceremonyTime", "Ceremony time"],
    ["venueName", "Venue name"],
    ["venueAddress", "Venue address"],
    ["mapUrl", "Google Maps URL"],
    ["dressCode", "Dress code"],
    ["heroImage", "Hero image URL"],
  ];

  return (
    <Modal onClose={onClose}>
      <div className="border-b border-stone-200 px-6 py-5">
        <h2 className="font-semibold text-stone-900">Customize invitation</h2>
        <p className="mt-1 text-xs text-stone-500">
          Changes are saved to Firebase and appear for every guest.
        </p>
      </div>
      <div className="space-y-5 p-6">
        <div>
          <label className="mb-2 block text-xs font-semibold text-stone-700">
            Color theme
          </label>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(THEMES).map(([key, theme]) => (
              <button
                key={key}
                type="button"
                onClick={() => onTheme(key)}
                className={`rounded-xl border p-2.5 text-xs font-semibold ${themeKey === key ? "border-stone-900 bg-stone-900 text-white" : "border-stone-200"}`}
              >
                <span
                  className={`mx-auto mb-1 block h-4 w-4 rounded-full ${theme.swatch}`}
                />
                {theme.name}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map(([name, label]) => (
            <label
              key={name}
              className={
                [
                  "parentsNote",
                  "displayDateMm",
                  "venueAddress",
                  "heroImage",
                ].includes(name)
                  ? "sm:col-span-2"
                  : ""
              }
            >
              <span className="mb-1 block text-xs font-medium text-stone-600">
                {label}
              </span>
              {["parentsNote", "displayDateMm", "venueAddress"].includes(
                name,
              ) ? (
                <textarea
                  rows="2"
                  value={details[name]}
                  onChange={(event) =>
                    onDetails({ ...details, [name]: event.target.value })
                  }
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-stone-700"
                />
              ) : (
                <input
                  value={details[name]}
                  onChange={(event) =>
                    onDetails({ ...details, [name]: event.target.value })
                  }
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-stone-700"
                />
              )}
            </label>
          ))}
          <label className="sm:col-span-2">
            <span className="mb-1 block text-xs font-medium text-stone-600">
              Countdown date and time
            </span>
            <input
              type="datetime-local"
              value={details.weddingDate.slice(0, 16)}
              onChange={(event) =>
                onDetails({ ...details, weddingDate: event.target.value })
              }
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
            />
          </label>
          <label className="sm:col-span-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 px-4 py-3 text-xs font-semibold text-stone-600 hover:bg-stone-50">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
            Upload hero image from device
            <input
              type="file"
              accept="image/*"
              onChange={uploadHeroFile}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}{" "}
          Save invitation
        </button>
        <div className="border-t border-stone-200 pt-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <ImagePlus className="h-4 w-4" /> Add gallery photo
          </h3>
          <p className="mt-1 text-xs text-stone-500">
            Add a file or direct HTTPS URL, then use “Save all gallery URLs”.
          </p>
          <input
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            placeholder="Photo caption (optional)"
            className="mt-3 w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
          />
          <div className="mt-2 flex gap-2">
            <input
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="https://lh3.googleusercontent.com/..."
              className="min-w-0 flex-1 rounded-xl border border-stone-200 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={addUrl}
              disabled={uploading || !imageUrl.trim()}
              className="rounded-xl bg-stone-800 px-3 text-xs font-semibold text-white disabled:opacity-50"
            >
              Add URL
            </button>
          </div>
          <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 px-4 py-3 text-xs font-semibold text-stone-600 hover:bg-stone-50">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Choose local photo to upload
            <input
              type="file"
              accept="image/*"
              onChange={uploadFile}
              disabled={uploading}
              className="hidden"
            />
          </label>
          <div className="mt-5 border-t border-stone-200 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">
                  Gallery URLs in Firestore
                </h3>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  Edit starter photos, captions, order, or remove a photo.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setGalleryDraft([
                    ...galleryDraft,
                    {
                      id: `draft-${Date.now()}`,
                      url: "",
                      caption: "",
                      storagePath: "",
                    },
                  ])
                }
                className="shrink-0 rounded-lg bg-stone-100 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700"
              >
                + Add row
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {galleryDraft.map((photo, index) => (
                <div
                  key={photo.id || index}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-3"
                >
                  <div className="flex gap-2">
                    {photo.url && (
                      <img
                        src={photo.url}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-2">
                      <input
                        value={photo.url}
                        onChange={(event) =>
                          setGalleryDraft((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, url: event.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="Direct HTTPS photo URL"
                        className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs"
                      />
                      <input
                        value={photo.caption || ""}
                        onChange={(event) =>
                          setGalleryDraft((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, caption: event.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="Caption"
                        className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryDraft((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                      aria-label="Remove photo row"
                      className="self-start rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={saveGallery}
              disabled={uploading}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save all gallery URLs
            </button>
          </div>
          {photoError && (
            <p className="mt-2 rounded-xl bg-red-50 p-2 text-xs text-red-700">
              {photoError}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [opened, setOpened] = useState(() => isAdminRoute());
  const [showAdmin, setShowAdmin] = useState(() => isAdminRoute());
  const [isAdmin, setIsAdmin] = useState(false);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [themeKey, setThemeKey] = useState("gold");
  const [details, setDetails] = useState(DEFAULT_DETAILS);
  const [photos, setPhotos] = useState(DEFAULT_PHOTOS);
  const [wishes, setWishes] = useState([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [showPetals, setShowPetals] = useState(false);
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [form, setForm] = useState({
    name: "",
    phone: "",
    attending: "yes",
    guests: 1,
    message: "",
  });

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const cleanups = [
      onSnapshot(
        doc(db, "weddings", weddingId),
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            setDetails({ ...DEFAULT_DETAILS, ...(data.details || {}) });
            setThemeKey(data.themeKey || "gold");
          }
        },
        (error) => setMessage(error.message),
      ),
      onSnapshot(
        collection(db, "weddings", weddingId, "rsvps"),
        (snapshot) => {
          const next = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }));
          next.sort(
            (a, b) => timestampMs(b.createdAt) - timestampMs(a.createdAt),
          );
          setWishes(next);
          setLoading(false);
        },
        (error) => {
          setMessage(`Cannot load RSVPs: ${error.message}`);
          setLoading(false);
        },
      ),
      onSnapshot(
        collection(db, "weddings", weddingId, "photos"),
        (snapshot) => {
          const uploaded = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }));
          uploaded.sort(
            (a, b) =>
              (a.order ?? timestampMs(a.createdAt)) -
              (b.order ?? timestampMs(b.createdAt)),
          );
          setPhotos(uploaded.length ? uploaded : DEFAULT_PHOTOS);
        },
        (error) => setMessage(`Cannot load photos: ${error.message}`),
      ),
    ];
    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  useEffect(() => {
    const calculate = () => {
      const difference = new Date(details.weddingDate).getTime() - Date.now();
      if (!Number.isFinite(difference) || difference <= 0)
        return setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      setTimeLeft({
        days: Math.floor(difference / 86_400_000),
        hours: Math.floor(difference / 3_600_000) % 24,
        minutes: Math.floor(difference / 60_000) % 60,
        seconds: Math.floor(difference / 1000) % 60,
      });
    };
    calculate();
    const interval = window.setInterval(calculate, 1000);
    return () => window.clearInterval(interval);
  }, [details.weddingDate]);

  useEffect(() => {
    const syncRoute = () => {
      if (isAdminRoute()) {
        setOpened(true);
        setShowAdmin(true);
      } else {
        setShowAdmin(false);
        setShowCustomizer(false);
        setIsAdmin(false);
      }
    };
    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, []);

  const closeAdmin = () => {
    setShowAdmin(false);
    if (isAdminRoute()) {
      window.history.pushState(null, "", "/");
      setIsAdmin(false);
      setShowCustomizer(false);
    }
  };

  const googleSignIn = async () => {
    if (!isFirebaseConfigured) {
      setMessage("Add your Firebase values to .env before signing in.");
      throw new Error("Firebase is not configured.");
    }
    try {
      const result = await signInWithPopup(auth, googleProvider);
      setMessage(`Signed in as ${result.user.email}.`);
      return result.user;
    } catch (error) {
      console.error("Google sign-in failed:", error);
      setMessage(
        `Google sign-in failed${error.code ? ` (${error.code})` : ""}. Enable the Google provider in Firebase Authentication.`,
      );
      throw error;
    }
  };

  const googleSignOut = async () => {
    if (!auth) return;
    await signOut(auth);
    setIsAdmin(false);
    setShowCustomizer(false);
    setMessage("Signed out.");
  };

  const requireFirebase = () => {
    if (!isFirebaseConfigured) {
      setMessage("Add your Firebase values to .env before saving data.");
      return false;
    }
    if (!user) {
      setMessage("Sign in with Google before saving data.");
      return false;
    }
    return true;
  };

  const changeAdminAccess = (nextIsAdmin) => {
    setIsAdmin(nextIsAdmin);
    if (!nextIsAdmin) setShowCustomizer(false);
  };

  const requireAdmin = () => {
    if (
      !isAdmin ||
      !user?.email ||
      user.email.toLowerCase() !== ADMIN_EMAIL
    ) {
      setMessage("Admin access is required for this action.");
      setShowCustomizer(false);
      return false;
    }
    return requireFirebase();
  };

  const saveSettings = async () => {
    if (!requireAdmin()) return;
    setSaving(true);
    setMessage("");
    try {
      await setDoc(
        doc(db, "weddings", weddingId),
        {
          details,
          themeKey,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        },
        { merge: true },
      );
      setMessage("Invitation settings saved.");
      setShowCustomizer(false);
    } catch (error) {
      setMessage(`Save failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const addPhoto = async ({ file, url, caption }) => {
    if (!requireAdmin()) throw new Error("Admin access is required.");
    let downloadUrl = url;
    let storagePath = "";
    if (file) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      storagePath = `weddings/${weddingId}/gallery/${user.uid}/${Date.now()}-${safeName}`;
      const fileRef = ref(storage, storagePath);
      await uploadBytes(fileRef, file, { contentType: file.type });
      downloadUrl = await getDownloadURL(fileRef);
    }
    return {
      id: `draft-${Date.now()}`,
      url: downloadUrl,
      caption: caption || "Wedding memory",
      storagePath,
    };
  };

  const uploadHeroPhoto = async (file) => {
    if (!requireAdmin()) throw new Error("Admin access is required.");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const storagePath = `weddings/${weddingId}/hero/${user.uid}/${Date.now()}-${safeName}`;
    const fileRef = ref(storage, storagePath);
    await uploadBytes(fileRef, file, { contentType: file.type });
    return getDownloadURL(fileRef);
  };

  const saveGalleryPhotos = async (nextPhotos) => {
    if (!requireAdmin()) throw new Error("Admin access is required.");

    const galleryRef = collection(db, "weddings", weddingId, "photos");
    const batch = writeBatch(db);
    const savedPhotos = photos.filter(
      (photo) => !photo.id.startsWith("default-"),
    );

    savedPhotos.forEach((photo) => {
      batch.delete(doc(galleryRef, photo.id));
    });

    nextPhotos.forEach((photo, index) => {
      batch.set(doc(galleryRef), {
        url: photo.url,
        caption: photo.caption || "Wedding memory",
        storagePath: photo.storagePath || "",
        order: index,
        createdAt: serverTimestamp(),
        createdBy: user.uid,
      });
    });

    await batch.commit();

    const retainedStoragePaths = new Set(
      nextPhotos.map((photo) => photo.storagePath).filter(Boolean),
    );
    const removedUploads = savedPhotos.filter(
      (photo) =>
        photo.storagePath && !retainedStoragePaths.has(photo.storagePath),
    );
    await Promise.allSettled(
      removedUploads.map((photo) =>
        deleteObject(ref(storage, photo.storagePath)),
      ),
    );
    setMessage("Gallery photo URLs saved to Firestore.");
  };

  const deletePhoto = async (photo) => {
    if (!requireAdmin() || photo.id.startsWith("default-")) return;
    await deleteDoc(doc(db, "weddings", weddingId, "photos", photo.id));
    if (photo.storagePath) {
      try {
        await deleteObject(ref(storage, photo.storagePath));
      } catch (error) {
        console.warn(
          "Photo metadata deleted, but Storage cleanup failed:",
          error,
        );
      }
    }
  };

  const submitRsvp = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !requireFirebase() || saving) return;
    setSaving(true);
    setMessage("");
    try {
      await addDoc(collection(db, "weddings", weddingId, "rsvps"), {
        name: form.name.trim(),
        attending: form.attending,
        guests: form.attending === "yes" ? Number(form.guests) : 0,
        phone: form.phone.trim(),
        message:
          form.message.trim() ||
          "မင်္ဂလာဦးဆုမွန်ကောင်း တောင်းအပ်ပါသည်။ Congratulations!",
        createdAt: serverTimestamp(),
        createdBy: user.uid,
      });
      setForm({
        name: "",
        phone: "",
        attending: "yes",
        guests: 1,
        message: "",
      });
      setSubmitted(true);
      window.setTimeout(() => setSubmitted(false), 4500);
    } catch (error) {
      setMessage(`RSVP failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const deleteRsvp = async (id) => {
    if (!requireAdmin()) return;
    try {
      await deleteDoc(doc(db, "weddings", weddingId, "rsvps", id));
    } catch (error) {
      setMessage(`Delete failed: ${error.message}`);
    }
  };

  const totalGuests = wishes.reduce(
    (sum, wish) =>
      wish.attending === "yes" ? sum + Number(wish.guests || 0) : sum,
    0,
  );

  if (!opened) {
    return (
      <div
        data-theme={themeKey}
        className="wedding-app flex min-h-screen items-center justify-center p-4"
      >
        <div className="invitation-shell theme-border relative w-full max-w-[460px] overflow-hidden rounded-3xl border p-8 text-center shadow-2xl sm:p-10">
          <svg
            className="theme-primary-text pointer-events-none absolute left-3 top-3 h-16 w-16 opacity-45"
            viewBox="0 0 100 100"
            fill="none"
          >
            <path
              d="M6 94V26C6 15 15 6 26 6H94"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M14 76V28C14 20 20 14 28 14H76"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <path
              d="M22 44C22 30 30 22 44 22C35 28 30 35 28 46C26 39 24 41 22 44Z"
              fill="currentColor"
            />
          </svg>
          <svg
            className="theme-primary-text pointer-events-none absolute right-3 top-3 h-16 w-16 rotate-90 opacity-45"
            viewBox="0 0 100 100"
            fill="none"
          >
            <path
              d="M6 94V26C6 15 15 6 26 6H94"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M14 76V28C14 20 20 14 28 14H76"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <path
              d="M22 44C22 30 30 22 44 22C35 28 30 35 28 46C26 39 24 41 22 44Z"
              fill="currentColor"
            />
          </svg>
          <p className="theme-primary-dark-text mt-2 font-serif text-xs font-semibold uppercase tracking-[.25em]">
            Wedding Invitation
          </p>
          <h1 className="theme-primary-dark-text mt-1 text-2xl font-bold">
            မင်္ဂလာဖိတ်စာ
          </h1>
          <div className="theme-soft-bg theme-border relative mx-auto my-6 flex h-28 w-28 items-center justify-center rounded-full border-2 shadow-inner">
            <div className="theme-border absolute inset-1.5 rounded-full border border-dashed" />
            <span className="theme-primary-dark-text font-serif text-4xl font-bold italic">
              {details.groomEn.charAt(0)} &amp; {details.brideEn.charAt(0)}
            </span>
          </div>
          <p className="text-xl font-bold leading-relaxed">
            {details.groomMm} နှင့် {details.brideMm}
          </p>
          <p className="theme-primary-dark-text mt-1 font-serif text-3xl font-semibold italic">
            {details.groomEn} &amp; {details.brideEn}
          </p>
          <div className="my-5 flex items-center justify-center gap-3">
            <span className="h-px w-12 bg-current opacity-25" />
            <Sparkles className="theme-primary-text h-4 w-4" />
            <span className="h-px w-12 bg-current opacity-25" />
          </div>
          <p className="theme-muted-text text-sm font-medium">
            {details.displayDateMm}
          </p>
          <p className="theme-muted-text mt-1 font-serif text-base italic">
            {details.displayDateEn} • Yangon
          </p>
          <div className="mt-8 flex flex-col items-center">
            <div className="relative flex items-center justify-center">
              <span className="seal-ring pointer-events-none absolute h-24 w-24 rounded-full" />
              <button
                type="button"
                onClick={() => {
                  setOpened(true);
                  setShowPetals(true);
                  window.setTimeout(() => setShowPetals(false), 5500);
                }}
                className="wax-seal relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full text-white focus:outline-none focus:ring-4 focus:ring-amber-300"
                aria-label="Open wedding invitation"
              >
                <Heart className="mb-1 h-6 w-6" />
                <span className="text-[11px] font-semibold">
                  ဖိတ်စာဖွင့်ရန်
                </span>
              </button>
            </div>
            <span className="theme-primary-dark-text mt-3 text-xs font-semibold uppercase tracking-wider">
              Tap seal to open invitation
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-theme={themeKey} className="wedding-app">
      {showPetals &&
        Array.from({ length: 28 }, (_, index) => {
          const size = 8 + (index % 6) * 2;
          const colors = ["#d4af37", "#f3e5ab", "#c59b27", "#e8c568"];
          return (
            <span
              key={index}
              className="petal"
              style={{
                left: `${(index * 37) % 100}vw`,
                width: size,
                height: size * 1.3,
                backgroundColor: colors[index % colors.length],
                borderRadius: "60% 0 60% 0",
                animationDuration: `${2.8 + (index % 5) * 0.45}s`,
                animationDelay: `${(index % 8) * 0.1}s`,
              }}
            />
          );
        })}
      {!isFirebaseConfigured && (
        <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Demo mode: copy <code>.env.example</code> to <code>.env</code> and add
          Firebase configuration to enable saving.
        </div>
      )}
      {isAdmin && (
        <button
          type="button"
          onClick={() => setShowCustomizer(true)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-stone-900 px-4 py-3 text-xs font-semibold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-stone-800 sm:text-sm"
        >
          <Settings className="h-4 w-4 text-amber-400" />
          Customize
        </button>
      )}
      <main className="invitation-shell relative mx-auto min-h-screen max-w-[480px] overflow-hidden pb-20">
        <div className="h-1.5 w-full bg-[linear-gradient(90deg,var(--primary-light),var(--primary),var(--primary-light))]" />
        {message && (
          <div
            className={`m-4 flex items-center gap-2 rounded-2xl border p-3 text-xs ${message.includes("saved") ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}
          >
            {message.includes("saved") ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {message}
            <button
              type="button"
              onClick={() => setMessage("")}
              className="ml-auto"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <section className="relative px-6 pb-8 pt-10 text-center">
          <svg
            className="theme-primary-text pointer-events-none absolute left-4 top-4 h-12 w-12 opacity-35"
            viewBox="0 0 100 100"
            fill="none"
          >
            <path
              d="M6 94V26C6 15 15 6 26 6H94"
              stroke="currentColor"
              strokeWidth="2.5"
            />
            <path
              d="M22 44C22 30 30 22 44 22C35 28 30 35 28 46C26 39 24 41 22 44Z"
              fill="currentColor"
            />
          </svg>
          <svg
            className="theme-primary-text pointer-events-none absolute right-4 top-4 h-12 w-12 rotate-90 opacity-35"
            viewBox="0 0 100 100"
            fill="none"
          >
            <path
              d="M6 94V26C6 15 15 6 26 6H94"
              stroke="currentColor"
              strokeWidth="2.5"
            />
            <path
              d="M22 44C22 30 30 22 44 22C35 28 30 35 28 46C26 39 24 41 22 44Z"
              fill="currentColor"
            />
          </svg>
          <span className="theme-soft-bg theme-primary-dark-text theme-border inline-block rounded-full border px-3.5 py-1 text-xs font-semibold uppercase tracking-widest">
            The wedding of
          </span>
          <h1 className="theme-primary-dark-text mt-2.5 text-3xl font-bold">
            မင်္ဂလာဖိတ်စာ
          </h1>
          <p className="theme-muted-text myanmar-leading mt-4 px-2 text-xs sm:text-sm">
            {details.parentsNote}
            <br />
            ချစ်ခင်ရသော မိတ်ဆွေများအား ကြွရောက်ချီးမြှင့်ပေးပါရန်
            ဖိတ်ကြားအပ်ပါသည်။
          </p>
          <div className="mb-6 mt-5">
            <h2 className="text-2xl font-bold leading-snug">
              {details.groomMm}{" "}
              <span className="theme-primary-text font-normal">နှင့်</span>{" "}
              {details.brideMm}
            </h2>
            <p className="theme-primary-dark-text mt-1 font-serif text-4xl font-semibold italic">
              {details.groomEn} &amp; {details.brideEn}
            </p>
          </div>
          <div className="theme-card relative mx-auto max-w-[360px] rounded-[28px] p-2.5 shadow-lg">
            <div className="theme-soft-bg theme-border relative aspect-[4/5] overflow-hidden rounded-[22px] border">
              <img
                src={details.heroImage}
                alt="Wedding couple"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-5 pb-5 pt-16 text-white">
                <p className="font-serif text-2xl font-semibold italic">
                  Together, forever
                </p>
              </div>
            </div>
          </div>
          <div className="theme-card mt-7 rounded-2xl px-5 py-4 shadow-sm">
            <p className="theme-primary-dark-text text-xs font-semibold uppercase tracking-[.2em]">
              Save the date
            </p>
            <p className="mt-1 text-base font-bold sm:text-lg">
              {details.displayDateMm}
            </p>
            <p className="theme-muted-text mt-0.5 font-serif text-xl italic">
              {details.displayDateEn}
            </p>
          </div>
        </section>

        <section className="px-6 py-4">
          <div className="theme-soft-bg theme-border rounded-3xl border p-5 text-center sm:p-6">
            <p className="theme-primary-dark-text text-xs font-semibold uppercase tracking-widest">
              Counting down to our big day
            </p>
            <h3 className="mt-1 text-lg font-bold">
              မင်္ဂလာအခမ်းအနားသို့ ရောက်ရှိရန်
            </h3>
            <div className="mt-4 grid grid-cols-4 gap-2.5">
              {Object.entries(timeLeft).map(([label, value]) => (
                <div
                  key={label}
                  className="theme-card rounded-2xl px-1 py-3 shadow-sm"
                >
                  <span className="theme-primary-dark-text block font-serif text-3xl font-bold">
                    {String(value).padStart(2, "0")}
                  </span>
                  <span className="theme-muted-text block text-[9px] font-medium capitalize sm:text-[11px]">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-4 px-6 py-6">
          <div className="mb-2 text-center">
            <p className="theme-primary-dark-text font-serif text-lg italic">
              Wedding schedule &amp; venue
            </p>
            <h3 className="text-xl font-bold">အခမ်းအနား အစီအစဉ်နှင့် နေရာ</h3>
          </div>
          <div className="theme-card rounded-2xl p-5 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="theme-soft-bg theme-border flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border">
                <Sparkles className="theme-primary-dark-text h-6 w-6" />
              </div>
              <div>
                <span className="theme-primary-dark-text text-[11px] font-semibold uppercase tracking-wider">
                  Morning offering
                </span>
                <h4 className="mt-0.5 text-lg font-bold">
                  မင်္ဂလာဆွမ်းကျွေး အစီအစဉ်
                </h4>
                <p className="theme-muted-text mt-1.5 text-sm font-medium">
                  နံနက် ၇:၀၀ နာရီ မှ ၈:၃၀ နာရီထိ
                </p>
              </div>
            </div>
          </div>
          <div className="theme-card rounded-2xl p-5 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="theme-soft-bg theme-border flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border">
                <Clock className="theme-primary-dark-text h-6 w-6" />
              </div>
              <div>
                <span className="theme-primary-dark-text text-[11px] font-semibold uppercase tracking-wider">
                  Wedding reception
                </span>
                <h4 className="mt-0.5 text-lg font-bold">
                  မင်္ဂလာဧည့်ခံပွဲ အစီအစဉ်
                </h4>
                <p className="theme-muted-text mt-1.5 text-sm font-medium">
                  {details.ceremonyTime}
                </p>
              </div>
            </div>
          </div>
          <div className="theme-card rounded-3xl p-6 text-center shadow-sm">
            <div className="theme-soft-bg theme-border mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border">
              <MapPin className="theme-primary-dark-text h-6 w-6" />
            </div>
            <span className="theme-primary-dark-text text-[11px] font-semibold uppercase tracking-widest">
              Ceremony &amp; reception venue
            </span>
            <h4 className="mt-1 text-xl font-bold">{details.venueName}</h4>
            <p className="theme-muted-text myanmar-leading mt-1 text-sm">
              {details.venueAddress}
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <a
                href={details.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="theme-btn-primary flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold shadow-sm"
              >
                <ExternalLink className="h-4 w-4" /> Google Maps ဖြင့်ကြည့်ရန်
              </a>
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard
                    .writeText(`${details.venueName} - ${details.venueAddress}`)
                    .then(() => setMessage("Address copied."))
                }
                className="theme-btn-outline flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold"
              >
                <MapPin className="h-4 w-4" /> လိပ်စာကူးယူရန်
              </button>
            </div>
            <p className="theme-muted-text mt-4 text-xs">
              <strong>Dress code:</strong> {details.dressCode}
            </p>
          </div>
        </section>

        <section className="px-6 py-6">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="theme-primary-dark-text font-serif text-lg italic">
                Our moments
              </p>
              <h3 className="text-xl font-bold">အမှတ်တရ ဓာတ်ပုံများ</h3>
            </div>
            <Camera className="theme-primary-dark-text h-5 w-5" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {photos.map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightbox(index)}
                className="theme-card group relative aspect-[3/4] overflow-hidden rounded-2xl shadow-sm"
              >
                <img
                  src={photo.url}
                  alt={photo.caption}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 grid place-items-center bg-black/15 opacity-0 transition group-hover:opacity-100">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white/85 text-sm font-bold text-stone-800">
                    +
                  </span>
                </span>
              </button>
            ))}
          </div>
          <p className="theme-muted-text mt-2 text-center text-[11px]">
            ဓာတ်ပုံကို နှိပ်၍ အကြီးချဲ့ကြည့်ရှုနိုင်ပါသည်
          </p>
        </section>

        <section className="px-6 py-6">
          <div className="theme-card rounded-3xl p-6 shadow-md">
            <div className="mb-5 text-center">
              <span className="theme-soft-bg theme-primary-dark-text inline-block rounded-full px-3 py-0.5 text-[11px] font-semibold uppercase tracking-widest">
                RSVP &amp; Wishes
              </span>
              <h3 className="mt-1.5 text-xl font-bold">
                မင်္ဂလာပွဲ တက်ရောက်မှု အကြောင်းပြန်ရန်
              </h3>
              <p className="theme-muted-text myanmar-leading mt-1 text-xs">
                လူကြီးမင်းတို့၏ ကြွရောက်ချီးမြှင့်မှုကို ဝမ်းမြောက်စွာ
                စောင့်မျှော်လျက်ရှိပါသည်။
              </p>
            </div>
            <div className="theme-soft-bg theme-border mb-5 flex items-center justify-between rounded-2xl border px-4 py-2.5 text-xs">
              <span className="theme-muted-text font-medium">
                တက်ရောက်မည့် ဧည့်သည်စုစုပေါင်း
              </span>
              <span className="theme-primary-dark-text text-sm font-bold">
                <Users className="mr-1 inline h-4 w-4" />
                {totalGuests} ဦး
              </span>
            </div>
            {submitted && (
              <p className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                ကျေးဇူးအထူးတင်ရှိပါသည်။ RSVP စာရင်းကို လက်ခံရရှိပါပြီ။
              </p>
            )}
            {!user ? (
              <button
                type="button"
                onClick={() => googleSignIn().catch(() => {})}
                className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white py-3 text-sm font-semibold text-stone-800 shadow-sm hover:bg-stone-50"
              >
                <span className="grid h-5 w-5 place-items-center rounded-full bg-white font-bold text-blue-600 shadow">
                  G
                </span>
                Continue with Google to RSVP
              </button>
            ) : (
              <div className="mb-4 flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
                <span>
                  Signed in as <strong>{user.email}</strong>
                </span>
                <button
                  type="button"
                  onClick={googleSignOut}
                  className="font-semibold underline"
                >
                  Sign out
                </button>
              </div>
            )}
            <form onSubmit={submitRsvp} className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold">
                  ဧည့်သည်အမည် (Guest Name) *
                </span>
                <input
                  required
                  maxLength="100"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="ဥပမာ - ဦးမင်းသူ + ဒေါ်အေးအေး"
                  className="theme-border w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-amber-400/40"
                />
              </label>
              <div>
                <span className="mb-1.5 block text-xs font-semibold">
                  တက်ရောက်မှု အခြေအနေ (Attendance)
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    ["yes", "တက်ရောက်ပါမည်", "Will Attend"],
                    ["no", "မတက်ရောက်နိုင်ပါ", "Unable to Attend"],
                  ].map(([value, mm, en]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setForm({ ...form, attending: value })}
                      className={`theme-border rounded-xl border p-3 text-xs font-semibold transition ${form.attending === value ? (value === "yes" ? "theme-btn-primary border-transparent shadow-sm" : "border-stone-700 bg-stone-700 text-white") : "bg-white"}`}
                    >
                      <span className="block">{mm}</span>
                      <span className="mt-0.5 block text-[10px] opacity-80">
                        {en}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div
                className={
                  form.attending === "no"
                    ? "pointer-events-none opacity-40"
                    : ""
                }
              >
                <span className="mb-1.5 block text-xs font-semibold">
                  တက်ရောက်မည့် လူဦးရေ (Number of Guests)
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((number) => (
                    <button
                      key={number}
                      type="button"
                      onClick={() => setForm({ ...form, guests: number })}
                      className={`theme-border rounded-xl border py-2.5 text-xs font-semibold ${form.guests === number ? "theme-soft-bg theme-primary-dark-text ring-1 ring-[color:var(--primary)]" : "bg-white"}`}
                    >
                      {number}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold">
                  ဆက်သွယ်ရန် ဖုန်းနံပါတ် (Optional)
                </span>
                <input
                  type="tel"
                  maxLength="30"
                  value={form.phone}
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                  placeholder="09 7XX XXX XXX"
                  className="theme-border w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-amber-400/40"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold">
                  မင်္ဂလာဆုတောင်းစကား (Wedding Wish)
                </span>
                <textarea
                  rows="3"
                  maxLength="500"
                  value={form.message}
                  onChange={(event) =>
                    setForm({ ...form, message: event.target.value })
                  }
                  placeholder="သတို့သားနှင့် သတို့သမီးအတွက် ဆုတောင်းစကား..."
                  className="theme-border myanmar-leading w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-amber-400/40"
                />
              </label>
              <button
                disabled={saving || !user}
                className="theme-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold shadow-md disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}{" "}
                စာရင်းပေးပို့မည် (Confirm RSVP)
              </button>
            </form>
          </div>
          <div className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-base font-bold">မင်္ဂလာဆုတောင်းစကားများ</h4>
              <span className="theme-soft-bg theme-primary-dark-text rounded-full px-2.5 py-0.5 text-xs font-semibold">
                {wishes.length}
              </span>
            </div>
            {loading ? (
              <p className="flex justify-center gap-2 py-8 text-xs text-stone-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading...
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-y-auto">
                {wishes.map((wish) => (
                  <div
                    key={wish.id}
                    className="theme-card rounded-2xl p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="theme-soft-bg theme-primary-dark-text theme-border grid h-8 w-8 place-items-center rounded-full border text-xs font-bold">
                          {wish.name?.charAt(0)}
                        </span>
                        <div>
                          <strong className="block text-xs">{wish.name}</strong>
                          <span className="theme-muted-text text-[10px]">
                            {wish.attending === "yes"
                              ? `တက်ရောက်ပါမည် • ${wish.guests} ဦး`
                              : "မတက်ရောက်နိုင်ပါ"}
                          </span>
                        </div>
                      </div>
                      <span className="theme-muted-text text-[10px]">
                        {relativeTime(wish.createdAt)}
                      </span>
                    </div>
                    <p className="theme-muted-text myanmar-leading mt-2.5 text-xs">
                      “{wish.message}”
                    </p>
                  </div>
                ))}
                {!wishes.length && (
                  <p className="py-6 text-center text-xs text-stone-400">
                    No wishes yet. Be the first!
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
        <footer className="px-6 pb-8 pt-6 text-center">
          <div className="mx-auto mb-4 h-px w-24 bg-current opacity-20" />
          <p className="theme-primary-dark-text font-serif text-xl font-semibold italic">
            {details.groomEn} &amp; {details.brideEn}
          </p>
          <p className="theme-muted-text mt-1 text-xs">
            Thank you for being part of our special day.
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAdmin(true)}
              className="theme-muted-text mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs"
            >
              <Lock className="h-3 w-3" /> Admin Dashboard
            </button>
          )}
        </footer>
      </main>

      {lightbox !== null && photos[lightbox] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white"
          >
            <X />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setLightbox((lightbox - 1 + photos.length) % photos.length);
            }}
            className="absolute left-3 rounded-full bg-white/10 p-2 text-white"
          >
            <ChevronLeft />
          </button>
          <div
            onClick={(event) => event.stopPropagation()}
            className="text-center"
          >
            <img
              src={photos[lightbox].url}
              alt={photos[lightbox].caption}
              className="max-h-[78vh] rounded-2xl object-contain shadow-2xl"
            />
            <p className="mt-3 text-sm text-white/90">
              {photos[lightbox].caption}
            </p>
          </div>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setLightbox((lightbox + 1) % photos.length);
            }}
            className="absolute right-3 rounded-full bg-white/10 p-2 text-white"
          >
            <ChevronRight />
          </button>
        </div>
      )}
      {isAdmin && showCustomizer && (
        <Customizer
          details={details}
          photos={photos}
          themeKey={themeKey}
          onTheme={setThemeKey}
          onDetails={setDetails}
          onSave={saveSettings}
          onAddPhoto={addPhoto}
          onUploadHero={uploadHeroPhoto}
          onSavePhotos={saveGalleryPhotos}
          onClose={() => setShowCustomizer(false)}
          saving={saving}
        />
      )}
      {showAdmin && (
        <AdminDashboard
          isAdmin={isAdmin}
          firebaseUser={user}
          wishes={wishes}
          photos={photos}
          onAdminChange={changeAdminAccess}
          onGoogleSignIn={googleSignIn}
          onGoogleSignOut={googleSignOut}
          onClose={closeAdmin}
          onCustomize={() => {
            setShowAdmin(false);
            setShowCustomizer(true);
          }}
          onDeleteRsvp={deleteRsvp}
          onDeletePhoto={deletePhoto}
        />
      )}
    </div>
  );
}
