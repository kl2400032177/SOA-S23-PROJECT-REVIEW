const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export class ApiError extends Error { constructor(message, status) { super(message); this.status = status; } }

function messageFrom(body, fallback) {
  if (!body) return fallback;
  if (typeof body === 'string') return body;
  if (body.message || body.error || body.detail) return body.message || body.error || body.detail;
  // validation errors come as { field: "message", ... }
  const msgs = Object.values(body).filter((v) => typeof v === 'string');
  return msgs.length ? msgs.join(', ') : fallback;
}

export async function request(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) {
    const fallback = response.status === 401 ? 'Please sign in again.' :
      response.status === 403 ? "You don't have permission to do that." :
      `Request failed (${response.status})`;
    throw new ApiError(messageFrom(data, fallback), response.status);
  }
  return data;
}

export const api = {
  // public (no token)
  login: (payload) => request('/api/users/auth/login', { method: 'POST', body: payload }),
  register: (payload) => request('/api/users/auth/register', { method: 'POST', body: payload }),

  // rooms (token required)
  rooms: (token) => request('/api/rooms', { token }),
  room: (id, token) => request(`/api/rooms/${id}`, { token }),
  roomAvailability: (id, checkIn, checkOut, token) =>
    request(`/api/rooms/${id}/availability?checkIn=${checkIn}&checkOut=${checkOut}`, { token }),

  // bookings (token required)
  bookings: (token) => request('/api/bookings/my', { token }),          // guest's own bookings
  allBookings: (token) => request('/api/bookings', { token }),          // admin only
  booking: (id, token) => request(`/api/bookings/${id}`, { token }),
  createBooking: (payload, token) => request('/api/bookings', { method: 'POST', body: payload, token }),
  updateBooking: (id, payload, token) => request(`/api/bookings/${id}`, { method: 'PUT', body: payload, token }),
  cancelBooking: (id, token) => request(`/api/bookings/${id}`, { method: 'DELETE', token })
};