const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "")
export const weddingId = import.meta.env.VITE_WEDDING_ID || "ye-theingi-wedding"
export const isApiConfigured = Boolean(API_BASE)

function adminHeaders(passcode) {
  return passcode ? { "X-Admin-Passcode": passcode } : {}
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const body = await response.json()
      if (body?.message) message = body.message
      else if (body?.title) message = body.title
    } catch {
      // ignore JSON parse errors
    }
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  if (response.status === 204) return null
  return response.json()
}

export function fetchWedding() {
  return request(`/api/weddings/${weddingId}`)
}

export function saveSettings(payload, passcode) {
  return request(`/api/weddings/${weddingId}/settings`, {
    method: "PUT",
    headers: adminHeaders(passcode),
    body: JSON.stringify(payload),
  })
}

export function savePhotos(photos, passcode) {
  return request(`/api/weddings/${weddingId}/photos`, {
    method: "PUT",
    headers: adminHeaders(passcode),
    body: JSON.stringify({ photos }),
  })
}

export function deletePhoto(photoId, passcode) {
  return request(`/api/weddings/${weddingId}/photos/${photoId}`, {
    method: "DELETE",
    headers: adminHeaders(passcode),
  })
}

export function createRsvp(payload) {
  return request(`/api/weddings/${weddingId}/rsvps`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function deleteRsvp(rsvpId, passcode) {
  return request(`/api/weddings/${weddingId}/rsvps/${rsvpId}`, {
    method: "DELETE",
    headers: adminHeaders(passcode),
  })
}
