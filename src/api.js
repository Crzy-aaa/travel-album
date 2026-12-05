const BASE = '/api'
import { getToken, clearToken } from './stores/auth'

async function request(url, options = {}) {
  const token = getToken()
  const headers = { ...options.headers }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(url, { ...options, headers })

  if (res.status === 401) {
    clearToken()
    window.location.href = '/login'
    throw new Error('Unauthorized')
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    const error = new Error(err.error || `HTTP ${res.status}`)
    error.status = res.status
    throw error
  }
  return res.json()
}

export async function login(password) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    const error = new Error(err.error || 'Login failed')
    error.status = res.status
    throw error
  }
  return res.json()
}

export function fetchTrips() {
  return request(`${BASE}/trips`)
}

export function fetchTrip(id) {
  return request(`${BASE}/trips/${id}`)
}

export function createTrip(formData) {
  return request(`${BASE}/trips`, { method: 'POST', body: formData })
}

export function updateTrip(id, formData) {
  return request(`${BASE}/trips/${id}`, { method: 'PUT', body: formData })
}

export function deleteTrip(id) {
  return request(`${BASE}/trips/${id}`, { method: 'DELETE' })
}

export function uploadPhotos(tripId, formData) {
  return request(`${BASE}/trips/${tripId}/photos`, { method: 'POST', body: formData })
}

export function updatePhoto(tripId, photoId, data) {
  return request(`${BASE}/trips/${tripId}/photos/${photoId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
}

export function deletePhoto(tripId, photoId) {
  return request(`${BASE}/trips/${tripId}/photos/${photoId}`, { method: 'DELETE' })
}
